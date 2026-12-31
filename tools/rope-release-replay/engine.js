/* Pure replay engine, shared by Node and the standalone page. */
(function (root) {
'use strict';
const H=3600000, W=168*H;
const fail=s=>{throw new Error(s)};
const quant=(a,p)=>{if(!a.length)return null; const b=[...a].sort((x,y)=>x-y), i=(b.length-1)*p, lo=Math.floor(i); return b[lo]+(b[Math.ceil(i)]-b[lo])*(i-lo)};
const time=(s,label)=>{if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(s)||!Number.isFinite(Date.parse(s)))fail('Invalid UTC timestamp: '+label);return Date.parse(s)};
function validate(raw,p){
 if(!Array.isArray(raw)||!raw.length)fail('Events are empty');
 if(!p||typeof p!=='object'||Array.isArray(p))fail('Invalid preregistration');
 const start=time(p.window_start,'window_start'), end=time(p.window_end,'window_end');
 if(end<=start||!Number.isInteger(p.lanes)||p.lanes<1||p.lanes>100||!Number.isInteger(p.b_min)||p.b_min<1||!Number.isInteger(p.b_max)||p.b_max<p.b_min||p.b_max>500||!Number.isFinite(p.rate_tolerance)||p.rate_tolerance<0||p.rate_tolerance>1||!Number.isFinite(p.wait_tolerance_hours)||p.wait_tolerance_hours<0||!Number.isFinite(p.fidelity_wait_tolerance_hours)||p.fidelity_wait_tolerance_hours<0||!Number.isFinite(p.target_wait_hours)||p.target_wait_hours<0)fail('Invalid preregistration parameters');
 let ids=new Set(); const allowed=new Set(['id','opened_at','first_touch_at','approved_at','merged_at','changed_lines','area','request_id']);
 const events=raw.map((x,i)=>{
  if(!x||typeof x!=='object'||Array.isArray(x))fail('Invalid event '+(i+1));
  for(const k of Object.keys(x))if(!allowed.has(k))fail('Rejected field: '+k);
  if((typeof x.id!=='string'&&typeof x.id!=='number')||String(x.id)===''||ids.has(String(x.id)))fail('Missing or duplicate id'); ids.add(String(x.id));
  if(!Number.isFinite(x.changed_lines)||x.changed_lines<0||!Number.isInteger(x.changed_lines))fail('Invalid changed_lines');
  for(const k of ['area','request_id'])if(x[k]!=null&&(typeof x[k]!=='string'||!x[k].trim()))fail('Invalid '+k);
  const opened=time(x.opened_at,'opened_at'), touch=x.first_touch_at==null?null:time(x.first_touch_at,'first_touch_at'), approval=x.approved_at==null?null:time(x.approved_at,'approved_at'), merge=x.merged_at==null?null:time(x.merged_at,'merged_at');
  if((touch!==null&&touch<opened)||(approval!==null&&(touch===null||approval<=touch))||(merge!==null&&(approval===null||merge<approval)))fail('Invalid event ordering');
  return {opened,touch,approval,merge,linked:!!x.request_id, area:x.area||'Unspecified'};
 });
 return {events,start,end};
}
function replay(events,p,start,end,B){
 // Full historical warm-up, but only offered starts in the window enter reported counts.
 const jobs=events.filter(x=>x.approval!==null&&x.opened<end).sort((a,b)=>a.opened-b.opened||a.touch-b.touch);
 const lanes=Array(p.lanes).fill(-Infinity), active=[], done=[]; let lastAdmission=-Infinity;
 for(const j of jobs){
  let admitted=Math.max(j.opened,lastAdmission);
  active.sort((a,b)=>a-b);
  while(active.length && active[0]<=admitted)active.shift();
  if(Number.isFinite(B)&&active.length>=B){admitted=active[0];while(active.length && active[0]<=admitted)active.shift();}
  lastAdmission=admitted;
  let lane=0; for(let k=1;k<lanes.length;k++)if(lanes[k]<lanes[lane])lane=k;
  const begin=Math.max(admitted,lanes[lane]); const approval=begin+(j.approval-j.touch); lanes[lane]=approval; active.push(approval);
  done.push({...j,admitted,begin,finish:approval,simMerge:j.merge===null?null:approval+(j.merge-j.approval)});
 }
 const offered=jobs.filter(j=>j.opened>=start), inwin=done.filter(j=>j.opened>=start), admitted=inwin.filter(j=>j.admitted<end), staged=inwin.length-admitted.length;
 const waits=done.filter(j=>j.begin>=start&&j.begin<end).map(j=>(j.begin-j.admitted)/H);
 const points=[];for(const j of done){if(j.admitted<end&&j.finish>start){points.push([Math.max(start,j.admitted),1],[Math.min(end,j.finish),-1]);}}
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); let wip=0,max=0,integral=0,last=start; for(const [t,d] of points){integral+=wip*(t-last); wip+=d;max=Math.max(max,wip);last=t;}
 const completed=done.filter(j=>j.finish>=start&&j.finish<end), merges=done.filter(j=>j.simMerge!==null&&j.simMerge>=start&&j.simMerge<end);
 const weekly=[];for(let t=start;t<end;t+=W){const edge=Math.min(t+W,end);weekly.push({week:new Date(t).toISOString().slice(0,10),offered:done.filter(j=>j.opened<edge).length,admitted:done.filter(j=>j.admitted<edge).length,approved:done.filter(j=>j.finish<edge).length,merged:done.filter(j=>j.simMerge!==null&&j.simMerge<edge).length});}
 return {B:Number.isFinite(B)?B:null,median_wait_hours:quant(waits,.5),p90_wait_hours:quant(waits,.9),approval_per_week:completed.length/((end-start)/W),merged_per_week:merges.length/((end-start)/W),customer_linked_per_week:merges.filter(j=>j.linked).length/((end-start)/W),max_wip:max,mean_wip:integral/(end-start),offered:offered.length,admitted:admitted.length,staged_starts:staged,start_delay_p90_hours:quant(admitted.map(j=>(j.admitted-j.opened)/H),.9),weekly};
}
function analyze(raw,p){
 const {events,start,end}=validate(raw,p), weeks=(end-start)/W;
 const approved=events.filter(j=>j.approval!==null), actualTouches=approved.filter(j=>j.touch>=start&&j.touch<end), actualApprovals=approved.filter(j=>j.approval>=start&&j.approval<end), actualMerges=approved.filter(j=>j.merge!==null&&j.merge>=start&&j.merge<end);
 const observed={median_wait_hours:quant(actualTouches.map(j=>(j.touch-j.opened)/H),.5),p90_wait_hours:quant(actualTouches.map(j=>(j.touch-j.opened)/H),.9),approval_per_week:actualApprovals.length/weeks,merged_per_week:actualMerges.length/weeks,customer_linked_per_week:actualMerges.filter(j=>j.linked).length/weeks,censored:events.filter(j=>j.approval===null).length,arrival_per_week:approved.filter(j=>j.opened>=start&&j.opened<end).length/weeks};
 const baseline=replay(events,p,start,end,Infinity), close=(a,b)=>Math.abs(a-b)<=p.rate_tolerance*Math.max(a,b,1/weeks)+1e-10;
 const fidelity={passed:actualTouches.length>0&&baseline.p90_wait_hours!==null&&Math.abs(baseline.p90_wait_hours-observed.p90_wait_hours)<=p.fidelity_wait_tolerance_hours&&close(baseline.approval_per_week,observed.approval_per_week)&&close(baseline.merged_per_week,observed.merged_per_week)&&close(baseline.customer_linked_per_week,observed.customer_linked_per_week),baseline,wait_p90_error_hours:baseline.p90_wait_hours===null||observed.p90_wait_hours===null?null:baseline.p90_wait_hours-observed.p90_wait_hours};
 const sweep=[];for(let b=p.b_min;b<=p.b_max;b++)sweep.push(replay(events,p,start,end,b));
 const valid=sweep.filter(r=>r.p90_wait_hours!==null),floor=valid.length?Math.min(...valid.map(r=>r.p90_wait_hours)):null;
 const recommendation=fidelity.passed?sweep.find(r=>r.p90_wait_hours!==null&&r.p90_wait_hours<=floor+p.wait_tolerance_hours&&r.approval_per_week>=observed.approval_per_week*(1-p.rate_tolerance)&&r.merged_per_week>=observed.merged_per_week*(1-p.rate_tolerance)&&r.customer_linked_per_week>=observed.customer_linked_per_week*(1-p.rate_tolerance)):null;
 return {fidelity,observed,sweep,recommended_B:recommendation?.B??null,derived_buffer:observed.arrival_per_week*p.target_wait_hours/168,window:{start:p.window_start,end:p.window_end},assumptions:'FIFO, fixed lanes and observed service/merge lag; excludes unapproved items; half-open observation window.'};
}
root.RopeReplay={analyze,validate};
})(globalThis);
