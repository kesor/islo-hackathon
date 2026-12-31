(function (root) {
'use strict';
const mapping = {declared_intent:'missing_intent',test_delta_present:'no_test_delta',verification_artifact_fresh:'stale_verification',blast_radius_covers_paths:'unlisted_path'};
const fields = Object.keys(mapping), reasons = [...Object.values(mapping),'other'];
function fail(s) { throw new Error(s); }
function time(s) { if(typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s) || !Number.isFinite(Date.parse(s))) fail('Invalid ISO timestamp'); return Date.parse(s); }
function day(s) { if(typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s+'T00:00:00Z')) || new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s) fail('Invalid period date'); return Date.parse(s+'T00:00:00Z'); }
function calculate(history, rule, options={}) {
 if (!Array.isArray(history)) fail('History must be an array');
 if (!rule || !Array.isArray(rule.required) || rule.required.some(x=>!fields.includes(x)) || new Set(rule.required).size !== rule.required.length || !Number.isFinite(rule.reviewer_minutes_per_round) || rule.reviewer_minutes_per_round < 0 || !Number.isFinite(rule.clean_hold_minutes_cap) || rule.clean_hold_minutes_cap < 0) fail('Invalid rule');
 const min=options.minCell ?? 5; if(!Number.isInteger(min)||min<1) fail('min-cell must be a positive integer');
 const start=options.start ? day(options.start) : -Infinity, end=options.end ? day(options.end)+86400000 : Infinity; if(start>=end) fail('Invalid period range');
 const groups=new Map();
 for (const p of history) {
  if(!p || (typeof p.id!=='string' && typeof p.id!=='number') || typeof p.repo!=='string' || !p.repo.trim() || !p.kit_at_open || !fields.every(k=>typeof p.kit_at_open[k]==='boolean') || !Array.isArray(p.rounds) || typeof p.linked_customer_item!=='boolean' || !Array.isArray(p.paths_touched) || !p.paths_touched.every(x=>typeof x==='string')) fail('Invalid PR record');
  const opened=time(p.opened_at), ready=time(p.first_ready_at), merged=time(p.merged_at); if(opened>ready || ready>merged) fail('Invalid PR timeline');
  for(const r of p.rounds) { if(!r || !['approve','change_requested'].includes(r.verdict) || !Array.isArray(r.reason_codes) || r.reason_codes.some(x=>!reasons.includes(x)) || time(r.at)<opened || time(r.at)>merged) fail('Invalid review round'); }
  if(merged<start || merged>=end) continue;
  if(!groups.has(p.repo)) groups.set(p.repo,[]); groups.get(p.repo).push(p);
 }
 function row(repo, prs) {
  let b=0, held=0, minutes=0, value=0, before=0, after=0;
  for(const p of prs) {
   const missing=rule.required.filter(k=>!p.kit_at_open[k]);
   const changes=p.rounds.filter(r=>r.verdict==='change_requested');
   const prevented=changes.filter(r=>r.reason_codes.some(c=>missing.some(k=>mapping[k]===c)));
   b+=prevented.length; if(p.linked_customer_item) value+=prevented.length;
   if(changes.length===0) before++;
   if(changes.length===prevented.length) after++;
   if(missing.length && prevented.length===0) {held++; minutes+=Math.min((time(p.first_ready_at)-time(p.opened_at))/60000,rule.clean_hold_minutes_cap);}
  }
  const n=prs.length, saved=b*rule.reviewer_minutes_per_round/60, hold=minutes/60, net=saved-hold, share=n?held/n:0, rb=n?before/n:1, ra=n?after/n:1;
  const verdict=(net<0 || (net===0 && hold>0) || share>0.4)?'REJECT':(net>0 && share<=0.2 && ra>rb)?'ENABLE':'TIGHTEN';
  return {repo,pr_count:n,bounces_prevented:b,reviewer_hours_saved:saved,clean_prs_held:held,clean_hold_hours_added:hold,clean_held_share:share,net_reviewer_hours:net,rty_before:rb,rty_after:ra,value_hours_freed:value*rule.reviewer_minutes_per_round/60,failure_hours_freed:(b-value)*rule.reviewer_minutes_per_round/60,verdict};
 }
 const all=[...groups.values()].flat();
 // Suppress the entire result if any group is small: totals could reveal it by subtraction.
 if(all.length<min || [...groups.values()].some(g=>g.length<min)) return {period_start:options.start||null,period_end:options.end||null,minimum_cell:min,overall:'<suppressed>',repos:'<suppressed>'};
 return {period_start:options.start||null,period_end:options.end||null,minimum_cell:min,overall:row('ALL',all),repos:[...groups.entries()].sort(([a],[b])=>a.localeCompare(b,'en')).map(([repo,prs])=>row(repo,prs))};
}
root.KitLedger={calculate};
})(typeof globalThis==='object'?globalThis:this);
