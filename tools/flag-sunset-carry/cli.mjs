#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildFixture } from './fixtures/build.mjs';

const home = dirname(fileURLToPath(import.meta.url));
const day = 86400000;
const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const days = (a,b) => Math.max(0, Math.floor((Date.parse(a)-Date.parse(b))/day));
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], { encoding:'utf8', maxBuffer: 64*1024*1024, stdio:['ignore','pipe','pipe'] }); }
function globRegex(glob) { let s='^'; for(let i=0;i<glob.length;i++){ const c=glob[i]; if(c==='*'){ if(glob[i+1]==='*'){i++; if(glob[i+1]==='/'){i++; s+='(?:.*/)?';} else s+='.*';} else s+='[^/]*'; } else if(c==='?') s+='[^/]'; else s+=c.replace(/[\\^$+.()|{}\[\]]/g,'\\$&'); } return new RegExp(s+'$'); }
export function report(repo, config, asOf) {
  if (!validDate(asOf || '')) throw Error('Invalid or missing --as-of date (YYYY-MM-DD)');
  if (!config || !Array.isArray(config.detect) || !config.detect.length || config.detect.some(d=>!d || typeof d.name!=='string' || typeof d.regex!=='string') || typeof config.sunset_regex!=='string' || !Array.isArray(config.scan_globs) || !config.scan_globs.length || config.scan_globs.some(g=>typeof g!=='string') || !Number.isInteger(config.area_depth) || config.area_depth<1) throw Error('Invalid config: detect, sunset_regex, scan_globs and positive area_depth are required');
  let detectors, sunset, rework, globs;
  try { detectors=config.detect.map(d=>new RegExp(d.regex,'g')); sunset=new RegExp(config.sunset_regex); rework=new RegExp(config.rework_regex ?? config.rework_subject_regex ?? '^(fix|revert|hotfix)\\b|\\brollback\\b','i'); globs=config.scan_globs.map(globRegex); } catch { throw Error('Invalid config regex'); }
  try { git(repo,['rev-parse','--verify','HEAD']); } catch { throw Error('Invalid git repository'); }
  const commits=git(repo,['log','--reverse','--format=%H%x09%cs%x09%s','HEAD']).trim().split('\n').filter(Boolean).map(line=>{const [hash,date,...subject]=line.split('\t'); return {hash,date,subject:subject.join('\t')};}).filter(c=>c.date<=asOf);
  const flags=new Map();
  function scan(hash) {
    const files=git(repo,['ls-tree','-r','--name-only','-z',hash]).split('\0').filter(p=>p && globs.some(g=>g.test(p)));
    const found=new Map();
    for (const path of files) {
      let content; try { content=git(repo,['show',`${hash}:${path}`]); } catch { continue; }
      for (const line of content.split('\n')) for (const regex of detectors) { regex.lastIndex=0; let match; while((match=regex.exec(line))!==null){ if(match[1]) { const name=match[1]; if(!found.has(name)) found.set(name,{paths:new Set(),sunsets:new Set()}); const item=found.get(name); item.paths.add(path); const date=line.match(sunset)?.[1]; if(date && validDate(date)) item.sunsets.add(date); } if(!match[0].length) regex.lastIndex++; } }
    }
    return found;
  }
  let previous=new Map();
  for (const c of commits) {
    const current=scan(c.hash);
    const changed=new Set(git(repo,['diff-tree','--root','--no-commit-id','--name-only','-r','-z',c.hash]).split('\0').filter(Boolean));
    for(const [name, item] of current) { if(!flags.has(name)) flags.set(name,{introduced_on:c.date, paths:new Set(), sunsets:new Set(), events:[]}); const f=flags.get(name); for(const p of item.paths) f.paths.add(p); for(const d of item.sunsets) f.sunsets.add(d); }
    for(const [name,f] of flags) { const paths=new Set([...(previous.get(name)?.paths || []),...(current.get(name)?.paths || [])]); if([...changed].some(p=>paths.has(p))) f.events.push({date:c.date,rework:rework.test(c.subject)}); }
    previous=current;
  }
  // Presence is deliberately evaluated at HEAD, while historical events are capped at as-of.
  const head=scan('HEAD');
  const result=[];
  for(const [name,f] of flags){ const present=head.has(name); const headDates=[...(head.get(name)?.sunsets || [])].sort(); const sunsetOn=headDates.at(-1) || [...f.sunsets].sort().at(-1) || null; const status=!present?'retired':!sunsetOn?'carried_undeclared':asOf>sunsetOn?'carried_past_sunset':'carried_within_sunset'; const age=status==='carried_undeclared'?days(asOf,f.introduced_on):sunsetOn?days(asOf,sunsetOn):0; const threshold=sunsetOn || f.introduced_on; const after=f.events.filter(e=>e.date>threshold); const reworkCount=after.filter(e=>e.rework).length; result.push({name,status,introduced_on:f.introduced_on,sunset_on:sunsetOn,days_past_sunset:age,areas:[...new Set([...f.paths].map(p=>p.split('/').slice(0,config.area_depth).join('/')))].sort(),value_commits_total:f.events.filter(e=>!e.rework).length,value_commits_after_sunset:after.filter(e=>!e.rework).length,rework_commits_after_sunset:reworkCount,carry_cost:status==='carried_past_sunset'||status==='carried_undeclared'?age*reworkCount:0}); }
  result.sort((a,b)=>b.carry_cost-a.carry_cost || (a.name<b.name?-1:a.name>b.name?1:0));
  const totals={flags:result.length,carry_cost:result.reduce((n,f)=>n+f.carry_cost,0),statuses:{}}; for(const f of result) totals.statuses[f.status]=(totals.statuses[f.status]||0)+1;
  return {as_of:asOf,flags:result,totals,notes:['Presence is evaluated at HEAD; commits are limited to the as-of date.', 'Commit subjects classify failure demand; path overlap is an approximation, not proof of causation or customer value.', 'Undeclared flags use introduction as the age and post-sunset counting baseline.']};
}
export function main(args) {
  if(args.includes('--help')) { console.log('Usage: node cli.mjs --repo PATH --config FILE --as-of YYYY-MM-DD [--format json|text|html] [--out FILE]\n       node cli.mjs --demo [--json]'); return; }
  let opts={}; for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--demo'||a==='--json') opts[a]=true; else if(['--repo','--config','--as-of','--format','--out'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i]; else throw Error(`Unknown or incomplete option: ${a}`); }
  if(opts['--demo']) { const fixture=buildFixture(); opts['--repo']=fixture.repo; opts['--config']=fixture.config; opts['--as-of']='2026-05-01'; }
  if(!opts['--repo']||!opts['--config']) throw Error('--repo and --config are required');
  let config; try {config=JSON.parse(readFileSync(opts['--config'],'utf8'));} catch {throw Error('Cannot read config JSON');}
  const data=report(opts['--repo'],config,opts['--as-of']); const format=opts['--json']?'json':opts['--format']||'json'; let output;
  if(format==='json') output=JSON.stringify(data,null,2)+'\n'; else if(format==='text') output=data.flags.map(f=>`${f.name}\t${f.status}\tcost ${f.carry_cost}`).join('\n')+'\n'; else if(format==='html') { const html=readFileSync(join(home,'index.html'),'utf8'); const json=JSON.stringify(data).replace(/</g,'\\u003c'); output=html.replace('<!-- EMBEDDED_REPORT -->',`<script type="application/json" id="embedded-report">${json}</script>`); } else throw Error('Invalid format');
  if(opts['--out']) writeFileSync(opts['--out'],output); else process.stdout.write(output);
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) { try { main(process.argv.slice(2)); } catch(e) { console.error(`Error: ${e.message}`); process.exitCode=2; } }
