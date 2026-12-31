export const RULE = 'Failure demand: a subject starting Revert, fix, hotfix, or regress (case-insensitive), or a Reverts: trailer, with removed lines traced to an origin merge within the window. Exception: a Reverts: trailer alone also counts; a bare Revert without tracked recent origins does not. Other commits are value demand.';
const round = n => Math.round(n * 10000) / 10000;
const median = a => { if (!a.length) return null; a.sort((x,y)=>x-y); const m=Math.floor(a.length/2); return round(a.length%2?a[m]:(a[m-1]+a[m])/2); };
const area = p => p.includes('/') ? p.split('/')[0] : p;
const date = s => Date.parse(s);
const trailersHaveReverts = t => typeof t === 'string' ? /^Reverts\s*:/im.test(t) : Array.isArray(t) ? t.some(trailersHaveReverts) : !!t && Object.keys(t).some(k=>/^reverts$/i.test(k));
export function report(input, options) {
 const {since,until,windowDays=14,customerPrefixes=[]}=options;
 const commits=(input.commits||[]).filter(c=>c.mergedAt?.slice(0,10)>=since && c.mergedAt?.slice(0,10)<=until).sort((a,b)=>a.mergedAt.localeCompare(b.mergedAt)||a.sha.localeCompare(b.sha));
 const all=new Map((input.commits||[]).map(c=>[c.sha,c])); const origins=new Map(), areas=new Map(), latencies=[]; let failures=0, visible=0;
 const isVisible=(path,at)=>customerPrefixes.some(p=>path.startsWith(p)) || (input.changelogs||[]).some(c=>area(c.path)===area(path)&&date(c.at)<date(at));
 for(const c of commits) {
  const trailer=trailersHaveReverts(c.trailers), candidate=/^(revert|fix|hotfix|regress)/i.test(c.subject||'')||trailer;
  const recent=(c.removedOrigins||[]).map(o=>({...o,days:(date(c.mergedAt)-date(o.originAt))/86400000})).filter(o=>o.originMergeSha && Number.isFinite(o.days)&&o.days>=0&&o.days<=windowDays);
  if(!candidate||(!recent.length&&!trailer)) continue;
  failures++; if(recent.some(o=>isVisible(o.path,c.mergedAt))) visible++;
  const commitAreas=new Map();
  for(const o of recent) {
   latencies.push(o.days); const a=area(o.path); if(!commitAreas.has(a)) commitAreas.set(a,[]); commitAreas.get(a).push(o.days);
   if(!origins.has(o.originMergeSha)) origins.set(o.originMergeSha,{originMergeSha:o.originMergeSha,paths:new Set(),customerFacing:false,repairCommits:new Set(),repairedLines:0,originLines:null,repairSha:new Set()});
   const x=origins.get(o.originMergeSha); x.paths.add(o.path); x.customerFacing ||= isVisible(o.path,c.mergedAt); x.repairCommits.add(c.sha); x.repairSha.add(c.sha); x.repairedLines += o.lines ?? 1;
  }
  for(const [a,ds] of commitAreas) {if(!areas.has(a)) areas.set(a,[]); areas.get(a).push(median(ds));}
 }
 const originMerges=[...origins.values()].map(x=>{const source=all.get(x.originMergeSha); let n=source?.originLines; if(n==null && source?.paths) n=source.paths.reduce((s,p)=>s+(typeof p==='object' ? Number(p.added||0):0),0); if(n==null) n=0; return {originMergeSha:x.originMergeSha,paths:[...x.paths].sort(),customerFacing:x.customerFacing,repairCommits:x.repairCommits.size,repairedLines:x.repairedLines,originLines:n,repairRatio:n?round(x.repairedLines/n):null,repairSha:[...x.repairSha].sort()};}).sort((a,b)=>b.repairedLines-a.repairedLines||a.originMergeSha.localeCompare(b.originMergeSha));
 return {window:{since,until,windowDays},rule:RULE,totals:{commits:commits.length,valueDemand:commits.length-failures,failureDemand:failures,failureShare:commits.length?round(failures/commits.length):0},defectLatencyDaysMedian:median(latencies),reworkHalfLifeByArea:[...areas].map(([area,ds])=>({area,medianDays:median(ds),repairs:ds.length})).sort((a,b)=>a.area.localeCompare(b.area)),originMerges,customerVisibleRepairs:visible,redaction:'No author, email or committer field emitted.'};
}
