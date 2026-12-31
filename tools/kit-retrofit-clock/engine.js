(function (root) {
'use strict';
const defaults = ['Intent', 'Blast radius', 'Verification'];
function error(field) { throw new Error('Invalid or missing field: ' + field); }
function timestamp(v, field) { if (v === null) return null; if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(v) || !Number.isFinite(Date.parse(v))) error(field); return Date.parse(v); }
function validate(data) {
 if (!Array.isArray(data)) error('events');
 data.forEach((m,i) => { const p = `events[${i}]`; if (!m || typeof m !== 'object') error(p);
  if (!Number.isInteger(m.iid) || m.iid < 0) error(p+'.iid');
  for (const f of ['opened_at','first_review_request_at']) { if (!(f in m)) error(p+'.'+f); timestamp(m[f],p+'.'+f); }
  if (typeof m.title !== 'string') error(p+'.title');
  if (!Array.isArray(m.labels) || m.labels.some(x=>typeof x!=='string')) error(p+'.labels');
  for (const [f,fields] of Object.entries({body_revisions:['body'],commits:['sha'],review_rounds:['state']})) {
   if (!Array.isArray(m[f])) error(p+'.'+f);
   m[f].forEach((x,j)=>{ const q=`${p}.${f}[${j}]`; if (!x || typeof x !== 'object') error(q); if (!('at' in x)) error(q+'.at'); timestamp(x.at,q+'.at'); for (const k of fields) if(typeof x[k]!=='string') error(q+'.'+k); });
  }
 });
}
function complete(body, sections=defaults) {
 let fence=null, active=null; const content = new Map();
 for (const line of body.split(/\r?\n/)) {
  const f=line.match(/^\s*(`{3,}|~{3,})/); if(f){ if(!fence) fence=f[1]; else if(f[1][0]===fence[0] && f[1].length>=fence.length) fence=null; continue; } if(fence) continue;
  const heading=line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
  const plain=sections.find(s=>line.trim().replace(/:$/, '').toLowerCase()===s.toLowerCase());
  if(heading || plain) { const name=(heading ? heading[2].replace(/:$/, '') : plain).trim().toLowerCase(); active=sections.find(s=>s.toLowerCase()===name) || null; if(active && !content.has(active)) content.set(active, []); continue; }
  if(active) content.get(active).push(line);
 }
 return sections.every(s => (content.get(s)||[]).some(line => { const t=line.replace(/^\s*[-*+\d.)\[\] ]+/, '').trim(); return t && !/^(?:tbd|todo|n\/?a|none|\.{3}|-+)(?:[.!:]*)$/i.test(t); }));
}
function compile(config) { const result={}; for(const name of ['customer-linked value','failure-demand']) { const rule=config[name] || {}; if (!rule || typeof rule!=='object' || Array.isArray(rule)) error('config.'+name); result[name]={}; for(const field of ['labels','title']) { let v=rule[field] ?? []; if(typeof v==='string') v=[v]; if(!Array.isArray(v)||v.some(x=>typeof x!=='string')) error('config.'+name+'.'+field); try { result[name][field]=v.map(x=>new RegExp(x,'i')); } catch { error('config.'+name+'.'+field); } } } return result; }
function aggregate(rows) { const requested=rows.filter(x=>!['not-requested','unknown'].includes(x.status)); const lags=requested.filter(x=>x.status==='retrofitted').map(x=>x.lag_hours).sort((a,b)=>a-b); const rounds=requested.map(x=>x.rounds_before_kit).filter(x=>x!==null); const rank=p=>lags.length?lags[Math.ceil(p*lags.length)-1]:null; return {review_requested:requested.length,complete_on_arrival:requested.filter(x=>x.status==='complete-on-arrival').length,rolled_kit_yield:requested.length?requested.filter(x=>x.status==='complete-on-arrival').length/requested.length:null,retrofit_lag:{p50:rank(.5),p90:rank(.9),n:lags.length},mean_rounds_before_kit:rounds.length?rounds.reduce((a,b)=>a+b,0)/rounds.length:null,unknown:rows.filter(x=>x.status==='unknown').length}; }
function analyze(data, options={}) {
 validate(data); const sections=options.sections || defaults; if(!Array.isArray(sections)||!sections.length||sections.some(s=>typeof s!=='string'||!s.trim())) error('sections'); const rules=compile(options.config || {});
 if(options.windowDays!==undefined && (!Number.isFinite(options.windowDays)||options.windowDays<=0)) error('window-days');
 const requests=data.map(x=>x.first_review_request_at && Date.parse(x.first_review_request_at)).filter(x=>x!==null && x!==false); const max=requests.length?Math.max(...requests):null;
 const rows=data.filter(m=>!options.windowDays || !m.first_review_request_at || Date.parse(m.first_review_request_at)>=max-options.windowDays*86400000).map(m=>{
  const cls=['failure-demand','customer-linked value'].find(c=>rules[c].title.some(r=>r.test(m.title)) || m.labels.some(l=>rules[c].labels.some(r=>r.test(l)))) || 'unclassified';
  let status='unknown',lag=null,rounds=null; const req=m.first_review_request_at===null?null:Date.parse(m.first_review_request_at);
  if(req===null) status='not-requested';
  else if(m.opened_at!==null && m.body_revisions.every(x=>x.at!==null) && m.review_rounds.every(x=>x.at!==null) && m.commits.every(x=>x.at!==null)) {
   const rev=[...m.body_revisions].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)); const before=rev.filter(x=>Date.parse(x.at)<=req).at(-1); const after=rev.find(x=>Date.parse(x.at)>req && complete(x.body,sections));
   if(before && complete(before.body,sections)){status='complete-on-arrival'; lag=0; rounds=0;}
   else if(after){status='retrofitted'; lag=(Date.parse(after.at)-req)/3600000; rounds=m.review_rounds.filter(x=>Date.parse(x.at)>=req && Date.parse(x.at)<Date.parse(after.at)).length;}
   else {status='never-complete'; rounds=m.review_rounds.filter(x=>Date.parse(x.at)>=req).length;}
  }
  return {iid:m.iid,status,lag_hours:lag,rounds_before_kit:rounds,value_class:cls};
 }).sort((a,b)=>a.iid-b.iid);
 return {...aggregate(rows),by_value_class:Object.fromEntries(['customer-linked value','failure-demand','unclassified'].map(c=>[c,aggregate(rows.filter(r=>r.value_class===c))])),merge_requests:rows};
}
root.KitRetrofitClock={analyze,complete,defaults};
})(typeof globalThis==='object'?globalThis:this);
