(function(root){
'use strict';
const time = (v, label) => { const n = Date.parse(v); if (!Number.is.isFinite(n)) throw new Error('Invalid timestamp: '+label); return n; };
const med = a => { if (!a.length) return 0; a.sort((x,y)=>x-y); const i=Math.floor(a.length/2); return a.length%2?a[i]:(a[i-1]+a[i])/2; };
const sort = (a,b)=>String(a).localeCompare(String(b),'en');
function analyze(data, selected) {
 if (!data || !Array.isArray(data.requests) || !Array.isArray(data.changes) || !Array.isArray(data.releases)) throw new Error('Expected requests, changes and releases arrays');
 const reqs=data.requests.map(r=>({id:String(r.id), opened:time(r.opened_at,'request')}));
 const changes=data.changes.map(c=>({id:String(c.id),opened:time(c.opened_at,'change'),touch:time(c.first_touch_at,'first touch'),merged:time(c.merged_at,'merge'),station:String(c.queue_station||'review'),kind:String(c.kind||'value').toLowerCase(),request:c.request_id==null?null:String(c.request_id),fix:c.fixes_sha==null?null:String(c.fixes_sha)}));
 for(const c of changes) { if(c.opened>c.touch || c.touch>c.merged) throw new Error('Change timestamps out of order: '+c.id); if(c.fix && c.kind==='value') c.kind='fix'; }
 const releases=data.releases.map(r=>({tag:String(r.tag),at:time(r.released_at,'release'),ids:new Set(r.contains_changes.map(String))})).sort((a,b)=>a.at-b.at||sort(a.tag,b.tag));
 if(selected && !releases.some(r=>r.tag===selected)) throw new Error('Unknown release: '+selected);
 const known=new Set(reqs.map(r=>r.id));
 const untraced=c=>!c.request || !known.has(c.request);
 const rows=[];
 for(const req of reqs) {
  const own=changes.filter(c=>c.request===req.id && c.kind==='value');
  const rel=releases.find(r=>(!selected||r.tag===selected) && own.some(c=>r.ids.has(c.id) && c.merged<=r.at));
  if(!rel) continue;
  const included=own.filter(c=>c.opened<=rel.at && c.merged<=rel.at && rel.ids.has(c.id));
  if(!included.length || rel.at<req.opened) continue;
  const start=Math.max(req.opened,Math.min(...included.map(c=>c.opened)));
  const events=new Set([start,rel.at]);
  for(const c of included) { events.add(Math.max(start,Math.min(rel.at,c.opened))); events.add(Math.max(start,Math.min(rel.at,c.touch))); }
  const failure=changes.filter(c=>c.kind!=='value');
  for(const c of failure) { events.add(Math.max(start,Math.min(rel.at,c.opened))); events.add(Math.max(start,Math.min(rel.at,c.touch))); }
  const points=[...events].sort((a,b)=>a-b); let shadow=0; const sources=new Set();
  for(let i=0;i<points.length-1;i++) { const a=points[i],b=points[i+1]; if(a===b) continue; const queued=included.filter(c=>c.opened<b && c.touch>a); const overlap=failure.filter(f=>f.opened<b && f.touch>a && queued.some(c=>c.station===f.station)); if(overlap.length) {shadow+=b-a; for(const f of overlap) sources.add(f.station+':'+f.kind); } }
  const lead=(rel.at-req.opened)/3600000, pre=(start-req.opened)/3600000, sh=shadow/3600000;
  rows.push({id:req.id,release:rel.tag,lead_time_days:lead/24,pre_start_days:pre/24,value_touch_hours:lead-pre-sh,shadow_hours:sh,shadow_share:lead?sh/lead:0,shadow_sources:[...sources].sort(sort)});
 }
 rows.sort((a,b)=>sort(a.id,b.id));
 const visible=releases.filter(r=>!selected||r.tag===selected);
 const relrows=visible.map(r=>{const rr=rows.filter(x=>x.release===r.tag); return {tag:r.tag,median_lead_time_days:med(rr.map(x=>x.lead_time_days)),median_pre_start_hours:med(rr.map(x=>x.pre_start_days*24)),median_value_touch_hours:med(rr.map(x=>x.value_touch_hours)),median_shadow_hours:med(rr.map(x=>x.shadow_hours)),median_shadow_share:med(rr.map(x=>x.shadow_share)),untraced_changes:changes.filter(c=>r.ids.has(c.id)&&untraced(c)).length};}).sort((a,b)=>sort(a.tag,b.tag));
 const scope=selected?changes.filter(c=>visible[0].ids.has(c.id)):changes;
 return {requests:rows,releases:relrows,totals:{traced_requests:rows.length,untraced_changes:scope.filter(untraced).length,value_changes:scope.filter(c=>c.kind==='value').length,failure_changes:scope.filter(c=>c.kind!=='value').length}};
}
if(typeof module!=='undefined' && module.exports) module.exports={analyze}; else root.RLTS={analyze};
})(globalThis);
