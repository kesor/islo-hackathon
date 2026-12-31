/* Shared browser/Node analysis; timestamps are milliseconds UTC. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const fields = ['iid','opened_at','first_human_touch_at','approved_at','merged_at','closed_at','release_tag','area'];
  const stamp = (v, field, nullable = true) => {
    if (v === null && nullable) return null;
    if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(v)) throw Error(`Invalid ${field}: expected ISO-8601 UTC`);
    const t = Date.parse(v);
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0,19) !== v.slice(0,19)) throw Error(`Invalid ${field}`);
    return t;
  };
  const median = a => { if (!a.length) return null; a = a.slice().sort((x,y)=>x-y); const n = a.length; return n%2 ? a[(n-1)/2] : (a[n/2-1]+a[n/2])/2; };
  const round = x => x === null ? null : Math.round(x * 10000) / 10000;
  function analyze(input, options = {}) {
    const {windowDays = 90, minN = 8, tolerance = 0.15, changelog = [], asOf} = options;
    if (!Number.isInteger(windowDays) || windowDays < 1 || !Number.isInteger(minN) || minN < 1 || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1) throw Error('Invalid analysis options');
    if (!Array.isArray(input) || !Array.isArray(changelog) || changelog.some(x => typeof x !== 'string' || !x.trim())) throw Error('Expected MR array and changelog tag array');
    const ids = new Set();
    const rows = input.map((r, i) => {
      if (!r || typeof r !== 'object' || Array.isArray(r) || fields.some(k => !(k in r)) || Object.keys(r).some(k => !fields.includes(k))) throw Error(`Record ${i}: missing or unknown field`);
      if (!(typeof r.iid === 'string' && r.iid.trim() || Number.isSafeInteger(r.iid) && r.iid > 0) || ids.has(String(r.iid))) throw Error(`Record ${i}: invalid or duplicate iid`);
      ids.add(String(r.iid));
      if (typeof r.area !== 'string' || !r.area.trim() || !(r.release_tag === null || typeof r.release_tag === 'string' && r.release_tag.trim())) throw Error(`Record ${i}: invalid area or release_tag`);
      const o=stamp(r.opened_at,'opened_at',false), t=stamp(r.first_human_touch_at,'first_human_touch_at'), a=stamp(r.approved_at,'approved_at'), m=stamp(r.merged_at,'merged_at'), c=stamp(r.closed_at,'closed_at');
      if ([t,a,m,c].some(x => x !== null && x < o) || a !== null && (t === null || a < t) || m !== null && (a === null || m < a) || m !== null && c !== null && c < m || c !== null && [t,a].some(x=>x!==null && x>c)) throw Error(`Record ${i}: inconsistent event order`);
      return {...r,o,t,a,m,c,end:m ?? c};
    });
    const allTimes=rows.flatMap(r=>[r.o,r.t,r.a,r.m,r.c].filter(x=>x!==null));
    const end = asOf === undefined ? (allTimes.length ? Math.max(...allTimes) : Date.parse('1970-01-01T00:00:00Z')) : stamp(asOf,'asOf',false);
    if (allTimes.some(t=>t>end)) throw Error('Event after as-of time');
    const start=end-windowDays*DAY;
    // WIP is the number already open when an item arrives, plus the arrival itself.
    // Simultaneous arrivals all see one another; departures at that instant are excluded.
    const wipAt = time => rows.filter(r=>r.o<=time && (r.end===null || r.end>time)).length;
    const merged=rows.filter(r=>r.m!==null && r.m>start && r.m<=end);
    const groups=new Map();
    for (const r of merged) { const w=wipAt(r.o); if (!groups.has(w)) groups.set(w,[]); groups.get(w).push(r); }
    // Exposure at each WIP level allows fair rate comparison even when levels persist for different durations.
    const points=[start,end,...rows.flatMap(r=>[r.o,r.end].filter(x=>x!==null && x>start && x<end))].sort((a,b)=>a-b);
    const exposure=new Map(); let occupied=0;
    for (let i=0;i<points.length-1;i++) { const dt=points[i+1]-points[i]; if (!dt) continue; const w=wipAt(points[i]); exposure.set(w,(exposure.get(w)||0)+dt); occupied+=w*dt; }
    const bins=[...groups].sort((a,b)=>a[0]-b[0]).map(([w, rs])=>({wip:w,n:rs.length, exposure_days:round((exposure.get(w)||0)/DAY), merges_per_week:(exposure.get(w)||0) ? round(rs.length*7*DAY/exposure.get(w)) : null, median_lead_days:round(median(rs.map(r=>(r.m-r.o)/DAY))), median_t1_days:round(median(rs.filter(r=>r.t!==null).map(r=>(r.t-r.o)/DAY))), median_t2_days:round(median(rs.filter(r=>r.a!==null && r.t!==null).map(r=>(r.a-r.t)/DAY)))}));
    const eligible=bins.filter(b=>b.n>=minN && b.merges_per_week!==null); const base=eligible[0]; let cliff=null,ceiling=null;
    if (base) for (let i=1;i<eligible.length;i++) { const b=eligible[i], prev=eligible[i-1]; if (b.median_lead_days>2*base.median_lead_days && b.merges_per_week<=prev.merges_per_week) { cliff=b.wip; ceiling=prev.wip; break; } }
    const L=occupied/(windowDays*DAY), lambda=merged.length/windowDays; // Little's Law requires mean, not median.
    const mean=merged.length ? merged.reduce((s,r)=>s+(r.m-r.o)/DAY,0)/merged.length : null;
    const product=mean===null ? null : lambda*mean; const residual=product===null ? null : L===0 ? (product===0 ? 0 : 1) : Math.abs(L-product)/L;
    const stale=rows.filter(r=>r.o<=end && (r.end===null || r.end>end)).map(r=>({iid:r.iid,age_days:round((end-r.o)/DAY),stage:r.t===null?'awaiting first touch':r.a===null?'in review':'approved'})).sort((a,b)=>b.age_days-a.age_days || String(a.iid).localeCompare(String(b.iid),'en')).slice(0,10);
    const linked=merged.filter(r=>r.release_tag!==null && changelog.includes(r.release_tag)).length;
    return {as_of:new Date(end).toISOString(),window_days:windowDays,min_n:minN,tolerance,baseline:base?.wip ?? null,ceiling,cliff,bins,points:merged.map(r=>({wip:wipAt(r.o),lead_days:round((r.m-r.o)/DAY)})),little_law:{average_wip:round(L),merges_per_day:round(lambda),mean_lead_days:round(mean),lambda_w:round(product),relative_residual:round(residual),possible_right_censoring:residual!==null && residual>tolerance},stale,merged:merged.length,customer_linked:linked,inventory:merged.length-linked,insufficient_data:!base};
  }
  function format(r) {
    const f=x=>x===null?'—':String(x); const lines=[`WIP Cliff Probe | ${r.as_of} | ${r.window_days} days`, `Baseline ${f(r.baseline)} | ceiling ${f(r.ceiling)} | cliff ${f(r.cliff)}${r.insufficient_data?' | insufficient data':''}`, 'WIP  n  merges/week  lead d  T1 d  T2 d'];
    for (const b of r.bins.slice(0,10)) lines.push(`${b.wip}  ${b.n}  ${f(b.merges_per_week)}  ${f(b.median_lead_days)}  ${f(b.median_t1_days)}  ${f(b.median_t2_days)}`);
    lines.push(`Little’s Law L=${r.little_law.average_wip} λW=${f(r.little_law.lambda_w)} residual=${f(r.little_law.relative_residual)}${r.little_law.possible_right_censoring?' (possible censoring)':''}`,`Merged ${r.merged} | customer-linked ${r.customer_linked} | inventory ${r.inventory}`, 'Stale: '+(r.stale.map(s=>`#${s.iid} ${s.age_days}d ${s.stage}`).join('; ')||'none'));
    return lines.join('\n');
  }
  root.WipCliff = {analyze,format};
})(globalThis);
