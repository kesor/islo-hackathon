#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const defaults = [
  {id:'eslint',language_glob:'*',regex:'eslint-disable(?:-next-line|-line)?\\b',kind:'inline'},
  {id:'typescript',language_glob:'*',regex:'@ts-(?:ignore|nocheck|expect-error)\\b',kind:'inline'},
  {id:'noqa',language_glob:'*',regex:'#\\s*noqa\\b',kind:'inline'},
  {id:'path-exclude',language_glob:'*',regex:'(?:^|[\\s"\'])ignorePatterns\\s*:|^\\s*(?:exclude|ignore):\\s*.+',kind:'path-exclude'},
  {id:'allow-failure',language_glob:'*',regex:'(?:continue-on-error|allow_failure)\\s*:\\s*true\\b',kind:'allow-failure'}
];
const usage = `Suppression Accretion Ledger\nUsage: node cli.mjs --repo PATH [--since DATE] [--until DATE] [--window month|release] [--owner-map FILE] [--patterns FILE] [--agent-marker REGEX] [--format json|md] [--log FILE]\n       node cli.mjs --demo [--json] | --help\n`;
function fail(msg, code=2) { const e = new Error(msg); e.exitCode=code; throw e; }
function parseArgs(args) {
  const opts={window:'month',format:'json'}; const value=new Set(['repo','since','until','window','owner-map','patterns','agent-marker','format','log']);
  for(let i=0;i<args.length;i++){const arg=args[i]; if(!arg.startsWith('--')) fail(`Unknown argument: ${arg}`); const k=arg.slice(2); if(['help','demo','json'].includes(k)){opts[k]=true; continue;} if(!value.has(k)||!args[i+1]||args[i+1].startsWith('--')) fail(`Invalid argument: ${arg}`); opts[k]=args[++i];}
  if(opts.json) opts.format='json'; if(!['month','release'].includes(opts.window)||!['json','md'].includes(opts.format)) fail('Invalid window or format');
  for(const k of ['since','until']) if(opts[k] && !/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(opts[k]) || opts[k] && Number.isNaN(Date.parse(opts[k]))) fail(`Invalid ${k} date`);
  if(opts.since&&opts.until&&Date.parse(opts.since)>Date.parse(opts.until)) fail('since must precede until');
  if(!opts.help&&!opts.demo&&!opts.repo&&!opts.log) fail('Provide --repo or --log'); return opts;
}
function glob(pattern) { let s=''; for(let i=0;i<pattern.length;i++){const c=pattern[i]; if(c==='*'){if(pattern[i+1]==='*'){i++; if(pattern[i+1]==='/'){i++;s+='(?:.*/)?';}else s+='.*';}else s+='[^/]*';}else if(c==='?')s+='[^/]';else s+=c.replace(/[.+^${}()|[\]\\]/g,'\\$&');} return new RegExp('^'+s+'$'); }
function patterns(file) { let data=file?JSON.parse(readFileSync(file,'utf8')):defaults; if(!Array.isArray(data)||!data.length) fail('Patterns must be a nonempty array'); return data.map((p,i)=>{try {if(!p.id||!p.language_glob||!p.regex||!p.kind) throw Error('missing required field'); return {...p, re:new RegExp(p.regex,'i'), gl:glob(p.language_glob)};} catch(e){fail(`Invalid pattern ${p.id||i}: ${e.message}`);}}); }
function owners(file){if(!file)return [];return readFileSync(file,'utf8').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')).map(l=>{const [p,...a]=l.split(/\s+/); if(!a.length)fail('Invalid owner map entry'); let pat=p.replace(/^\//,''); if(pat.endsWith('/'))pat+='**'; if(!pat.includes('/'))pat='**/'+pat; return {re:glob(pat),area:a.join(' ')};});}
function areaFor(file, map){let a='unowned';for(const o of map)if(o.re.test(file))a=o.area;return a;}
function git(repo,args){return execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:100*1024*1024});}
function parseLog(text, marker) {
 const parts=text.split(/^commit ([0-9a-f]{7,64})\s*$/m); const commits=[];
 for(let i=1;i<parts.length;i+=2){const body=parts[i+1], lines=body.split(/\r?\n/), dateLine=lines.find(l=>/^Date:\s/.test(l)); if(!dateLine)continue; const date=new Date(dateLine.replace(/^Date:\s*/,''));if(Number.isNaN(+date))continue;const header=body.split(/^diff --git /m)[0]; const agent=marker.test(header); const changes=[]; let file='';
 for(const line of lines){let m=line.match(/^diff --git a\/(.*?) b\/(.*)$/); if(m){file=m[2];continue;} if(line.startsWith('+++ b/')){file=line.slice(6);continue;} if((line[0]==='+'&&!line.startsWith('+++'))||(line[0]==='-'&&!line.startsWith('---')))changes.push({file,sign:line[0],text:line.slice(1)});}
 commits.push({hash:parts[i],date:date.toISOString(),agent,revert:/^\s*(?:Revert\s|This reverts commit)/im.test(header),fix:/^\s*(?:fix(?:es|ed)?\b|revert\b)/im.test(header),changes}); }
 return commits.reverse();
}
function matchLine(file,text,ps){return ps.filter(p=>(p.language_glob==='*'||p.gl.test(file))&&p.re.test(text));}
function reason(text){return /(?:--|\b(?:reason|because|due to|temporary|ticket|issue)\b|#\d+)/i.test(text);}
function scope(text,p){return p.kind!=='inline'||/(?:eslint-disable(?:-next-line|-line)?\s+[^\s-]|noqa\s*:\s*\w|@ts-expect-error)/i.test(text);}
const day=86400000;
function ledger(opts){const ps=patterns(opts.patterns), map=owners(opts['owner-map']); let marker;try{marker=new RegExp(opts['agent-marker']||'Co-Authored-By:.*(?:agent|bot|copilot|claude|codex)','i');}catch(e){fail(`Invalid agent marker: ${e.message}`);}
 const raw=opts.demo?readFileSync(path.join(root,'fixtures/git-log.txt'),'utf8'):opts.log?readFileSync(opts.log,'utf8'):git(opts.repo,['log','--format=medium','--date=iso-strict','-p','--unified=0','--no-renames','HEAD']);
 // Standard git logs are newest first. The live command emits newest first as well.
 const commits=parseLog(raw,marker); if(!commits.length)fail('Empty log',3);
 const until=opts.until ? new Date(/^\d{4}-\d\d-\d\d$/.test(opts.until)?opts.until+'T23:59:59.999Z':opts.until) : new Date(); const since=opts.since?new Date(opts.since):new Date(0);
 let tags=[]; if(opts.repo&&!opts.demo){const names=git(opts.repo,['tag','--merged','HEAD','--list']).trim().split('\n').filter(Boolean); for(const name of names){const hash=git(opts.repo,['rev-list','-n','1',name]).trim(); const date=git(opts.repo,['show','-s','--format=%cI',hash]).trim(); if(date && new Date(date)<=until)tags.push({name,hash,date:new Date(date).toISOString()});} tags.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));}
 // Each release reflects its exact tree; this avoids assuming tag ancestry from dates.
 const releases=[]; for(let i=0;i<tags.length;i++){const tag=tags[i];const files=git(opts.repo,['ls-tree','-r','--name-only',tag.hash]).split('\n').filter(Boolean);let count=0;for(const f of files){let content;try{content=git(opts.repo,['show',`${tag.hash}:${f}`]);}catch{continue;}if(content.includes('\0'))continue; for(const line of content.split('\n'))count+=matchLine(f,line,ps).length;}const end=new Date(i+1<tags.length?tags[i+1].date:until);const start=new Date(tag.date);const days=Math.max(0,(end-Math.max(+start,+since))/day); releases.push({tag:tag.name,commit:tag.hash,date:tag.date,active_stock:count,customer_exposed_suppression_days:count*days});}
 const active=new Map(), removed=new Set(), events=[], failures=[];let matched=0;
 for(const c of commits){if(new Date(c.date)>until)continue; const files=new Set(); for(const change of c.changes){files.add(change.file);for(const p of matchLine(change.file,change.text,ps)){matched++;const key=JSON.stringify([change.file,p.id,change.text.trim()]);let n=active.get(key)?.count||0; const ar=areaFor(change.file,map); if(change.sign==='-'){if(n>0){if(n===1)active.delete(key);else active.get(key).count--; removed.add(key); events.push({date:c.date,type:'remove',area:ar,kind:p.kind});}} else {active.set(key,{count:n+1,area:ar});const reintroduced=removed.has(key);events.push({date:c.date,type:'add',area:ar,kind:p.kind,agent:c.agent,missing_reason:!reason(change.text),missing_scope:!scope(change.text,p),reintroduced,file:change.file,commit:c.hash});}}}if(c.fix) for(const f of files)failures.push({date:c.date,file:f,commit:c.hash,kind:c.revert?'revert':'fix'}); }
 if(!matched)fail('No patterns matched',3);
 // Reconstruct boundary stock from events, including history before --since.
 const visible=events.filter(e=>new Date(e.date)>=since), windows=[];let boundaries=[];
 if(opts.window==='month'){const relevant=commits.filter(c=>new Date(c.date)<=until && (new Date(c.date)>=since||!opts.since));if(relevant.length){let d=new Date(relevant[0].date.slice(0,7)+'-01T00:00:00Z');const last=new Date(Math.min(+until,+new Date(relevant.at(-1).date)));while(d<=last){let next=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1));boundaries.push({id:d.toISOString().slice(0,7),start:new Date(Math.max(+d,+since)),end:new Date(Math.min(+next-1,+until))});d=next;}}}else{let start=since;for(const t of tags){const end=new Date(t.date);if(end>=since){boundaries.push({id:t.name,start,end});start=new Date(+end+1);}}if(!boundaries.length||start<=until)boundaries.push({id:'unreleased',start,end:until});}
 for(const b of boundaries){const before=events.filter(e=>new Date(e.date)<=b.end);const ev=before.filter(e=>new Date(e.date)>=b.start);const stock=before.reduce((a,e)=>a+(e.type==='add'?1:-1),0);const adds=ev.filter(e=>e.type==='add'),removes=ev.filter(e=>e.type==='remove');const areas={};for(const e of before){const a=areas[e.area]??={area:e.area,stock:0,adds:0,removes:0};a.stock+=e.type==='add'?1:-1;if(new Date(e.date)>=b.start){if(e.type==='add')a.adds++;else a.removes++;}}const exposure=releases.reduce((sum,r)=>{const idx=releases.indexOf(r), end=idx+1<releases.length?new Date(releases[idx+1].date):until;return sum+r.active_stock*Math.max(0,(Math.min(+end,+b.end+1)-Math.max(+new Date(r.date),+b.start))/day);},0);windows.push({window_id:b.id,window_end:b.end.toISOString(),active_stock:stock,adds:adds.length,removes:removes.length,agent_adds:adds.filter(e=>e.agent).length,adds_without_reason:adds.filter(e=>e.missing_reason).length,adds_without_scope:adds.filter(e=>e.missing_scope).length,customer_exposed_suppression_days:exposure,areas:Object.values(areas).sort((a,b)=>b.stock-a.stock||a.area.localeCompare(b.area))});}
 const adds=visible.filter(e=>e.type==='add'),removes=visible.filter(e=>e.type==='remove');const relevantFailures=failures.filter(f=>new Date(f.date)>=since&&events.some(e=>e.type==='add'&&e.file===f.file&&e.date<=f.date));
 const additions=adds.map(({file,commit,date,kind,agent})=>{let first_release=null;if(opts.repo&&!opts.demo){for(const tag of tags){try{execFileSync('git',['-C',opts.repo,'merge-base','--is-ancestor',commit,tag.hash],{stdio:'ignore'});first_release=tag.name;break;}catch{}}}return {file,commit,date,kind,agent,first_release};});
 return {additions,headline:{stock_trend:windows.map(w=>w.active_stock),agent_share_of_adds:adds.length?adds.filter(e=>e.agent).length/adds.length:0,reason_coverage_ratio:adds.length?adds.filter(e=>!e.missing_reason).length/adds.length:0,net_erosion_rate:windows.length?(adds.length-removes.length)/windows.length:0},windows,releases,reintroduced:adds.filter(e=>e.reintroduced).map(({file,commit,date})=>({file,commit,date})),failure_demand:relevantFailures};}
function markdown(data){return '# Suppression Accretion Ledger\n\n| Window | Stock | Adds | Removes | Agent adds | Missing reason | Exposed days |\n|---|---:|---:|---:|---:|---:|---:|\n'+data.windows.map(w=>`| ${w.window_id} | ${w.active_stock} | ${w.adds} | ${w.removes} | ${w.agent_adds} | ${w.adds_without_reason} | ${w.customer_exposed_suppression_days.toFixed(2)} |`).join('\n')+'\n';}
export function main(args=process.argv.slice(2)){try{const opts=parseArgs(args);if(opts.help){console.log(usage);return 0;}const result=ledger(opts);console.log(opts.format==='md'?markdown(result):JSON.stringify(result,null,2));return 0;}catch(e){console.error(e.message);return e.exitCode||2;}}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))process.exitCode=main();
