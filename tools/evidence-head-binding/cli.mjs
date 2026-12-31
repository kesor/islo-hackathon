#!/usr/bin/env node
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
class InputError extends Error {}
const fail = m => { throw new InputError(m); };
const time = (x, where) => { if (typeof x !== 'string' || !Number.isFinite(Date.parse(x))) fail(`${where}: invalid timestamp`); return Date.parse(x); };
const sha = (x, where) => { if (typeof x !== 'string' || !x.trim()) fail(`${where}: missing SHA`); return x; };
const arr = (x, where) => { if (!Array.isArray(x)) fail(`${where}: expected array`); return x; };
const empty = () => ({requests:0, bound:0, stale:0, unbound:0, approved:0, decided:0, unverified_lines:0, unknown_line_requests:0});
const add = (s, r) => { s.requests++; s[r.class]++; if(r.approved !== null){s.decided++; if(r.approved)s.approved++;} if(r.lines === null)s.unknown_line_requests++; else s.unverified_lines+=r.lines; };
const finish = s => ({...s, shares:Object.fromEntries(['bound','stale','unbound'].map(k=>[k,s.requests?s[k]/s.requests:0])), first_pass_approval:s.decided?s.approved/s.decided:null});
export function analyze(timeline, checks, owners, links=[], windowDays=null) {
  arr(timeline,'timeline'); arr(checks,'checks'); arr(links,'links');
  const mapping = owners.split(/\r?\n/).map(l=>l.replace(/\s+#.*$/, '').trim()).filter(l=>l&&!l.startsWith('#')).map((line,i)=>{const p=line.split(/\s+/); if(p.length!==2 || !p[0].startsWith('/') || p[1].startsWith('@')) fail(`CODEOWNERS line ${i+1}: expected /prefix area`); return p;});
  if(!mapping.length) fail('CODEOWNERS: no areas');
  const areas = new Set(mapping.map(x=>x[1]));
  checks.forEach((c,i)=>{if(!c || typeof c !== 'object')fail(`checks[${i}]: expected object`);sha(c.head_sha,`checks[${i}].head_sha`);time(c.completed_at,`checks[${i}].completed_at`);if(typeof c.name!=='string'||typeof c.conclusion!=='string')fail(`checks[${i}]: missing name or conclusion`);});
  const linked = new Set(links.map((l,i)=>{if(!l || l.pr === undefined || !['issue','changelog'].includes(l.type))fail(`links[${i}]: expected pr and issue/changelog type`);return String(l.pr);}));
  const prs = timeline.map((p,i)=>{
    if(!p || p.pr === undefined)fail(`timeline[${i}]: missing pr`);
    arr(p.events,`timeline[${i}].events`).forEach((e,j)=>{let w=`timeline[${i}].events[${j}]`;if(!e || typeof e !== 'object')fail(`${w}: expected object`);time(e.timestamp,w);if(!['push','review_request','review','label','link'].includes(e.type))fail(`${w}: invalid type`);if(e.type==='push')sha(e.sha,w);if(e.type==='review_request' && !areas.has(e.area))fail(`${w}: area must be in CODEOWNERS`);if(e.type==='review' && !['APPROVED','CHANGES_REQUESTED'].includes(e.state))fail(`${w}: invalid review state`);});
    arr(p.diffs ?? [],`timeline[${i}].diffs`).forEach((d,j)=>{if(!d || typeof d !== 'object')fail(`diffs[${j}]: expected object`);sha(d.from,`diffs[${j}].from`);sha(d.to,`diffs[${j}].to`);if(!Number.isInteger(d.lines)||d.lines<0)fail(`diffs[${j}]: invalid lines`);});
    return p;
  });
  let latest = Math.max(...prs.flatMap(p=>p.events.map(e=>Date.parse(e.timestamp))),0);
  const cutoff=windowDays===null?-Infinity:latest-windowDays*86400000;
  const grouped = new Map();
  for(const p of prs){
    const ev=p.events.map((e,i)=>({...e,_i:i,_t:Date.parse(e.timestamp)})).sort((a,b)=>a._t-b._t||a._i-b._i);
    const pushes=[];
    for(let i=0;i<ev.length;i++){
      const e=ev[i]; if(e.type==='push'){pushes.push(e);continue;} if(e.type!=='review_request'||e._t<cutoff)continue;
      if(!pushes.length)fail(`PR ${p.pr}: review request has no preceding head SHA`);
      const head=pushes.at(-1).sha;
      const eligible=checks.filter(c=>Date.parse(c.completed_at)<e._t && pushes.some(q=>q.sha===c.head_sha));
      eligible.sort((a,b)=>Date.parse(b.completed_at)-Date.parse(a.completed_at)||a.head_sha.localeCompare(b.head_sha)||a.name.localeCompare(b.name));
      const evidence=eligible.find(c=>c.head_sha===head) ?? eligible[0]; const cls=!evidence?'unbound':evidence.head_sha===head?'bound':'stale';
      const diff=cls==='stale'?(p.diffs??[]).find(d=>d.from===evidence.head_sha&&d.to===head):null;
      const lines=cls==='bound'?0:cls==='stale'?(diff?.lines ?? null):null;
      const next=ev.slice(i+1).find(x=>x.type==='review'||x.type==='review_request');
      const approved=next?.type==='review'?next.state==='APPROVED':null;
      const customer=linked.has(String(p.pr))||ev.some(x=>x._t<=e._t&&x.type==='link'&&['issue','changelog'].includes(x.kind));
      const failure=ev.some(x=>x._t<=e._t&&x.type==='label'&&/^(fix|bug|revert|rework|failure-demand)$/i.test(x.label||''));
      // Customer and failure flags overlap; the exclusive demand bucket gives failure priority.
      const bucket=failure?'failure_demand':customer?'customer_linked':'other';
      const r={class:cls,lines,approved};
      if(!grouped.has(e.area))grouped.set(e.area,{all:empty(),customer_linked:empty(),failure_demand:empty(),other:empty(),customer_all:empty(),classes:Object.fromEntries(['bound','stale','unbound'].map(k=>[k,empty()])),customer_classes:Object.fromEntries(['bound','stale','unbound'].map(k=>[k,empty()])),demand_classes:Object.fromEntries(['customer_linked','failure_demand','other'].map(d=>[d,Object.fromEntries(['bound','stale','unbound'].map(k=>[k,empty()]))]))});
      const g=grouped.get(e.area);add(g.all,r);add(g[bucket],r);add(g.demand_classes[bucket][cls],r);add(g.classes[cls],r);if(customer){add(g.customer_all,r);add(g.customer_classes[cls],r);}
    }
  }
  return {areas:[...grouped].sort(([a],[b])=>a.localeCompare(b)).map(([area,g])=>({area,all:finish(g.all),customer_linked:finish(g.customer_linked),failure_demand:finish(g.failure_demand),other:finish(g.other),customer_all:finish(g.customer_all),classes:Object.fromEntries(Object.entries(g.classes).map(([k,v])=>[k,finish(v)])),customer_classes:Object.fromEntries(Object.entries(g.customer_classes).map(([k,v])=>[k,finish(v)])),demand_classes:Object.fromEntries(Object.entries(g.demand_classes).map(([d,classes])=>[d,Object.fromEntries(Object.entries(classes).map(([k,v])=>[k,finish(v)]))]))}))};
}
export function main(args){
 const opts={}; for(let i=0;i<args.length;i++){let a=args[i];if(['--help','--demo','--json'].includes(a)){opts[a]=true;continue;}if(!['--timeline','--checks','--codeowners','--links','--window-days','--format','--out'].includes(a)||!args[i+1]||args[i+1].startsWith('--'))fail(`invalid argument: ${a}`);opts[a]=args[++i];}
 if(opts['--help'])return 'Usage: node cli.mjs --demo [--json] | --timeline FILE --checks FILE --codeowners FILE [--links FILE] [--window-days N] [--format json|text|html] [--out FILE]\n';
 if(opts['--demo']) for(const [k,v] of Object.entries({'--timeline':'timeline.json','--checks':'checks.json','--codeowners':'CODEOWNERS','--links':'links.json'}))opts[k]??=path.join(dir,'fixtures',v);
 for(const k of ['--timeline','--checks','--codeowners'])if(!opts[k])fail(`missing ${k}`);
 const read=(p)=>{try{return fs.readFileSync(p,'utf8');}catch(e){fail(`cannot read ${p}: ${e.message}`);}};
 const json=(p)=>{try{return JSON.parse(read(p));}catch(e){if(e instanceof InputError)throw e;fail(`invalid JSON in ${p}: ${e.message}`);}};
 let days=null;if(opts['--window-days']!==undefined){days=Number(opts['--window-days']);if(!Number.isFinite(days)||days<=0)fail('window-days must be positive');}
 const result=analyze(json(opts['--timeline']),json(opts['--checks']),read(opts['--codeowners']),opts['--links']?json(opts['--links']):[],days);
 const format=opts['--json']?'json':opts['--format']||'json';let output;
 if(format==='json') output=JSON.stringify(result,null,2)+'\n';
 else if(format==='text') output=result.areas.map(a=>{const row=(label,s)=>`  ${label}: ${s.requests} requests; bound ${s.bound}, stale ${s.stale}, unbound ${s.unbound}; unverified lines ${s.unverified_lines} (${s.unknown_line_requests} unknown); approval ${s.approved}/${s.decided}`;return [a.area,row('all',a.all),...['bound','stale','unbound'].map(k=>row(k,a.classes[k])),...['customer_linked','failure_demand','other'].flatMap(d=>[row(d,a[d]),...['bound','stale','unbound'].map(k=>row(`${d} ${k}`,a.demand_classes[d][k]))])].join('\n');}).join('\n')+'\n';
 else if(format==='html'){const data=JSON.stringify(result).replace(/</g,'\\u003c');output=read(path.join(dir,'index.html')).replace('/* EMBEDDED_REPORT */',`window.embeddedReport=${data};`);}
 else fail('format must be json, text or html');
 if(opts['--out']){fs.writeFileSync(opts['--out'],output);return '';}return output;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{process.stdout.write(main(process.argv.slice(2)));}catch(e){console.error(e.message);process.exitCode=e instanceof InputError?2:1;}}
