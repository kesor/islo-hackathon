#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const help = `Usage: node cli.mjs --repo PATH --since REF --until REF [--cohort size|tier] [--json]\n       node cli.mjs --demo [--json]\n\nAnalyze first-parent commits in (since, until]. Release tags start with v or release/.`;
function git(repo, ...args) { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer: 64 * 1024 * 1024, stdio:['ignore','pipe','pipe']}); }
function stats(repo, commit) {
  const text = git(repo, 'show', '--format=', '--numstat', '--first-parent', '--no-renames', commit);
  let lines = 0, binary = 0;
  for (const row of text.trim().split('\n')) { const m = /^(\d+|-)\t(\d+|-)\t/.exec(row); if (m) { if (m[1] === '-' || m[2] === '-') binary++; else lines += +m[1] + +m[2]; } }
  return {lines, binary};
}
function origins(repo, commit, parent) {
  const result = new Map();
  // Parse old-side hunk ranges and blame each removed line in the parent tree.
  const patch = git(repo, 'diff', '--no-ext-diff', '--no-renames', '--unified=0', parent, commit, '--');
  let path = null, oldLine = 0;
  for (const line of patch.split('\n')) {
    if (line.startsWith('--- ')) { path = line.slice(4); if (path.startsWith('a/')) path = path.slice(2); else path = null; }
    else if (line.startsWith('@@ ')) { const m = /^@@ -(\d+)(?:,\d+)? \+\d+/.exec(line); if (m) oldLine = +m[1]; }
    else if (line.startsWith('-') && !line.startsWith('---') && path) {
      try { const blame = git(repo, '-c', 'core.quotePath=false', 'blame', '--line-porcelain', '-L', `${oldLine},${oldLine}`, parent, '--', path); const id = /^\^?([0-9a-f]{40,64}) /m.exec(blame)?.[1]; if (id) result.set(id, (result.get(id) || 0) + 1); } catch { /* unresolved is reported below */ }
      oldLine++;
    } else if (line.startsWith(' ') && path) oldLine++;
  }
  return result;
}
function analyze(repo, since, until, cohort = 'size') {
  const start = git(repo, 'rev-parse', '--verify', `${since}^{commit}`).trim();
  const end = git(repo, 'rev-parse', '--verify', `${until}^{commit}`).trim();
  const chain = git(repo, 'rev-list', '--first-parent', end).trim().split('\n');
  if (!chain.includes(start)) throw new Error('--since must be on the first-parent history of --until');
  const ids = chain.slice(0, chain.indexOf(start)).reverse();
  const inWindow = new Set(ids), cache = new Map();
  function info(id) { if (!cache.has(id)) { const message = git(repo, 'show', '-s', '--format=%B', id); const s = stats(repo,id); const tier = /^\s*(?:risk-)?tier:\s*(.+?)\s*$/im.exec(message)?.[1]?.trim() || 'unknown tier'; cache.set(id, {...s, message, cohort: cohort === 'tier' ? tier : s.lines <= 50 ? 'small (0–50 lines)' : s.lines <= 240 ? 'medium (51–240 lines)' : 'large (241+ lines)'}); } return cache.get(id); }
  const tagRows = git(repo, 'tag', '--merged', end, '--list').trim().split('\n').filter(x => /^(v\d|release\/)/.test(x)).sort();
  const tags = new Map(); for (const tag of tagRows) { const id = git(repo, 'rev-parse', `${tag}^{commit}`).trim(); if (inWindow.has(id)) tags.set(id, [...(tags.get(id) || []), tag]); }
  const releases = [], commits = []; let pending = [];
  function finish(label) { if (!pending.length) return; const sums = {value_lines:0, failure_lines:0, value_slots:0, failure_slots:0, binary_files:0}; for (const c of pending) { sums[`${c.kind}_lines`] += c.lines; sums[`${c.kind}_slots`]++; sums.binary_files += c.binary_files; } const total = sums.value_lines + sums.failure_lines; releases.push({release:label,...sums,failure_line_share:total ? sums.failure_lines/total : null, failure_slot_share:sums.failure_slots/(sums.value_slots+sums.failure_slots)}); pending=[]; }
  for (const id of ids) {
    const data = info(id), parent = git(repo,'rev-parse',`${id}^1`).trim();
    const revert = /(?:^|\n)This reverts commit ([0-9a-f]{7,64})\./i.exec(data.message);
    const failure = !!revert || /^(?:revert|fix|bugfix|repair)(?:\([^\n)]*\))?[!:]?(?:\s|$)/i.test(data.message.trim()) || /^\s*(?:type|demand):\s*(?:fix|failure|bugfix|repair)\s*$/im.test(data.message);
    let found = new Map();
    if (failure && revert) { try { const target = git(repo,'rev-parse','--verify',`${revert[1]}^{commit}`).trim(); found.set(target, 1); } catch {} }
    else if (failure) found = origins(repo,id,parent);
    const attribution = [...found].sort(([a],[b])=>a.localeCompare(b)).map(([origin, removed_lines])=>({origin, removed_lines, cohort:inWindow.has(origin) ? info(origin).cohort : 'out-of-window origin'}));
    if (failure && !attribution.length) attribution.push({origin:null,removed_lines:0,cohort:'unknown origin'});
    const c = {commit:id,kind:failure?'failure':'value',lines:data.lines,binary_files:data.binary,cohort:data.cohort,attribution}; commits.push(c); pending.push(c);
    if (tags.has(id)) finish(tags.get(id).join(', '));
  }
  finish('Unreleased');
  // Split each failure commit's lines and slot across its origin cohorts, weighted by removed lines.
  const groups = new Map(); function group(name) { if (!groups.has(name)) groups.set(name,{cohort:name,value_lines:0,failure_lines:0,value_slots:0,failure_slots:0}); return groups.get(name); }
  for (const c of commits) { if (c.kind === 'value') { const g=group(c.cohort); g.value_lines+=c.lines; g.value_slots++; } else { const weight=c.attribution.reduce((a,x)=>a+x.removed_lines,0); for (const a of c.attribution) { const share=weight ? a.removed_lines/weight : 1/c.attribution.length; const g=group(a.cohort); g.failure_lines+=c.lines*share; g.failure_slots+=share; } } }
  const cohorts=[...groups.values()].map(g=>({...g,failure_line_share:(g.value_lines+g.failure_lines) ? g.failure_lines/(g.value_lines+g.failure_lines) : null})).sort((a,b)=>(b.failure_line_share??-1)-(a.failure_line_share??-1)||a.cohort.localeCompare(b.cohort));
  return {schema_version:1,range:{since:start,until:end},cohort_by:cohort,releases,cohorts,commits};
}
function main(args) {
  const opts={cohort:'size'}; for(let i=0;i<args.length;i++) { const a=args[i]; if (['--help','--demo','--json'].includes(a)) opts[a.slice(2)]=true; else if (['--repo','--since','--until','--cohort'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a.slice(2)]=args[++i]; else throw new Error(`Invalid argument: ${a}`); }
  if(opts.help) { console.log(help); return; } if(!['size','tier'].includes(opts.cohort)) throw new Error('cohort must be size or tier');
  let temp; try { if(opts.demo) { temp=mkdtempSync(join(tmpdir(),'fix-origin-')); execFileSync('bash',[join(here,'fixtures','create-repo.sh'),temp],{stdio:'ignore'}); opts.repo=temp; opts.since='baseline'; opts.until='HEAD'; } if(!opts.repo||!opts.since||!opts.until) throw new Error('Provide --repo, --since and --until'); const report=analyze(opts.repo,opts.since,opts.until,opts.cohort); if(opts.json) console.log(JSON.stringify(report,null,2)); else { console.log('Release\tValue lines\tFailure lines\tValue slots\tFailure slots'); for(const r of report.releases) console.log(`${r.release}\t${r.value_lines}\t${r.failure_lines}\t${r.value_slots}\t${r.failure_slots}`); console.log('\nOrigin cohort\tFailure line share'); for(const c of report.cohorts) console.log(`${c.cohort}\t${c.failure_line_share===null?'n/a':(100*c.failure_line_share).toFixed(1)+'%'}`); } } finally { if(temp) rmSync(temp,{recursive:true,force:true}); }
}
try { main(process.argv.slice(2)); } catch(e) { console.error(`fix-origin-attribution: ${e.message}`); process.exitCode=1; }
