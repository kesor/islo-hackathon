const DAY = 86400000;
export const STATES = ['AWAITING_FIRST_TOUCH','AWAITING_AUTHOR','AWAITING_REVIEWER'];
const types = new Set(['review_requested','rerequested','changes_requested','approved','commented','commit','push','closed','merged']);
function timestamp(x, field) { const t = typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(x) ? Date.parse(x) : NaN; if (!Number.isFinite(t)) throw Error(`${field}: expected ISO timestamp`); return t; }
function empty() { return Object.fromEntries(STATES.map(s => [s,0])); }
export function report(input, start, end, bots = []) {
  const from = timestamp(start,'window_start'), to = timestamp(end,'window_end');
  if (to <= from) { const e = Error('empty window'); e.emptyWindow = true; throw e; }
  if (!Array.isArray(input)) throw Error('input: expected array');
  const botset = new Set(bots.map(x => x.toLowerCase()));
  const dwell = empty(), linked = empty(), visits = empty(), hist = {}, weeks = new Map();
  let count=0, closed=0, censored=0, closedDays=0, fixes=0, linkedCount=0;
  for (const [i,pr] of input.entries()) {
    const p=`input[${i}]`; if (!pr || typeof pr !== 'object' || !['string','number'].includes(typeof pr.id)) throw Error(`${p}.id: expected identifier`);
    const opened=timestamp(pr.opened_at,`${p}.opened_at`);
    if (!Array.isArray(pr.events)) throw Error(`${p}.events: expected array`);
    if (!Array.isArray(pr.draft_intervals)) throw Error(`${p}.draft_intervals: expected array`);
    if (pr.customer_key != null && typeof pr.customer_key !== 'string') throw Error(`${p}.customer_key: expected string or null`);
    const customerKey = pr.customer_key || [pr.branch, pr.title, ...pr.events.map(e => e?.reference)].filter(x => typeof x === 'string').map(x => x.match(/\b[A-Z][A-Z0-9]+-\d+\b/)?.[0]).find(Boolean);
    let intervals=pr.draft_intervals.map((d,j)=>{ if (!d || typeof d !== 'object') throw Error(`${p}.draft_intervals[${j}]: expected object`); const a=timestamp(d.start,`${p}.draft_intervals[${j}].start`), b=d.end == null ? Infinity : timestamp(d.end,`${p}.draft_intervals[${j}].end`); if(b<=a) throw Error(`${p}.draft_intervals[${j}].end: must follow start`); return [a,b]; }).sort((a,b)=>a[0]-b[0]);
    const events=pr.events.map((e,j)=>{ const field=`${p}.events[${j}]`; if (!e || !types.has(e.type)) throw Error(`${field}.type: unknown event`); const at=timestamp(e.at,`${field}.at`); if(at<opened) throw Error(`${field}.at: before opened_at`); if(e.side != null && !['author','reviewer','system'].includes(e.side)) throw Error(`${field}.side: invalid side`); for(const k of ['head_sha','tree_sha','login']) if(e[k]!=null && typeof e[k]!=='string') throw Error(`${field}.${k}: expected string`); return {...e,at,j}; }).sort((a,b)=>a.at-b.at||a.j-b.j);
    let state='AWAITING_FIRST_TOUCH', cursor=opened, rounds=0, loopStarted=null, loopDuration=0, terminal=false, head=pr.head_sha, tree=pr.tree_sha, activeInWindow=false, wasClosed=false;
    function accumulate(a,b) { if(b<=a || !STATES.includes(state)) return; let x=Math.max(a,from), y=Math.min(b,to); if(y<=x)return; let parts=[[x,y]]; for(const [ds,de] of intervals) { parts=parts.flatMap(([l,r])=>de<=l||ds>=r?[[l,r]]:[[l,Math.min(r,ds)],[Math.max(l,de),r]].filter(([u,v])=>v>u)); }
      for(const [l,r] of parts) { const days=(r-l)/DAY; dwell[state]+=days; if(customerKey) linked[state]+=days; activeInWindow=true; let t=l; while(t<r){ const w=Math.floor((t-from)/(7*DAY)), endWeek=Math.min(r,from+(w+1)*7*DAY); if(!weeks.has(w)) weeks.set(w,{week:w+1,start:new Date(from+w*7*DAY).toISOString(),dwell_days_by_state:empty(),customer_linked:empty()}); const wk=weeks.get(w); wk.dwell_days_by_state[state]+=(endWeek-t)/DAY; if(customerKey)wk.customer_linked[state]+=(endWeek-t)/DAY; t=endWeek; } }
    }
    // Count a visit whenever a state has observable, non-draft exposure; used for an exposure-based Little's Law receipt.
    const localVisits=empty(); let visitedState=null;
    function span(a,b){const before=dwell[state]||0; accumulate(a,b); if(STATES.includes(state) && dwell[state]>before && visitedState!==state){localVisits[state]++;visitedState=state;} if(loopStarted!==null && ['AWAITING_AUTHOR','AWAITING_REVIEWER'].includes(state)) { let x=Math.max(a,opened),y=Math.min(b,to); let parts=[[x,y]].filter(([l,r])=>r>l); for(const [ds,de] of intervals) parts=parts.flatMap(([l,r])=>de<=l||ds>=r?[[l,r]]:[[l,Math.min(r,ds)],[Math.max(l,de),r]].filter(([u,v])=>v>u)); loopDuration+=parts.reduce((sum,[l,r])=>sum+(r-l)/DAY,0); }}
    for(const e of events) { if(e.at>=to) break; span(cursor,e.at); cursor=e.at; if(terminal) continue; if(e.login && botset.has(e.login.toLowerCase()) || e.bot===true) continue;
      if(e.type==='closed'||e.type==='merged'){terminal=true; if(loopStarted!==null && e.at>=from){closed++;closedDays+=loopDuration;wasClosed=true;} loopStarted=null; state='DONE'; continue;}
      if(e.type==='changes_requested'){ if(e.side==='author'||e.side==='system') continue; if(loopStarted===null){loopStarted=e.at;loopDuration=0;} rounds++; state='AWAITING_AUTHOR'; }
      else if(e.type==='approved'){if(e.side==='author'||e.side==='system')continue; if(loopStarted!==null && e.at>=from){closed++;closedDays+=loopDuration;wasClosed=true;} loopStarted=null;state='APPROVED_IDLE';}
      else if(e.type==='commented'){if(e.side==='author'||e.side==='system')continue; if(state==='AWAITING_FIRST_TOUCH')state='AWAITING_REVIEWER';}
      else if(e.type==='commit'||e.type==='push'){ const same=(e.tree_sha && tree && e.tree_sha===tree) || (!e.tree_sha && e.head_sha && head && e.head_sha===head); if(e.head_sha) head=e.head_sha; if(e.tree_sha)tree=e.tree_sha; if(!same && state==='AWAITING_AUTHOR'){state='AWAITING_REVIEWER'; if(e.at>=from && e.new_scope!==true) fixes++;} }
      else if(e.type==='review_requested'||e.type==='rerequested'){if(state==='AWAITING_AUTHOR'||state==='AWAITING_REVIEWER'||state==='APPROVED_IDLE')state='AWAITING_REVIEWER';}
    }
    span(cursor,to); if(opened<to && (activeInWindow || wasClosed)){count++; if(customerKey)linkedCount++; if(rounds)hist[rounds]=(hist[rounds]||0)+1; for(const s of STATES)visits[s]+=localVisits[s]; if(loopStarted!==null&&!terminal){censored++;} }
  }
  const duration=(to-from)/DAY, author=dwell.AWAITING_AUTHOR, reviewer=dwell.AWAITING_REVIEWER, total=author+reviewer;
  const little_law=Object.fromEntries(STATES.map(s=>[s,{wip:dwell[s]/duration,throughput_per_day:visits[s]/duration,cycle_days:visits[s]?dwell[s]/visits[s]:0,observed_visits:visits[s]}]));
  const dominant_side=!total?'none':author===reviewer?'tie':author>reviewer?'author':'reviewer';
  return {window:{start:new Date(from).toISOString(),end:new Date(to).toISOString(),days:duration},pr_count:count,loops_closed:closed,loops_open_censored:censored,closed_loop_cycle_days:closed?closedDays/closed:0,dwell_days_by_state:dwell,share_of_loop_time_by_side:{author:total?author/total:0,reviewer:total?reviewer/total:0},dominant_side,bounce_rounds_histogram:hist,little_law,customer_linked:{pr_count:linkedCount,dwell_days_by_state:linked},failure_demand_fixup_pushes:fixes,weekly:[...weeks.values()],recommendation_text:dominant_side==='author'?'Reduce author fix queue and make requested changes actionable.':dominant_side==='reviewer'?'Reserve reviewer capacity for re-review and make the queue visible.':'Collect more loop evidence before changing the review policy.'};
}
