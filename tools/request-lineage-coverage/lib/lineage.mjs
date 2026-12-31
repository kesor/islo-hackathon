// Pure analysis; input references must already be verified as customer requests.
export function analyze(changes, releases, windowReleases = 1) {
  if (!Array.isArray(changes) || !Array.isArray(releases)) throw Error('changes and releases must be arrays');
  if (!Number.isInteger(windowReleases) || windowReleases < 1) throw Error('window-releases must be a positive integer');
  const date = (v, label) => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error(`invalid ${label}`); return Date.parse(v); };
  const rs = releases.map(r => { if (!r || typeof r.tag !== 'string' || !r.tag.trim()) throw Error('invalid release tag'); return {tag:r.tag, time:date(r.released_at,'released_at'), released_at:r.released_at}; }).sort((a,b)=>a.time-b.time || a.tag.localeCompare(b.tag));
  if (new Set(rs.map(r=>r.tag)).size !== rs.length || new Set(rs.map(r=>r.time)).size !== rs.length) throw Error('duplicate release tag or timestamp');
  const cs = changes.map(c => {
    if (!c || typeof c.id !== 'string' || !c.id.trim() || typeof c.repo !== 'string' || !c.repo.trim() || !Array.isArray(c.request_refs) || c.request_refs.some(x=>typeof x !== 'string' || !x.trim()) || !Number.isSafeInteger(c.lines_changed) || c.lines_changed < 0 || !Number.isSafeInteger(c.files_changed) || c.files_changed < 0 || ![c.fix_of,c.reverts,c.release_tag].every(x=>x === null || (typeof x === 'string' && x.trim()))) throw Error('invalid change fields');
    const ready=date(c.first_ready_at,'first_ready_at'), merged=date(c.merged_at,'merged_at');
    if (ready > merged) throw Error('first_ready_at after merged_at');
    const i = c.release_tag === null ? rs.findIndex(r=>r.time >= merged) : rs.findIndex(r=>r.tag === c.release_tag);
    if (c.release_tag !== null && (i < 0 || rs[i].time < merged || (i > 0 && rs[i-1].time >= merged))) throw Error('release_tag does not match merge window');
    return {id:c.id, repo:c.repo, ready, merged, lines:c.lines_changed, refs:[...new Set(c.request_refs)], failure:!!(c.fix_of || c.reverts), i};
  });
  if (new Set(cs.map(c=>JSON.stringify([c.repo,c.id]))).size !== cs.length) throw Error('duplicate change id in repository');
  const median = a => { if (!a.length) return null; a.sort((x,y)=>x-y); const m=Math.floor(a.length/2); return a.length%2 ? a[m] : (a[m-1]+a[m])/2; };
  const calc = a => {
    const linked=a.filter(c=>c.refs.length && !c.failure), unlinked=a.filter(c=>!c.refs.length && !c.failure), lines=a.reduce((s,c)=>s+c.lines,0), sum=x=>x.reduce((s,c)=>s+c.lines,0), share=(n,d)=>d ? n/d : 0;
    const ll=median(linked.map(c=>c.lines)), ul=median(unlinked.map(c=>c.lines)), lh=median(linked.map(c=>(c.merged-c.ready)/3600000)), uh=median(unlinked.map(c=>(c.merged-c.ready)/3600000));
    const larger=ll!==null && ul!==null && ul>ll, slower=lh!==null && uh!==null && uh>lh;
    const flag=larger && slower?'both':larger?'unlinked_larger':slower?'unlinked_slower':'none';
    return {changes:a.length, linked_count:linked.length, linked_count_share:share(linked.length,a.length), linked_line_share:share(sum(linked),lines), linked_failure_line_share:share(sum(a.filter(c=>c.failure && c.refs.length)),lines), unlinked_failure_line_share:share(sum(a.filter(c=>c.failure && !c.refs.length)),lines), untraced_inventory_lines:sum(a.filter(c=>!c.refs.length)), total_lines:lines, bias:{linked_median_lines:ll,unlinked_median_lines:ul,linked_median_lead_hours:lh,unlinked_median_lead_hours:uh,flag,note:flag==='none'?'No larger or slower unlinked median detected; missing groups cannot be compared.':`Unlinked work is ${larger?'larger':''}${larger&&slower?' and ':''}${slower?'slower':''} at the median; linked-only measures may be optimistic.`}};
  };
  const windows=[];
  for (let end=0;end<rs.length;end++) { const start=Math.max(0,end-windowReleases+1); const a=cs.filter(c=>c.i>=start && c.i<=end); const repos=[...new Set(a.map(c=>c.repo))].sort().map(repo=>({repo,...calc(a.filter(c=>c.repo===repo))})); windows.push({tag:rs[end].tag,released_at:rs[end].released_at,window_start_tag:rs[start].tag,...calc(a),repositories:repos}); }
  const requests=new Map();
  for (const c of cs.filter(c=>c.i>=0 && !c.failure)) for (const ref of c.refs) { const key=JSON.stringify([c.repo,ref]); const x=requests.get(key) || {repo:c.repo,request_id:ref,ready:c.ready,first:c.i,last:c.i}; x.ready=Math.min(x.ready,c.ready); x.first=Math.min(x.first,c.i); x.last=Math.max(x.last,c.i); requests.set(key,x); }
  const requestRows=[...requests.values()].sort((a,b)=>a.repo.localeCompare(b.repo)||a.request_id.localeCompare(b.request_id)).map(x=>({repo:x.repo,request_id:x.request_id,first_ready_at:new Date(x.ready).toISOString(),released_at:rs[x.last].released_at,lead_hours:(rs[x.last].time-x.ready)/3600000,releases_spanned:x.last-x.first+1}));
  const shipped=cs.filter(c=>c.i>=0), summary=calc(shipped);
  return {releases:windows,requests:requestRows,summary:{...summary,customer_linked_throughput_upper_bound_share:summary.linked_count_share,unreleased_changes:cs.length-shipped.length,unreleased_lines:cs.filter(c=>c.i<0).reduce((s,c)=>s+c.lines,0)}};
}
