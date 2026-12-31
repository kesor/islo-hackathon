export const defaultPolicy = {require_intent:true, require_blast_radius:true, require_verification:true, require_test_delta:true, test_patterns:['/test/','/tests/','_test.','.test.','_spec.','.spec.']};
const fail=(id,field)=>{throw new Error(`PR ${id}: invalid ${field}`)};
const date=(v,id,f)=>{if(typeof v!=='string'||!Number.isFinite(Date.parse(v))) fail(id,f); return Date.parse(v)};
const present=v=>v===true || (typeof v==='string' && v.trim().length>0);
export function replay(input, supplied={}) {
 if(!input || typeof input!=='object'||!input.window||!Array.isArray(input.prs)) throw Error('input: invalid window or prs');
 const from=date(input.window.from,'input','window.from'), to=date(input.window.to,'input','window.to'); if(from>to) throw Error('input: invalid window');
 if(!supplied || typeof supplied!=='object'||Array.isArray(supplied)) throw Error('policy: invalid object');
 for(const [k,v] of Object.entries(supplied)) {if(!(k in defaultPolicy)) throw Error(`policy: invalid ${k}`); if(k==='test_patterns' ? !Array.isArray(v)||v.some(x=>typeof x!=='string'||!x) : typeof v!=='boolean') throw Error(`policy: invalid ${k}`)}
 const policy={...defaultPolicy,...supplied}, rows=[], durations=[], ids=new Set();
 for(const p of input.prs) {
  const id=p?.id; if(!['string','number'].includes(typeof id)||String(id)===''||ids.has(String(id))) fail(id??'?','id'); ids.add(String(id));
  const opened=date(p.opened_at,id,'opened_at'), merged=date(p.merged_at,id,'merged_at'); if(merged<opened) fail(id,'merged_at');
  if(merged<from||merged>to) continue;
  if(p.first_review_requested_at!==null) date(p.first_review_requested_at,id,'first_review_requested_at');
  if(!p.body_sections||typeof p.body_sections!=='object'||Array.isArray(p.body_sections)) fail(id,'body_sections');
  for(const k of ['intent','blast_radius']) if(p.body_sections[k]!==undefined && typeof p.body_sections[k]!=='boolean' && typeof p.body_sections[k]!=='string') fail(id,`body_sections.${k}`);
  if(!Array.isArray(p.declared_verification_checks)||p.declared_verification_checks.some(x=>typeof x!=='string')) fail(id,'declared_verification_checks');
  if(typeof p.head_sha!=='string'||!p.head_sha) fail(id,'head_sha');
  if(!Array.isArray(p.files)) fail(id,'files');
  for(const f of p.files) if(!f||typeof f.path!=='string'||!f.path||!Number.isInteger(f.additions)||f.additions<0||!Number.isInteger(f.deletions)||f.deletions<0) fail(id,'files');
  if(!Array.isArray(p.check_runs)) fail(id,'check_runs');
  for(const c of p.check_runs) {if(!c||typeof c.name!=='string'||typeof c.head_sha!=='string'||typeof c.conclusion!=='string') fail(id,'check_runs'); date(c.completed_at,id,'check_runs.completed_at')}
  if(!Array.isArray(p.reviews)) fail(id,'reviews');
  for(const r of p.reviews) {if(!r||!['APPROVED','CHANGES_REQUESTED','COMMENTED','DISMISSED'].includes(r.state)||typeof r.commit_id!=='string'||typeof r.is_bot!=='boolean') fail(id,'reviews'); date(r.submitted_at,id,'reviews.submitted_at')}
  if(p.tracker_link!==null && typeof p.tracker_link!=='string') fail(id,'tracker_link');
  const test=f=>policy.test_patterns.some(pattern=>('/'+f.path.toLowerCase().replace(/^\/+/, '')).includes(pattern.toLowerCase()));
  const changed=f=>f.additions+f.deletions>0;
  const flags={intent:present(p.body_sections.intent),blast_radius:present(p.body_sections.blast_radius),verification:p.declared_verification_checks.some(name=>p.check_runs.some(c=>c.name===name&&c.head_sha===p.head_sha&&c.conclusion.toLowerCase()==='success'&&Date.parse(c.completed_at)<=Date.parse(p.first_review_requested_at))),test_delta:!p.files.some(f=>changed(f)&&!test(f))||p.files.some(f=>changed(f)&&test(f))};
  const pass=(!policy.require_intent||flags.intent)&&(!policy.require_blast_radius||flags.blast_radius)&&(!policy.require_verification||flags.verification)&&(!policy.require_test_delta||flags.test_delta);
  const human=p.reviews.filter(r=>!r.is_bot && ['APPROVED','CHANGES_REQUESTED'].includes(r.state)).sort((a,b)=>Date.parse(a.submitted_at)-Date.parse(b.submitted_at)||a.state.localeCompare(b.state));
  const requested=p.first_review_requested_at===null?null:Date.parse(p.first_review_requested_at);
  if(requested!==null && (requested<opened||requested>merged)) fail(id,'first_review_requested_at');
  if(human.some(r=>requested!==null&&(Date.parse(r.submitted_at)<requested||Date.parse(r.submitted_at)>merged))) fail(id,'reviews.submitted_at');
  let previous=requested; if(requested!==null) for(const r of human) {const at=Date.parse(r.submitted_at); durations.push((at-previous)/60000); previous=at}
  const exclusion=requested===null?'no_review_request':human.length===0?(p.reviews.length&&p.reviews.every(r=>r.is_bot)?'bot_only':'missing_fields'):null;
  const outcome=exclusion?'not_reviewed':human[0].state==='APPROVED'?'first_round_approved':'bounced';
  rows.push({id,gate:pass?'pass':'block',outcome,sections:{intent:flags.intent,blast_radius:flags.blast_radius},rounds:exclusion?0:human.length,bounced_rounds:exclusion?0:human.filter(r=>r.state==='CHANGES_REQUESTED').length,linked:p.tracker_link!==null,exclusion});
 }
 rows.sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0); durations.sort((a,b)=>a-b);
 const median=durations.length?(durations[Math.floor((durations.length-1)/2)]+durations[Math.floor(durations.length/2)])/2:null;
 const matrix={TP:0,FP:0,FN:0,TN:0}, exclusions={no_review_request:0,bot_only:0,missing_fields:0}, yields={overall:{approved:0,reviewed:0},kitted:{approved:0,reviewed:0},unkitted:{approved:0,reviewed:0}}; let protectedRounds=0, linked=0;
 for(const r of rows) {if(r.exclusion){exclusions[r.exclusion]++;continue} const approved=r.outcome==='first_round_approved'; const key=r.gate==='block'?(approved?'FP':'TP'):(approved?'TN':'FN'); matrix[key]++; for(const g of [yields.overall,yields[r.gate==='pass'?'kitted':'unkitted']]) {g.reviewed++;if(approved)g.approved++} if(key==='TP'){protectedRounds+=r.bounced_rounds;if(r.linked)linked++}}
 for(const y of Object.values(yields)) y.yield=y.reviewed?y.approved/y.reviewed:null;
 const interval=(success,n)=>{if(!n)return {value:null,lower:null,upper:null,n,status:'insufficient_evidence'};const z=1.959963984540054,p=success/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return {value:p,lower:Math.max(0,c-h),upper:Math.min(1,c+h),n,status:n<10?'insufficient_evidence':'ok'}};
 return {window:{from:input.window.from,to:input.window.to},policy,yields,matrix,precision:interval(matrix.TP,matrix.TP+matrix.FP),recall:interval(matrix.TP,matrix.TP+matrix.FN),protected:{prs:matrix.TP,rounds:protectedRounds,median_round_minutes:median,minutes:median===null?null:protectedRounds*median,customer_linked:linked,customer_linked_share:matrix.TP?linked/matrix.TP:null},exclusions,prs:rows.map(({linked,...r})=>r)};
}
