#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const tiers = ['low','standard','high'];
const rules = ['TESTED_NOT_MERGED','POST_APPROVAL_DELTA','UNTESTED','TIER_RECOMPUTED_HIGHER','APPROVED_NOT_ANCESTOR'];
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const fail = s => { throw new Error(s); };
const strings = x => Array.isArray(x) && x.every(v => typeof v === 'string');
function tierFor(paths) {
  if (paths.some(p => /(^|\/)(security|auth|authentication|crypto|payments|billing|migrations|\.github\/workflows)(\/|$)/i.test(p))) return 'high';
  if (paths.some(p => !/^(docs?\/|test[s]?\/|.*\.(md|txt)$)/i.test(p))) return 'standard';
  return 'low';
}
function report(log, window = null) {
  if (!log || !Array.isArray(log.merges)) fail('Expected an object with a merges array');
  if (window !== null && !/^\d+[dhw]$/.test(window)) fail('Window must be a duration such as 30d');
  // A duration is a label, not an implicit wall-clock cutoff. Explicit export bounds are preserved.
  const out = {window: window ?? log.window ?? null, per_tier: Object.fromEntries(tiers.map(t=>[t,{merges:0,bound:0,broken:0}])), broken_by_type:Object.fromEntries(rules.map(r=>[r,0])), cleared_verified:0, unverified_shipped:0, items:[]};
  const seen = new Set();
  for (const m of log.merges) {
    if (!m || typeof m.merge_sha !== 'string' || !m.merge_sha || seen.has(m.merge_sha) || !tiers.includes(m.tier) || !strings(m.changed_paths) || !strings(m.parents) || (m.post_approval_commits !== undefined && !strings(m.post_approval_commits))) fail('Invalid merge record or duplicate merge SHA');
    seen.add(m.merge_sha);
    const computed = tierFor(m.changed_paths), effective = tiers[Math.max(tiers.indexOf(computed),tiers.indexOf(m.tier))];
    const types = [];
    const approved = typeof m.approved_sha === 'string' && m.approved_sha ? m.approved_sha : null;
    const tested = typeof m.tested_sha === 'string' && m.tested_sha ? m.tested_sha : null;
    const delta = [...new Set(m.delta_paths ?? [])].sort();
    if (!strings(delta)) fail('Invalid delta_paths');
    // Merge commits need explicit tree proof; parent identity alone cannot exclude conflict edits.
    const covered = m.merge_sha === tested || (m.parents.length >= 2 && m.parents[1] === tested && m.merge_tree_covered === true);
    if (!covered || !approved || approved !== tested) types.push('TESTED_NOT_MERGED');
    if ((m.post_approval_commits?.length ?? 0) || delta.length || m.merge_tree_covered === false) types.push('POST_APPROVAL_DELTA');
    if (m.ci_passed !== true || !tested) types.push('UNTESTED');
    if (tiers.indexOf(computed) > tiers.indexOf(m.tier)) types.push('TIER_RECOMPUTED_HIGHER');
    if (m.approved_is_ancestor === false) types.push('APPROVED_NOT_ANCESTOR');
    const binding = types.length ? 'BROKEN' : 'BOUND';
    const count = out.per_tier[effective]; count.merges++; count[binding === 'BOUND' ? 'bound' : 'broken']++;
    for (const t of types) out.broken_by_type[t]++;
    out[binding === 'BOUND' ? 'cleared_verified' : 'unverified_shipped']++;
    out.items.push({merge_sha:m.merge_sha,base_sha:typeof m.base_sha === 'string'?m.base_sha:null,approved_sha:approved,tested_sha:tested,recorded_tier:m.tier,recomputed_tier:computed,tier:effective,binding,types,delta_paths:delta});
  }
  out.items.sort((a,b)=>a.merge_sha < b.merge_sha ? -1 : a.merge_sha > b.merge_sha ? 1 : 0);
  return out;
}
function gitLog(sourceRepo, ciFile, approvalFile, range) {
  // merge-tree writes objects, so run it in a disposable shared clone.
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'binding-'));
  try {
  const repo = path.join(temp, 'repo');
  execFileSync('git',['clone','--quiet','--shared','--no-checkout','--',path.resolve(sourceRepo),repo],{stdio:'pipe'});
  const git = (...args) => execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  const ci = read(ciFile), approvals = read(approvalFile);
  const runs = Array.isArray(ci) ? ci : ci.runs; const apps = Array.isArray(approvals) ? approvals : approvals.approvals;
  if (!Array.isArray(runs) || !Array.isArray(apps)) fail('Expected CI runs and approvals arrays');
  const commits = git('rev-list','--first-parent','--reverse',range || 'HEAD').split('\n').filter(Boolean);
  const merges = [];
  for (const sha of commits) {
    const parents = git('show','-s','--format=%P',sha).split(' ').filter(Boolean);
    if (!parents.length) continue;
    const app = apps.find(a=>a.merge_sha === sha);
    const run = runs.find(a=>a.merge_sha === sha);
    const approved = app?.approved_sha ?? null, tested = run?.tested_sha ?? null;
    const changed = git('diff','--name-only','-z',parents[0],sha).split('\0').filter(Boolean);
    let ancestor = false;
    if (approved) ancestor = spawnSync('git',['-C',repo,'merge-base','--is-ancestor',approved,sha]).status === 0;
    let covered = false, delta = [];
    if (parents.length >= 2 && tested && parents[1] === tested) {
      const auto = spawnSync('git',['-C',repo,'merge-tree','--write-tree',parents[0],parents[1]],{encoding:'utf8'});
      const tree = auto.stdout?.split('\n')[0];
      if (auto.status === 0 && /^[a-f0-9]{40,64}$/.test(tree)) {
        covered = tree === git('rev-parse',`${sha}^{tree}`);
        if (!covered) delta = git('diff','--name-only','-z',tree,sha).split('\0').filter(Boolean);
      } else {
        // Conflict: no clean automatic tree exists; surface the changed paths as potentially uncovered.
        delta = changed;
      }
    }
    const post = approved && tested && approved !== tested && ancestor ? [tested] : [];
    merges.push({merge_sha:sha,base_sha:parents[0],parents,approved_sha:approved,tested_sha:tested,tier:app?.tier ?? 'low',changed_paths:changed,ci_passed:run?.ci_passed === true,post_approval_commits:post,approved_is_ancestor:approved ? ancestor : undefined,merge_tree_covered:parents.length >= 2 ? covered : undefined,delta_paths:delta});
  }
  return {merges};
  } finally { fs.rmSync(temp,{recursive:true,force:true}); }
}
function opts(args, allowed) {
  const result = {};
  for (let i=0;i<args.length;i++) { const k=args[i]; if (!allowed.includes(k) || result[k] !== undefined || i+1===args.length || args[i+1].startsWith('--')) fail(`Invalid option: ${k}`); result[k]=args[++i]; }
  return result;
}
function output(r,o) { const data=JSON.stringify(r,null,2)+'\n'; if (o['--out']) fs.writeFileSync(o['--out'],data); else process.stdout.write(data); if(o['--html']) { const html=fs.readFileSync(path.join(here,'index.html'),'utf8'); fs.writeFileSync(o['--html'],html.replace('/* EMBED_REPORT */',`const embeddedReport = ${JSON.stringify(r).replaceAll('<','\\u003c')};`)); } }
const help = `Tested-tree binding receipt\n  --demo | --json | --help\n  from-log <file> [--window 30d] [--out file] [--html file]\n  from-git <repo> --ci <file> --approvals <file> [--range base..head] [--out file]\n  check <report> --max-broken-share 0.05 --max-high-tier-broken 0\n`;
export function main(args) {
  if (!args.length || args[0]==='--help') { process.stdout.write(help); return 0; }
  const [cmd,...rest]=args;
  if (cmd==='--demo' || cmd==='--json') { if(rest.length) fail('Unexpected arguments'); output(report(read(path.join(here,'fixtures','clean-ff.json'))),{}); return 0; }
  if (!rest.length || rest[0].startsWith('--')) fail('Missing input');
  const [input,...tail]=rest;
  if (cmd==='from-log') { const o=opts(tail,['--window','--out','--html']); output(report(read(input),o['--window'] ?? null),o); return 0; }
  if (cmd==='from-git') { const o=opts(tail,['--ci','--approvals','--range','--out']); if (!o['--ci'] || !o['--approvals']) fail('Both --ci and --approvals are required'); output(report(gitLog(input,o['--ci'],o['--approvals'],o['--range'])),o); return 0; }
  if (cmd==='check') { const o=opts(tail,['--max-broken-share','--max-high-tier-broken']); if (o['--max-broken-share']===undefined || o['--max-high-tier-broken']===undefined) fail('Both thresholds are required'); const share=Number(o['--max-broken-share']), high=Number(o['--max-high-tier-broken']); if (!Number.isFinite(share)||share<0||share>1||!Number.isInteger(high)||high<0) fail('Invalid thresholds'); const r=read(input); for (const t of tiers) { const x=r.per_tier?.[t]; if (!x || !Number.isInteger(x.merges) || !Number.isInteger(x.broken) || x.merges<0 || x.broken<0 || x.broken>x.merges) fail('Invalid report'); } const low=r.per_tier.low; return (low.merges && low.broken/low.merges>share) || r.per_tier.high.broken>high ? 1 : 0; }
  fail(`Unknown command: ${cmd}`);
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) { try { process.exitCode=main(process.argv.slice(2)); } catch(e) { console.error(`Error: ${e.message}`); process.exitCode=2; } }
