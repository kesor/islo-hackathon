#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture } from './fixtures/create-repo.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const day = 86400000;
function date(s) { if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0,10) !== s) throw Error(`Invalid date: ${s}`); return s; }
function git(repo,...args) { return execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim(); }
function entries(text) {
  let release = null, failure = false; const out = [];
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^#{1,3}\s+(.+)/);
    if (h) { const v = h[1].trim(); const m = v.match(/^\[?([^\]\s]+)\]?(?:\s|$)/); if (/^(fix(?:es)?|bug\s*fixes|reverts?|features?|added|changed|delivered)\b/i.test(v)) failure = /^(fix|bug|revert)/i.test(v); else if (m) { release = m[1]; failure = false; } continue; }
    const m = line.match(/^\s*[-*]\s+(.+?)\s*\(#(\d+)\)/); if (m && release) out.push({release, number:Number(m[2]), text:m[1], failure:failure || /^(?:fix(?:es)?|bugfix|revert)(?:\b|:)/i.test(m[1])});
  } return out;
}
export function report({repo,tracker,asOf}) {
  const as_of = date(asOf || new Date().toISOString().slice(0,10));
  const issues = tracker ? JSON.parse(readFileSync(tracker,'utf8')) : [];
  if (!Array.isArray(issues)) throw Error('Tracker must be a JSON array');
  const tags = git(repo,'tag','--list').split('\n').filter(Boolean).map(name => ({name, at:git(repo,'log','-1','--format=%cs',name)})).filter(t => t.at <= as_of).sort((a,b)=>a.at.localeCompare(b.at)||a.name.localeCompare(b.name));
  if (!tags.length) throw Error('No release tags at or before as-of date');
  // Use the latest available changelog so later release sections can witness earlier items.
  const changelog = readFileSync(join(repo,'CHANGELOG.md'),'utf8');
  const lines = entries(changelog); const features = new Map();
  const bucketMap = new Map(tags.map(t=>[t.name,{release:t.name,released_at:t.at,value_items:0,witnessed:0,unwitnessed:0,median_days_to_witness:null,past_sunset_unwitnessed:0,no_deadline:0,_days:[]}]));
  for (const tag of tags) for (const item of lines.filter(x=>x.release===tag.name && !x.failure)) {
    const old = features.get(item.number);
    if (!old) features.set(item.number,{number:item.number,release:tag.name,released_at:tag.at,witness:null});
    else if (tag.at > old.released_at && !old.witness) old.witness = tag.at;
  }
  const failures = new Map(); let previous = null;
  for (const tag of tags) {
    const range = previous ? `${previous}..${tag.name}` : tag.name;
    const logs = git(repo,'log','--format=%s',range).split('\n');
    for (const subject of logs) if (/^(?:fix(?:es)?|bugfix|revert)(?:\b|\()/i.test(subject)) for (const match of subject.matchAll(/#(\d+)/g)) { const n=Number(match[1]); if(features.has(n)) failures.set(n,(failures.get(n)||0)+1); }
    previous=tag.name;
  }
  const inventory=[];
  for (const f of features.values()) {
    const b=bucketMap.get(f.release); b.value_items++;
    const issue=issues.find(x=>Number(x.number)===f.number); const labels=Array.isArray(issue?.labels)?issue.labels:[];
    const deadline=issue?.sunset_at || labels.find(x=>typeof x==='string' && /^sunset:\d{4}-\d\d-\d\d$/.test(x))?.slice(7);
    if (deadline) date(deadline.slice(0,10)); else b.no_deadline++;
    const closed=issue?.closed_at?.slice(0,10);
    if (issue?.state === 'closed' && labels.some(x=>x==='verified'||x==='outcome-confirmed') && closed && closed>f.released_at && closed<=as_of && (!f.witness || closed<f.witness)) f.witness=closed;
    if (f.witness) { b.witnessed++; b._days.push((Date.parse(f.witness)-Date.parse(f.released_at))/day); }
    else { b.unwitnessed++; const past=Boolean(deadline && deadline.slice(0,10)<as_of); if(past)b.past_sunset_unwitnessed++; inventory.push({number:f.number,release:f.release,age_days:(Date.parse(as_of)-Date.parse(f.released_at))/day,past_sunset:past}); }
  }
  const buckets=[...bucketMap.values()].map(b=>{const d=b._days.sort((a,c)=>a-c); if(d.length)b.median_days_to_witness=(d[Math.floor((d.length-1)/2)]+d[Math.floor(d.length/2)])/2; delete b._days; return b;});
  inventory.sort((a,b)=>b.age_days-a.age_days||a.number-b.number);
  return {as_of,buckets,failure_demand:[...failures].sort((a,b)=>a[0]-b[0]).map(([feature,fix_commits])=>({feature,fix_commits})),unvalidated_inventory:{items:inventory.length,oldest_age_days:inventory[0]?.age_days ?? null},inventory,notes:tracker?[]:['Changelog-only mode: tracker witnesses and deadlines are unavailable.']};
}
function markdown(r) { return `# Outcome Witness Ledger (${r.as_of})\n\n| Release | Date | Items | Witnessed | Unwitnessed | Median days | Past sunset | No deadline |\n|---|---|---:|---:|---:|---:|---:|---:|\n${r.buckets.map(b=>`| ${b.release} | ${b.released_at} | ${b.value_items} | ${b.witnessed} | ${b.unwitnessed} | ${b.median_days_to_witness ?? '—'} | ${b.past_sunset_unwitnessed} | ${b.no_deadline} |`).join('\n')}\n\nUnvalidated inventory: ${r.unvalidated_inventory.items}; oldest: ${r.unvalidated_inventory.oldest_age_days ?? '—'} days.\n\n## Failure demand\n\n${r.failure_demand.map(f=>`- #${f.feature}: ${f.fix_commits} fix/revert commits`).join('\n') || 'None.'}\n\n${r.notes.join('\n')}\n`; }
export function main(argv) {
  let temp; try {
    const opts={}; for(let i=0;i<argv.length;i++){const a=argv[i]; if(['--demo','--json','--help'].includes(a)) opts[a]=true; else if(['--repo','--tracker','--as-of','--format','--html'].includes(a) && argv[i+1] && !argv[i+1].startsWith('--')) opts[a]=argv[++i]; else throw Error(`Unknown or incomplete option: ${a}`);}
    if(opts['--help']) { console.log('Usage: owl --repo PATH [--tracker FILE] [--as-of YYYY-MM-DD] [--format json|md] [--html FILE]\n       owl --demo [--json]'); return 0; }
    if(opts['--demo']) { temp=mkdtempSync(join(tmpdir(),'owl-')); makeFixture(temp); opts['--repo']=temp; opts['--tracker']=join(here,'tests/fixtures/tracker-a.json'); opts['--as-of'] ||= '2024-05-01'; }
    if(!opts['--repo']) throw Error('--repo is required');
    const format=opts['--json']?'json':(opts['--format']||'json'); if(!['json','md'].includes(format)) throw Error('Format must be json or md');
    const r=report({repo:opts['--repo'],tracker:opts['--tracker'],asOf:opts['--as-of']});
    if(opts['--html']) { const template=readFileSync(join(here,'ui/index.html'),'utf8'); writeFileSync(opts['--html'],template.replace('/* EMBEDDED_REPORT */',`loadReport(${JSON.stringify(r).replace(/</g,'\\u003c')});`)); }
    process.stdout.write(format==='json'?JSON.stringify(r,null,2)+'\n':markdown(r)); return 0;
  } catch(e) { console.error(`owl: ${e.message}`); return 2; } finally { if(temp) rmSync(temp,{recursive:true,force:true}); }
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) process.exitCode=main(process.argv.slice(2));
