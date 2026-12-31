/* Shared, dependency-free analysis; also embedded in index.html for file:// use. */
(function (root) {
'use strict';
const stop = new Set('a an and are as at be been but by for from had has have in into is it its of on or our should that the their this to was we were with you your please can could would will must'.split(' '));
function fingerprint(body) {
  const words = body.toLowerCase().replace(/`[^`]*`/g, ' code ').replace(/(?:[\w.-]+\/)+[\w.\/-]+/g, ' path ').replace(/\d+/g, ' number ').match(/[a-z]+/g) || [];
  const counts = new Map(); for (const word of words) if (!stop.has(word)) counts.set(word, (counts.get(word) || 0) + 1);
  return [...counts].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'en')).slice(0,6).map(x => x[0]).sort().join('-');
}
function fail(where, field) { throw new Error(`${where}: missing or invalid ${field}`); }
function date(value, where, field) { if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) fail(where,field); return Date.parse(value); }
function requiredString(value, where, field) { if (typeof value !== 'string' || !value.trim()) fail(where,field); }
function analyze(comments, commits, options = {}) {
  if (!Array.isArray(comments)) fail('comments','array'); if (!Array.isArray(commits)) fail('commits','array');
  const now = options.now || new Date().toISOString(); const nowMs = date(now,'options','now'); const marker = options.marker || 'correction-class'; requiredString(marker,'options','marker');
  const groups = new Map();
  comments.forEach((c,i) => { const w=`comments[${i}]`; if (!c || typeof c !== 'object') fail(w,'object'); if (!(typeof c.pr === 'string' && c.pr.trim()) && !(Number.isSafeInteger(c.pr) && c.pr > 0)) fail(w,'pr'); const time=date(c.merged_at,w,'merged_at'); requiredString(c.body,w,'body'); requiredString(c.path,w,'path'); const fp=fingerprint(c.body); if (!fp) fail(w,'body fingerprint'); if (time > nowMs) return; if (!groups.has(fp)) groups.set(fp,[]); groups.get(fp).push({pr:String(c.pr), time}); });
  const normalized = commits.map((c,i) => { const w=`commits[${i}]`; if (!c || typeof c !== 'object') fail(w,'object'); requiredString(c.sha,w,'sha'); requiredString(c.subject,w,'subject'); const time=date(c.committed_at,w,'committed_at'); if (!Array.isArray(c.files)) fail(w,'files'); c.files.forEach((f,j) => {const fw=`${w}.files[${j}]`; if (!f || typeof f !== 'object') fail(fw,'object'); requiredString(f.path,fw,'path'); requiredString(f.status,fw,'status'); for(const k of ['added','removed']) if (!Number.isFinite(f[k]) || f[k]<0) fail(fw,k);}); if (!Array.isArray(c.check_marker_lines) || c.check_marker_lines.some(x => typeof x !== 'string')) fail(w,'check_marker_lines'); return {...c,time}; }).filter(c=>c.time<=nowMs).sort((a,b)=>a.time-b.time || a.sha.localeCompare(b.sha,'en'));
  const classes=[];
  for (const [fp, events] of [...groups].sort((a,b)=>a[0].localeCompare(b[0],'en'))) {
    events.sort((a,b)=>a.time-b.time || a.pr.localeCompare(b.pr,'en')); const prs=new Set(events.map(e=>e.pr)); if(prs.size<2) continue;
    const first=events[0].time; let seen=new Set(), arrival=first; for(const e of events) {seen.add(e.pr); if(seen.size===2){arrival=e.time;break;}}
    let codified=null, weakened=false;
    for(const c of normalized) { if(c.time<arrival) continue; const escapedMarker=marker.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); const re=new RegExp('(?:^|[^a-z0-9_-])'+escapedMarker+'\\s*:\\s*'+fp.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z0-9-])','i'); if(!c.check_marker_lines.some(line=>re.test(line))) continue;
      const checkPath = p => /(^|[\/_.-])(tests?|specs?|checks?)([\/_.-]|$)/i.test(p);
      const checkAdded=c.files.some(f=>checkPath(f.path) && f.added>0 && !/^(d|deleted|delete)$/i.test(f.status));
      const damaged=c.files.some(f=>checkPath(f.path) && (/^(d|deleted|delete)$/i.test(f.status) || (f.removed>0 && f.added===0))) || c.check_marker_lines.some(line=>/\b(?:skip|skipped|disabled|xfail)\b|\.skip\s*\(/i.test(line));
      if(damaged){weakened=true; continue;} if(checkAdded && codified===null) codified=c.time;
    }
    const after = codified===null ? [] : events.filter(e=>e.time>codified); const recurrences=new Set(after.map(e=>e.pr)).size;
    const status=weakened?'weakened-check':codified===null?'uncodified':recurrences?'escaped':'codified';
    const days=(end,start)=>Number(((end-start)/86400000).toFixed(3));
    const weeks={}; for(const e of after) {const d=new Date(e.time); const day=(d.getUTCDay()+6)%7; d.setUTCDate(d.getUTCDate()-day); const key=d.toISOString().slice(0,10); if(!weeks[key]) weeks[key]=new Set(); weeks[key].add(e.pr);}
    classes.push({fingerprint:fp,first_seen:new Date(first).toISOString(),arrival_at:new Date(arrival).toISOString(),codified_at:codified===null?null:new Date(codified).toISOString(),lag_days:days(codified===null?nowMs:codified,first),queue_wait_days:days(codified===null?nowMs:codified,arrival),recurrences_after_codification:recurrences,recurrences_per_week:Object.fromEntries(Object.entries(weeks).sort().map(([k,v])=>[k,v.size])),status,prs:[...prs].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))});
  }
  const counts={uncodified:0,codified:0,escaped:0,'weakened-check':0}; for(const c of classes) counts[c.status]++;
  const node=(id,header,text,x,y,kind='default',fill='#ffffff')=>({id,type:'card',x,y,text,header,width:null,fill,headerFill:'#64748b',border:null,source:null,references:[],falseIf:'',touched:false,kind,kindChoice:null,styleMode:'auto',gateKind:null,predicted:false,acceptedFrom:null});
  const share=classes.length?counts.escaped/classes.length:0; const shade=Math.round(255-135*share).toString(16).padStart(2,'0');
  const nodes=[node(1,'C20','Agent debt amplification',0,0,'default',`#ff${shade}${shade}`),node(2,'E10','Repeated corrections remain uncodified',320,0),node(3,'E11','Escaped corrections consume capacity',640,0),node(4,'C21','Codify corrections into checks',0,240),node(5,'U13','Review rework',640,240),node(6,'E15','Incomplete review preparation',320,240)];
  nodes[0].styleMode='manual';
  const kinds={uncodified:'constraint',codified:'condition',escaped:'ude','weakened-check':'effect'};
  classes.forEach((c,i)=>nodes.push({...node(7+i,c.fingerprint,`${c.status}; ${c.recurrences_after_codification} post-check recurrences`,i*240,480,kinds[c.status]),status:c.status}));
  const link=(id,source,target,crtKey,text)=>({id,source,target,color:'#555',crtKey,claim:{ifText:text,because:''},loop:false,references:[],acceptedFrom:null});
  const pending=classes.filter(c=>c.status==='uncodified'||c.status==='weakened-check').map(c=>c.fingerprint).join(', ') || 'none'; const escapes=classes.map(c=>`${c.fingerprint}: ${c.recurrences_after_codification}`).join(', ') || 'none';
  const links=[link(1,1,2,'E10',`Uncodified classes: ${pending}`),link(2,2,3,'E11',`Post-check recurrences: ${escapes}`),link(3,6,5,'U13','Incomplete preparation creates review rework'),link(4,4,2,'C21','Checks can drain the correction queue')];
  classes.forEach((c,i)=>links.push(link(5+i,2,7+i,'E10',`${c.fingerprint}: ${c.status}`)));
  return {summary:{as_of:new Date(nowMs).toISOString(),counts,classes},diagram:{version:6,schemaVersion:6,nodes,links,reservations:[],threads:[],proposals:[],checks:[],nextNodeId:7+classes.length,nextLinkId:5+classes.length,nextReservationId:1,nextCheckId:1,nextThreadId:1,nextReferenceId:1,nextProposalId:1,deleted:[]}};
}
root.CheckCodificationLag={fingerprint,analyze};
})(typeof globalThis !== 'undefined' ? globalThis : window);
