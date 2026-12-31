const H = 3600000;
const fail = (p, m) => { throw new Error(`${p}: ${m}`); };
const date = (x, p, optional = false) => {
  if (optional && (x === null || x === undefined)) return null;
  if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(x) || !Number.isFinite(Date.parse(x))) fail(p, 'expected ISO timestamp with timezone');
  return Date.parse(x);
};
const arr = (x,p) => { if (!Array.isArray(x)) fail(p,'expected array'); return x; };
const string = (x,p) => { if (typeof x !== 'string' || !x.trim()) fail(p,'expected nonempty string'); return x; };
// CODEOWNERS owners must be teams, not individual accounts or email addresses.
const laneName = (x,p) => { string(x,p); if (x.includes('@') && !/^@[\w.-]+\/[\w.-]+$/.test(x)) fail(p,'expected team or anonymous lane, not a person'); if (/\s/.test(x)) fail(p,'invalid lane'); return x; };
function patternRegex(pattern) {
  let s = pattern, anchored = s.startsWith('/'); if (anchored) s=s.slice(1);
  const dir = s.endsWith('/'); if (dir) s=s.slice(0,-1);
  let out='';
  for (let i=0;i<s.length;i++) {
    const c=s[i];
    if (c==='*') { if (s[i+1]==='*') { i++; if (s[i+1]==='/') {i++; out+='(?:.*/)?';} else out+='.*'; } else out+='[^/]*'; }
    else if (c==='?') out+='[^/]';
    else out+=c.replace(/[\\^$+?.()|{}\[\]]/g,'\\$&');
  }
  return new RegExp((anchored || s.includes('/') ? '^' : '(?:^|/)')+out+(dir ? '(?:/|$)' : '(?:$|/)'));
}
function owners(text) {
  if (typeof text !== 'string') fail('codeowners','expected text');
  const rules=[];
  text.split(/\r?\n/).forEach((line,i)=>{
    line=line.trim(); if (!line || line.startsWith('#')) return;
    const parts=line.split(/\s+/); if (parts.length<2) fail(`codeowners:${i+1}`,'expected pattern and team');
    if (parts[0].startsWith('!') || parts[0].includes('[') || parts[0].includes('\\')) fail(`codeowners:${i+1}`,'unsupported CODEOWNERS pattern');
    rules.push({regex:patternRegex(parts[0]), lanes:parts.slice(1).map((v,j)=>laneName(v,`codeowners:${i+1}.owners[${j}]`))});
  }); return rules;
}
const overlap = (a,b,c,d) => Math.max(0, Math.min(b,d)-Math.max(a,c));
function activeDuration(start,end,drafts) {
  if (end<=start) return 0;
  let total=end-start, cursor=start;
  for (const [a,b] of drafts) { const x=Math.max(start,a,cursor), y=Math.min(end,b); if(y>x){total-=y-x;cursor=y;} }
  return total;
}
export function buildReport(prs, codeowners, activity, fromInput, toInput, bots=[]) {
  const from=date(fromInput,'from'), to=date(toInput,'to'); if(to<=from) fail('to','must be after from');
  const rules=owners(codeowners), lanes=new Map(), botSet=new Set(bots.map(x=>x.toLowerCase()));
  const lane = name => { if(!lanes.has(name)) lanes.set(name,{name, items:[], actions:[]}); return lanes.get(name); };
  let relevant=0;
  arr(prs,'prs').forEach((pr,i)=>{
    const p=`prs[${i}]`; if(!pr || typeof pr!=='object' || Array.isArray(pr)) fail(p,'expected object');
    if (!(typeof pr.id==='string' || typeof pr.id==='number')) fail(`${p}.id`,'expected string or number');
    const opened=date(pr.opened_at,`${p}.opened_at`), merged=date(pr.merged_at,`${p}.merged_at`,true), approved=date(pr.approved_at,`${p}.approved_at`,true);
    if (merged!==null && merged<opened) fail(`${p}.merged_at`,'before opened_at'); if(approved!==null && approved<opened) fail(`${p}.approved_at`,'before opened_at');
    const drafts=arr(pr.draft_intervals,`${p}.draft_intervals`).map((d,j)=>{if(!d || typeof d!=='object') fail(`${p}.draft_intervals[${j}]`,'expected object'); const a=date(d.start ?? d.start_at,`${p}.draft_intervals[${j}].start`), b=date(d.end ?? d.end_at,`${p}.draft_intervals[${j}].end`,true) ?? Infinity; if(b<a) fail(`${p}.draft_intervals[${j}].end`,'before start'); return [a,b];}).sort((a,b)=>a[0]-b[0]);
    const paths=arr(pr.changed_paths,`${p}.changed_paths`).map((x,j)=>string(x,`${p}.changed_paths[${j}]`));
    const refs=arr(pr.linked_issue_refs,`${p}.linked_issue_refs`); refs.forEach((x,j)=>string(x,`${p}.linked_issue_refs[${j}]`));
    const requests=arr(pr.review_requests,`${p}.review_requests`).map((r,j)=>{if(!r || typeof r!=='object') fail(`${p}.review_requests[${j}]`,'expected object'); const name=laneName(r.team_or_lane,`${p}.review_requests[${j}].team_or_lane`), at=date(r.at,`${p}.review_requests[${j}].at`); if(at<opened) fail(`${p}.review_requests[${j}].at`,'before opened_at'); return {name,at};});
    let touch=date(pr.first_human_touch_at,`${p}.first_human_touch_at`,true);
    if(touch!==null && touch<opened) fail(`${p}.first_human_touch_at`,'before opened_at');
    // Optional raw review events allow bot filtering; only the earliest human action is used.
    if(pr.review_events!==undefined) { const ev=arr(pr.review_events,`${p}.review_events`).map((e,j)=>{if(!e || typeof e!=='object') fail(`${p}.review_events[${j}]`,'expected object'); const at=date(e.at,`${p}.review_events[${j}].at`); const login=string(e.login,`${p}.review_events[${j}].login`); return {at,login,type:e.type};}).filter(e=>!botSet.has(e.login.toLowerCase()) && !/\[bot\]$/i.test(e.login) && e.type!=='Bot'); touch=ev.length?Math.min(...ev.map(e=>e.at)):null; }
    const matches=new Set(); for(const path of paths){let last=null; for(const rule of rules) if(rule.regex.test(path)) last=rule; if(last) for(const n of last.lanes) matches.add(n);}
    let included=false;
    for(const name of matches){ const req=requests.filter(r=>r.name===name).sort((a,b)=>a.at-b.at)[0]; if(!req) continue; const end=Math.min(touch ?? Infinity, merged ?? Infinity); if(end<req.at) continue; if(req.at<to && end>=from){included=true; lane(name).items.push({start:req.at,end,drafts,linked:refs.length>0,touch});} }
    if(included) relevant++;
  });
  arr(activity,'activity').forEach((a,i)=>{const p=`activity[${i}]`; if(!a || typeof a!=='object' || Array.isArray(a)) fail(p,'expected object'); const keys=Object.keys(a); if(keys.some(k=>!['lane','at','action'].includes(k))) fail(p,'only lane, at and action allowed'); const name=laneName(a.lane,`${p}.lane`), at=date(a.at,`${p}.at`); string(a.action,`${p}.action`); if(at>=from && at<to && !/bot/i.test(a.action)) lane(name).actions.push(at); });
  if(!relevant) return null;
  const rows=[];
  for(const l of lanes.values()) {
    if(!l.items.length) continue;
    const actions=[...l.actions,...l.items.map(x=>x.touch).filter(t=>t!==null && t>=from && t<to)];
    const points=new Set([from,to,...actions]);
    for(const x of l.items){points.add(Math.max(from,Math.min(to,x.start)));points.add(Math.max(from,Math.min(to,x.end)));for(const [a,b] of x.drafts){if(a>from&&a<to)points.add(a);if(b>from&&b<to)points.add(b);}}
    const times=[...points].sort((a,b)=>a-b); let area=0, linkedArea=0, idle=0, gap=0; const queue=[];
    // Idle is the time since the most recent observed lane action, reset by each action.
    // Integrate only intervals following the last action; activity-free window time is the proxy.
    const lastAction=actions.length?Math.max(...actions):from;
    for(let j=0;j<times.length-1;j++){const a=times[j],b=times[j+1], mid=(a+b)/2; const active=l.items.filter(x=>x.start<=mid && mid<x.end && !x.drafts.some(([s,e])=>s<=mid&&mid<e)); const dt=b-a; area+=active.length*dt; linkedArea+=active.filter(x=>x.linked).length*dt; if(a>=lastAction){idle+=dt;if(active.length) gap+=dt;} queue.push({at:new Date(a).toISOString(),depth:active.length});}
    queue.push({at:new Date(to).toISOString(),depth:queue.at(-1)?.depth ?? 0});
    const completed=l.items.filter(x=>x.touch!==null && x.touch>=from && x.touch<to && x.touch>=x.start && x.touch===x.end);
    const arrivals=l.items.filter(x=>x.start>=from&&x.start<to).length, L=area/(to-from), lambda=completed.length/((to-from)/H);
    rows.push({lane:l.name,arrivals,first_touches:completed.length,mean_T1_hours:completed.length?completed.reduce((sum,x)=>sum+activeDuration(x.start,x.touch,x.drafts),0)/completed.length/H:null,avg_queue_depth_L:L,implied_W_hours_littles_law:lambda?L/lambda:null,idle_approver_hours:idle/H,idle_gap_hours:gap/H,customer_linked_queue_share:area?linkedArea/area:0,gap_rank:0,queue_sparkline:queue});
  }
  rows.sort((a,b)=>(b.idle_gap_hours*b.customer_linked_queue_share)-(a.idle_gap_hours*a.customer_linked_queue_share)||b.idle_gap_hours-a.idle_gap_hours||a.lane.localeCompare(b.lane)); rows.forEach((r,i)=>r.gap_rank=i+1);
  return {version:1,from:new Date(from).toISOString(),to:new Date(to).toISOString(),lanes:rows};
}
