#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer: 64 * 1024 * 1024});
export function glob(pattern) {
  let out = '^';
  for (let i=0; i<pattern.length; i++) {
    const c=pattern[i];
    if (c==='\\') { if (++i===pattern.length) throw Error('Trailing glob escape'); out += pattern[i].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
    else if (c==='*' && pattern[i+1]==='*') { i++; if (pattern[i+1]==='/') { i++; out+='(?:.*/)?'; } else out+='.*'; }
    else if (c==='*') out+='[^/]*';
    else if (c==='?') out+='[^/]';
    else out+=c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }
  return new RegExp(out+'$');
}
export function validateRules(input) {
  const rules=Array.isArray(input) ? input : input.rules;
  if (!Array.isArray(rules) || !rules.length) throw Error('Rules must be a nonempty array');
  const ids=new Set();
  return rules.map(r=>{
    if (!r || typeof r.id!=='string' || !r.id.trim() || ids.has(r.id)) throw Error('Rule IDs must be nonempty and unique');
    ids.add(r.id);
    const sources=typeof r.sources==='string' ? [r.sources] : r.sources;
    const artifacts=typeof r.artifact==='string' ? [r.artifact] : r.artifacts;
    if (!Array.isArray(sources) || !sources.length || sources.some(x=>typeof x!=='string'||!x.trim())) throw Error('Rule sources must be nonempty');
    if (!Array.isArray(artifacts) || !artifacts.length || artifacts.some(x=>typeof x!=='string'||!x.trim())) throw Error('Rule artifacts must be nonempty');
    return {id:r.id, sources, artifacts, sourceRegex:sources.map(glob), artifactRegex:artifacts.map(glob)};
  });
}
export function check(files, rules) {
  if (!Array.isArray(files) || files.some(x=>typeof x!=='string')) throw Error('Files must be an array of paths');
  return rules.flatMap(r=>{
    const source=files.filter(f=>r.sourceRegex.some(g=>g.test(f)));
    const artifact=files.filter(f=>r.artifactRegex.some(g=>g.test(f)));
    return source.length && !artifact.length ? [{rule:r.id, type:'stale', files:source}] : artifact.length && !source.length ? [{rule:r.id, type:'orphan', files:artifact}] : [];
  });
}
export function wilson(k,n) {
  if (!n) return null;
  const z=1.959963984540054, p=k/n, d=1+z*z/n, center=(p+z*z/(2*n))/d, margin=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return {low:Math.max(0,center-margin), high:Math.min(1,center+margin)};
}
export function replay(units,rules,{horizonDays=30,minN=10,repairPattern='\\b(fix|repair|revert|regression|bug)\\b'}={}) {
  if (!Array.isArray(units)) throw Error('History must be an array');
  if (!Number.isFinite(horizonDays)||horizonDays<0 || !Number.isInteger(minN)||minN<1) throw Error('Invalid horizon or minimum sample');
  const re=new RegExp(repairPattern,'i');
  const ordered=units.map((u,i)=>{
    if (!u || typeof u.subject!=='string' || !Array.isArray(u.files) || u.files.some(f=>typeof f!=='string') || !Number.isFinite(Date.parse(u.date))) throw Error(`Invalid history unit ${i+1}`);
    return {...u, time:Date.parse(u.date), order:i, repair:re.test(u.subject)};
  }).sort((a,b)=>a.time-b.time || a.order-b.order);
  const repairs=ordered.filter(u=>u.repair), values=ordered.filter(u=>!u.repair);
  const changes=values.map(u=>{
    const files=new Set(u.files);
    const matched=repairs.filter(r=>(r.time>u.time || (r.time===u.time && r.order>u.order)) && r.time-u.time<=horizonDays*86400000 && r.files.some(f=>files.has(f)));
    const violations=check(u.files,rules);
    return {id:u.id ?? String(u.order+1), subject:u.subject, date:u.date, files:u.files, violations, paired:violations.length===0, repaired:matched.length>0, repair_ids:matched.map(r=>r.id ?? String(r.order+1))};
  });
  const group = xs => {const repaired=xs.filter(c=>c.repaired).length; return {count:xs.length,repaired,interval:wilson(repaired,xs.length)};};
  const paired=group(changes.filter(c=>c.paired)), unpaired=group(changes.filter(c=>!c.paired));
  const repaired=changes.filter(c=>c.repaired).length;
  const per_rule=rules.map(r=>{const affected=changes.filter(c=>c.violations.some(v=>v.rule===r.id)); return {id:r.id,...group(affected),orphan:affected.filter(c=>c.violations.some(v=>v.rule===r.id&&v.type==='orphan')).length,stale:affected.filter(c=>c.violations.some(v=>v.rule===r.id&&v.type==='stale')).length};});
  const verdict=paired.count<minN || unpaired.count<minN ? 'insufficient-sample' : unpaired.interval.low>paired.interval.high ? 'unpaired-changes-return-as-repairs' : 'no-clear-separation';
  return {value_units:values.length,repair_units:repairs.length,repaired_value_units:repaired,yield:values.length?(values.length-repaired)/values.length:null,repair_share:ordered.length?repairs.length/ordered.length:null,horizon_days:horizonDays,min_n:minN,paired,unpaired,verdict,per_rule,changes};
}
function historyGit(repo,since) {
  const args=['log','--format=%H%x00%cI%x00%s','-z']; if (since) args.push('--since='+since);
  const fields=git(repo,args).split('\0'); const result=[];
  for(let i=0;i+2<fields.length;i+=3) {const id=fields[i].replace(/^\n+/,''); if (!id) continue; const files=git(repo,['diff-tree','--root','-m','--no-commit-id','--name-only','-r','-z',id]).split('\0').filter(Boolean); result.push({id,date:fields[i+1],subject:fields[i+2],files});}
  return result.reverse();
}
const usage=`Source–Artifact Pairing Gate\n  cli.mjs check --rules R (--files F | --git REPO --base REF [--head HEAD]) [--strict] [--json]\n  cli.mjs replay --rules R (--history J | --git REPO [--since D]) [--horizon-days 30] [--min-n 10] [--repair-pattern RE] [--out report.json] [--json]\n  cli.mjs --demo | --help\n--files is a JSON array or a newline-separated file of paths.\n`;
function main(args) {
  if (args.length===1 && args[0]==='--help') {console.log(usage); return 0;}
  if (args.length===1 && args[0]==='--demo') {console.log(JSON.stringify(replay(read(join(here,'fixtures/history.json')),validateRules(read(join(here,'fixtures/rules.json')))),null,2));return 0;}
  const cmd=args.shift(); if (!['check','replay'].includes(cmd)) throw Error('Expected check or replay');
  const allowed=cmd==='check'?['rules','files','git','base','head','strict','json']:['rules','history','git','since','horizon-days','min-n','repair-pattern','out','json'];
  const opts={}; while(args.length) {const arg=args.shift(); if(!arg.startsWith('--') || !allowed.includes(arg.slice(2)) || Object.hasOwn(opts,arg.slice(2))) throw Error(`Invalid option ${arg}`); const key=arg.slice(2); if(['strict','json'].includes(key)) opts[key]=true; else {if(!args.length || args[0].startsWith('--')) throw Error(`Missing value for ${arg}`); opts[key]=args.shift();}}
  if (!opts.rules) throw Error('--rules is required'); const rules=validateRules(read(opts.rules));
  if (cmd==='check') {
    if (Boolean(opts.files)===Boolean(opts.git) || (opts.git&&!opts.base) || (!opts.git&&(opts.base||opts.head))) throw Error('Specify --files or --git with --base');
    let files; if(opts.git) files=git(opts.git,['diff','--name-only','-z',opts.base,opts.head||'HEAD','--']).split('\0').filter(Boolean); else {const raw=readFileSync(opts.files,'utf8'); try {files=JSON.parse(raw);} catch {files=raw.split(/\r?\n/).filter(Boolean);}}
    const violations=check(files,rules); console.log(JSON.stringify({files,violations},null,2)); return opts.strict&&violations.length?1:0;
  }
  if (Boolean(opts.history)===Boolean(opts.git) || (opts.since&&!opts.git)) throw Error('Specify --history or --git');
  const report=replay(opts.git?historyGit(opts.git,opts.since):read(opts.history),rules,{horizonDays:opts['horizon-days']===undefined?30:Number(opts['horizon-days']),minN:opts['min-n']===undefined?10:Number(opts['min-n']),repairPattern:opts['repair-pattern']});
  const output=JSON.stringify(report,null,2)+'\n'; if(opts.out) writeFileSync(opts.out,output); process.stdout.write(output); return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {try {process.exitCode=main(process.argv.slice(2));} catch(e) {console.error(`Error: ${e.message}\n${usage}`); process.exitCode=2;}}
