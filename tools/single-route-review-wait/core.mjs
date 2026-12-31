const H = 3600000, D = 24 * H;
const fail = message => { throw new Error(message); };
const timestamp = (v, name) => typeof v === 'string' && Number.isFinite(Date.parse(v)) ? Date.parse(v) : fail(`Invalid ${name}`);
const team = s => typeof s === 'string' && /^@[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s);
export function owners(text) {
  if (typeof text !== 'string') fail('Invalid CODEOWNERS');
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim(); if (!trimmed || trimmed.startsWith('#')) continue;
    const parts = trimmed.split(/\s+/); const pattern = parts.shift();
    if (!parts.length || parts.some(x => !team(x)) || /[!\[\]\\]/.test(pattern)) fail('Invalid or unsupported CODEOWNERS rule');
    let p = pattern.replace(/^\//, ''); const anchored = pattern.startsWith('/') || p.includes('/');
    let re = ''; for (let i = 0; i < p.length; i++) { const c = p[i]; if (c === '*') { if (p[i + 1] === '*') { i++; if (p[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; } else re += '[^/]*'; } else if (c === '?') re += '[^/]'; else re += c.replace(/[.+^${}()|]/g, '\\$&'); }
    rules.push({re:new RegExp((anchored ? '^' : '(?:^|/)') + re + (p.endsWith('/') ? '.*' : '(?:$|/.*$)')), pools:[...new Set(parts)].sort()});
  }
  return rules;
}
function clean(events) {
  if (!Array.isArray(events)) fail('Events must be an array');
  const ids = new Set();
  return events.map(e => {
    if (!e || typeof e !== 'object' || !['string','number'].includes(typeof e.pr_id) || ids.has(String(e.pr_id))) fail('Invalid or duplicate PR id'); ids.add(String(e.pr_id));
    const opened = timestamp(e.opened_at, 'opened_at'); const merged = e.merged_at === null ? null : timestamp(e.merged_at, 'merged_at');
    if (merged !== null && merged < opened) fail('Merge precedes opening');
    if (!team(e.author_pool) || !Array.isArray(e.changed_files) || e.changed_files.some(x => typeof x !== 'string' || !x || x.startsWith('/')) || !Array.isArray(e.review_requests) || !Array.isArray(e.human_actions) || !(e.request_id == null || typeof e.request_id === 'string')) fail('Invalid PR fields');
    const requests = e.review_requests.map(r => { if (!r || !team(r.pool)) fail('Invalid review request'); const at = timestamp(r.at, 'request time'); if (at < opened || (merged !== null && at > merged)) fail('Request outside PR lifetime'); return {at,pool:r.pool}; }).sort((a,b) => a.at-b.at || a.pool.localeCompare(b.pool));
    const actions = e.human_actions.map(a => { if (!a || !['human','bot'].includes(a.actor_kind) || !team(a.pool) || typeof a.action !== 'string' || (a.is_author != null && typeof a.is_author !== 'boolean')) fail('Invalid action'); const at = timestamp(a.at, 'action time'); if (at < opened || (merged !== null && at > merged)) fail('Action outside PR lifetime'); return {at,kind:a.actor_kind,is_author:a.is_author === true}; }).sort((a,b) => a.at-b.at);
    return {id:String(e.pr_id),opened,merged,files:e.changed_files.slice().sort(),requests,actions,request_id:e.request_id};
  }).sort((a,b)=>a.id.localeCompare(b.id));
}
const median = arr => { if (!arr.length) return 0; const a = [...arr].sort((x,y)=>x-y), m = Math.floor(a.length/2); return a.length % 2 ? a[m] : (a[m-1]+a[m])/2; };
const blank = () => ({prs:0,t1_hours_total:0,t1_hours_single_route:0,t1_hours_multi_route:0,t1_hours_unroutable:0});
export function report(events, codeowners, from, to) {
  if (!/^\d{4}-\d\d-\d\d$/.test(from || '') || !/^\d{4}-\d\d-\d\d$/.test(to || '')) fail('Dates must be YYYY-MM-DD');
  const start = timestamp(from+'T00:00:00Z','from'), end = timestamp(to+'T00:00:00Z','to') + D;
  if (new Date(start).toISOString().slice(0,10) !== from || new Date(end-D).toISOString().slice(0,10) !== to || end <= start) fail('Invalid window');
  const rules = owners(codeowners), rows = clean(events), totals = {prs_in_window:0,prs_with_request:0,t1_hours_total:0,t1_hours_single_route:0,t1_hours_multi_route:0,t1_hours_unroutable:0};
  const demand = {value:blank(),failure:blank(),untraced:blank()}, excluded = {no_review_request:0,open_unmerged_in_window:0}, pools = new Map();
  for (const e of rows) {
    if (e.opened >= end || (e.merged !== null && e.merged < start)) continue;
    totals.prs_in_window++; if (e.merged === null || e.merged >= end) excluded.open_unmerged_in_window++;
    const req = e.requests.find(r => r.at >= start && r.at < end);
    if (!req) { if (!e.requests.length) excluded.no_review_request++; continue; }
    totals.prs_with_request++;
    const own = new Set(); for (const f of e.files) { let matched = []; for (const r of rules) if (r.re.test(f)) matched = r.pools; for (const p of matched) own.add(p); }
    const route = own.size === 0 ? 'unroutable' : own.size === 1 ? 'single_route' : 'multi_route';
    const action = e.actions.find(a => a.at >= req.at && a.at < end && a.kind === 'human' && !a.is_author);
    const stop = Math.min(action?.at ?? end, e.merged ?? end, end); const hours = (stop-req.at)/H;
    const cls = !e.request_id ? 'untraced' : /^(failure|defect|bug|incident|rework)(?:[:/#-]|$)/i.test(e.request_id) ? 'failure' : 'value';
    totals.t1_hours_total += hours; totals['t1_hours_'+route] += hours;
    const d = demand[cls]; d.prs++; d.t1_hours_total += hours; d['t1_hours_'+route] += hours;
    if (!pools.has(req.pool)) pools.set(req.pool, []); pools.get(req.pool).push({hours,route,start:req.at,stop,cls});
  }
  if (!totals.prs_with_request) { const e = new Error('Window contains no review requests'); e.exitCode=3; throw e; }
  const by_pool = [...pools].sort(([a],[b])=>a.localeCompare(b)).map(([pool,items]) => {
    const single = items.filter(x=>x.route==='single_route').reduce((s,x)=>s+x.hours,0), multi = items.filter(x=>x.route==='multi_route').reduce((s,x)=>s+x.hours,0), unroute = items.filter(x=>x.route==='unroutable').reduce((s,x)=>s+x.hours,0);
    const waits = items.map(x=>x.hours), lambda = items.length/((end-start)/D), W = median(waits), L = items.reduce((s,x)=>s+x.hours,0)/((end-start)/H);
    const levels = items.map(x=>({wip:items.filter(y=>y.start<=x.start && y.stop>x.start).length,wait:x.hours}));
    let cliff = null; for (const level of [...new Set(levels.map(x=>x.wip))].sort((a,b)=>a-b)) { const low=levels.filter(x=>x.wip<level).map(x=>x.wait), high=levels.filter(x=>x.wip>=level).map(x=>x.wait); if (low.length>=2 && high.length>=2 && median(high)>2*median(low) && median(high)>median(low)+1) { cliff=level; break; } }
    const by_demand_class = {}; for (const c of Object.keys(demand)) { const subset=items.filter(x=>x.cls===c); by_demand_class[c]={t1_hours_single_route:subset.filter(x=>x.route==='single_route').reduce((s,x)=>s+x.hours,0),t1_hours_multi_route_absorbable:subset.filter(x=>x.route==='multi_route').reduce((s,x)=>s+x.hours,0),t1_hours_unroutable:subset.filter(x=>x.route==='unroutable').reduce((s,x)=>s+x.hours,0)}; }
    return {pool,prs:items.length,lambda_per_day:lambda,W_median_hours:W,L_avg_wip:L,t1_hours_single_route:single,t1_hours_multi_route_absorbable:multi,t1_hours_unroutable:unroute,single_route_share:(single+multi+unroute)?single/(single+multi+unroute):0,breaks_at_wip:cliff,by_demand_class};
  });
  const sum = totals.t1_hours_single_route+totals.t1_hours_multi_route+totals.t1_hours_unroutable;
  return {window:{from,to},totals,split_check:{difference:sum-totals.t1_hours_total,holds:Math.abs(sum-totals.t1_hours_total)<1e-9},by_pool,by_demand_class:demand,excluded,drum:by_pool.slice().sort((a,b)=>b.t1_hours_single_route-a.t1_hours_single_route || a.pool.localeCompare(b.pool))[0]?.pool ?? null};
}
