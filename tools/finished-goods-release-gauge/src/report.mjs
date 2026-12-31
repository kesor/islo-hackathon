const DAY = 86400000;
const stamp = (v, label) => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error(`Invalid ${label}`);
  return Date.parse(v);
};
export const percentile = (values, p) => values.length ? [...values].sort((a,b)=>a-b)[Math.ceil(p * values.length)-1] : null;
const stats = v => ({p50:percentile(v,.5), p85:percentile(v,.85), max:v.length ? Math.max(...v) : null});
const ratio = (a,b) => b ? a/b : null;
export function report(merges, releases, asOf, windowDays=90, outcomes) {
  const now=stamp(asOf,'as-of');
  if (!Array.isArray(merges) || !Array.isArray(releases) || !Number.isInteger(windowDays) || windowDays<1) throw Error('Invalid input or window');
  const seen=new Set(), items=[], prs=new Map(), warnings=[];
  for (const m of merges) {
    if (!m || typeof m.sha!=='string' || !m.sha.trim() || !Number.isInteger(m.pr) || m.pr<1 || !(m.customer_ref === null || typeof m.customer_ref === 'string')) throw Error('Invalid merge');
    const time=stamp(m.merged_at,'merge timestamp');
    if (seen.has(m.sha)) continue;
    if (prs.has(m.pr)) throw Error(`Duplicate PR ${m.pr}`);
    seen.add(m.sha); const item={sha:m.sha,pr:m.pr,merged_at:m.merged_at,time,customer_ref:typeof m.customer_ref==='string' && m.customer_ref.trim() ? m.customer_ref : null};
    items.push(item); prs.set(m.pr,item);
  }
  const sortedReleases = releases.map(r=>{
    if (!r || typeof r.name!=='string' || !Array.isArray(r.prs) || r.prs.some(p=>!Number.isInteger(p)||p<1)) throw Error('Invalid release');
    return {name:r.name,released_at:r.released_at,time:stamp(r.released_at,'release timestamp'),prs:r.prs};
  }).sort((a,b)=>a.time-b.time || a.name.localeCompare(b.name,'en'));
  const batches=[];
  for (const r of sortedReleases) {
    if (r.time>now) continue;
    const lags=[];
    for (const pr of new Set(r.prs)) {
      const m=prs.get(pr);
      if (!m) { warnings.push(`Release ${r.name} references unknown PR #${pr}`); continue; }
      if (r.time<m.time) throw Error(`Release before merge for PR #${pr}`);
      if (!m.released && m.time<=now) { m.released=r; lags.push((r.time-m.time)/DAY); }
    }
    batches.push({name:r.name,released_at:r.released_at,size:lags.length,lag:stats(lags)});
  }
  const eligible=items.filter(m=>m.time<=now), inventory=eligible.filter(m=>!m.released).map(m=>({sha:m.sha,pr:m.pr,merged_at:m.merged_at,customer_ref:m.customer_ref,age_days:(now-m.time)/DAY})).sort((a,b)=>b.age_days-a.age_days || a.pr-b.pr);
  const period=(end)=>{
    const inWindow=eligible.filter(m=>m.time>end-windowDays*DAY && m.time<=end);
    const shipped=inWindow.filter(m=>m.released && m.released.time<=end && m.customer_ref).length;
    const untraced=inWindow.filter(m=>!m.customer_ref).length;
    const ages=eligible.filter(m=>m.time<=end && (!m.released || m.released.time>end)).map(m=>(end-m.time)/DAY);
    return {merged:inWindow.length,shipped_customer_visible:shipped,realization_ratio:ratio(shipped,inWindow.length),untraced,untracedShare:ratio(untraced,inWindow.length),inventory_age:stats(ages)};
  };
  const current=period(now), previous=period(now-windowDays*DAY);
  const constraint=current.inventory_age.p85!==null && previous.inventory_age.p85!==null && current.realization_ratio!==null && previous.realization_ratio!==null ? current.inventory_age.p85>previous.inventory_age.p85 && current.realization_ratio<previous.realization_ratio : null;
  const result={as_of:asOf,window_days:windowDays,current,previous,release_batch_constraint:constraint,unshipped:inventory,unshipped_untraced:inventory.filter(m=>!m.customer_ref).length,release_batches:batches,warnings};
  if (outcomes!==undefined) result.outcomes=outcomes;
  return result;
}
