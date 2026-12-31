const H = 3600000, W = 7 * 24 * H;
const time = (s) => { const n = Date.parse(s); if (typeof s !== 'string' || !Number.isFinite(n)) throw Error('Invalid timestamp'); return n; };
const median = a => { if (!a.length) return null; a = [...a].sort((x,y)=>x-y); const i = Math.floor(a.length/2); return a.length%2 ? a[i] : (a[i-1]+a[i])/2; };
const p90 = a => a.length ? [...a].sort((x,y)=>x-y)[Math.ceil(a.length*.9)-1] : null;
const weekStart = t => { const d = new Date(t); const midnight = Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()); return midnight - ((d.getUTCDay()+6)%7)*24*H; };
export function parseExport(text) {
  try { const x = JSON.parse(text); return Array.isArray(x) ? x : [x]; }
  catch { try { return text.trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x)); } catch { throw Error('Invalid JSON or NDJSON'); } }
}
export function compute(records, options = {}) {
  if (!Array.isArray(records) || !records.length) throw Error('Expected a nonempty array of PR records');
  const now = options.now === undefined ? Date.now() : time(options.now);
  const stale = options.staleHours === undefined ? 72 : Number(options.staleHours);
  if (!Number.isFinite(stale) || stale < 0) throw Error('Invalid stale-hours');
  let since = -Infinity;
  if (options.since) { if (!/^\d{4}-\d{2}-\d{2}$/.test(options.since)) throw Error('Invalid since date'); since = time(options.since); if (new Date(since).toISOString().slice(0,10)!==options.since) throw Error('Invalid since date'); }
  const rows = records.map(p=>{
    if (!p || typeof p !== 'object' || !['string','number'].includes(typeof p.id) || String(p.id).length===0 || typeof p.author !== 'string' || typeof p.author_is_bot !== 'boolean' || !Array.isArray(p.labels) || !p.labels.every(x=>typeof x==='string') || typeof p.body !== 'string' || !Array.isArray(p.events) || !('merged_at' in p) || !('closed_at' in p)) throw Error('Invalid PR schema');
    const created = time(p.created_at), merged = p.merged_at === null ? null : time(p.merged_at), closed = p.closed_at === null ? null : time(p.closed_at);
    if ((merged !== null && merged < created) || (closed !== null && closed < created)) throw Error('Invalid PR chronology');
    if (p.draft !== undefined && typeof p.draft !== 'boolean') throw Error('Invalid draft');
    if (p.reviewer_group_at_creation != null && typeof p.reviewer_group_at_creation !== 'string') throw Error('Invalid group');
    const events = p.events.map(e=>{ if (!e || !['review_requested','review','comment','approval','assign'].includes(e.type) || typeof e.actor !== 'string' || typeof e.actor_is_bot !== 'boolean' || (e.requested_group != null && typeof e.requested_group !== 'string')) throw Error('Invalid event schema'); const at=time(e.at); if(at<created) throw Error('Invalid event chronology'); return {...e, at}; }).sort((a,b)=>a.at-b.at);
    const humans = events.filter(e=>['review','comment','approval'].includes(e.type) && !e.actor_is_bot && e.actor !== p.author);
    const first = humans[0]?.at, request = events.find(e=>e.type==='review_requested')?.at ?? created;
    const approval = humans.find(e=>e.type==='approval' && e.at>=first)?.at;
    const end = approval ?? merged;
    const t1 = first === undefined ? null : Math.max(0,(first-request)/H);
    const t2 = first === undefined || end == null ? null : Math.max(0,(end-first)/H);
    const assignment = p.reviewer_group_at_creation ? created : events.find(e=>e.type==='assign' || e.type==='review_requested')?.at;
    const group = [...events].reverse().find(e=>e.requested_group)?.requested_group || p.reviewer_group_at_creation || 'Unassigned';
    const failure = /\b(revert|fix(?:es|ed)?)\b/i.test([p.title || '',...p.labels].join(' '));
    const value = !failure && /\boutcome:[\w.-]+/i.test([p.body,...p.labels].join(' '));
    return {id:String(p.id),created,merged,closed,draft:!!p.draft,first,last:humans.at(-1)?.at ?? created,t1,t2,assignment,group,value};
  }).filter(p=>p.created>=since);
  if (!rows.length) { const e=Error('No PRs after --since'); e.code=3; throw e; }
  const all1=rows.map(p=>p.t1).filter(x=>x!==null), all2=rows.map(p=>p.t2).filter(x=>x!==null), merged=rows.filter(p=>p.merged!==null && p.merged<=now);
  const start=weekStart(Math.min(...rows.map(p=>p.created))), last=weekStart(now), weeks=[];
  if ((last-start)/W > 5200) throw Error('Date range too large');
  for(let w=start;w<=last;w+=W) {
    const end=Math.min(w+W,now+1), inWeek=rows.filter(p=>p.merged!==null && p.merged>=w && p.merged<end);
    const active=rows.filter(p=>p.created<end && (p.merged??p.closed??Infinity)>=end);
    const acted=rows.filter(p=>p.first!==undefined && p.first>=w && p.first<end);
    const prev=weeks.at(-1), n=inWeek.length;
    weeks.push({week:new Date(w).toISOString().slice(0,10),wip:active.length,merges:n,value_merges:inWeek.filter(p=>p.value).length,median_T1_h:median(acted.map(p=>p.t1)),median_T2_h:median(acted.map(p=>p.t2).filter(x=>x!==null)),lead_time_h:null,cliff:!!prev && active.length>=prev.wip*1.5 && active.length>prev.wip && n<=prev.merges*1.1});
    const trailing=weeks.slice(-4), avg=trailing.reduce((s,x)=>s+x.merges,0)/trailing.length;
    weeks.at(-1).lead_time_h=avg ? active.length/avg*7*24 : null;
  }
  const groups=new Map(); for(const p of rows) if(p.created<=now && (p.merged===null || p.merged>now) && (p.closed===null || p.closed>now) && !p.draft && now-p.last>=stale*H) { if(!groups.has(p.group)) groups.set(p.group,[]); groups.get(p.group).push({id:p.id,age_h:(now-p.last)/H,state:p.first===undefined?'awaiting first action':'awaiting next action'}); }
  const bucket = pred => { const list=rows.filter(pred).map(p=>p.t1).filter(x=>x!==null); return {n:list.length,median_T1_h:median(list)}; };
  return {summary:{prs:rows.length,median_T1_h:median(all1),median_T2_h:median(all2),p90_T1_h:p90(all1),p90_T2_h:p90(all2),value_demand_share:merged.length ? merged.filter(p=>p.value).length/merged.length : null},weeks,stale_board:[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([group,prs])=>({group,prs:prs.sort((a,b)=>b.age_h-a.age_h)})),assignment_lag:{at_creation:bucket(p=>p.assignment===p.created),late:bucket(p=>p.assignment!==undefined && p.assignment>p.created)}};
}
