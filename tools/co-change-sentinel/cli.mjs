#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './core.js';

const usage = `Usage: node cli.mjs check (--history FILE | --repo PATH) --pr FILE [--min-support N] [--min-confidence X] [--json]
       node cli.mjs calibrate (--history FILE | --repo PATH) [--min-support N] [--min-confidence X] [--json]
       node cli.mjs --demo | --help`;
function readJson(path) { try { return JSON.parse(readFileSync(path,'utf8')); } catch (e) { throw new Error(`Cannot read JSON ${path}: ${e.message}`); } }
function gitHistory(repo) {
  // NUL framing preserves newlines and whitespace in file names and subjects.
  const output = execFileSync('git', ['-C',repo,'log','--no-renames','--format=%x00COMMIT%x00%H%x00%cI%x00%s%x00','--name-only','-z'], {encoding:'utf8', maxBuffer:128*1024*1024});
  const tokens = output.split('\0'), result = [];
  for (let i=0; i<tokens.length; i++) if (tokens[i].replace(/^\n+/, '') === 'COMMIT') {
    const sha=tokens[++i], date=tokens[++i], subject=tokens[++i], paths=[];
    while (i+1<tokens.length && tokens[i+1].replace(/^\n+/, '') !== 'COMMIT') {
      const s=tokens[++i].replace(/^\n+/, ''); if (s) paths.push(s);
    }
    result.push({sha,date,subject,files:paths});
  }
  return result;
}
try {
  const args=process.argv.slice(2);
  if (args.includes('--help')) { console.log(usage); process.exit(0); }
  let mode=args.shift(), opts={}, flags={};
  if (mode === '--demo' && args.length === 0) {
    mode='check'; flags.history=fileURLToPath(new URL('./fixtures/history.json',import.meta.url)); flags.pr=fileURLToPath(new URL('./fixtures/pr-omitted.json',import.meta.url)); flags.demo=true;
  } else {
    if (!['check','calibrate'].includes(mode)) throw new Error(usage);
    while (args.length) {
      const key=args.shift();
      if (key === '--json') { flags.json=true; continue; }
      if (!['--history','--repo','--pr','--min-support','--min-confidence'].includes(key) || !args.length || args[0].startsWith('--')) throw new Error(`Invalid option: ${key}`);
      const value=args.shift();
      if (key === '--min-support') opts.minSupport=Number(value);
      else if (key === '--min-confidence') opts.minConfidence=Number(value);
      else flags[key.slice(2)]=value;
    }
    if (!!flags.history === !!flags.repo) throw new Error('Provide exactly one of --history or --repo');
    if (mode === 'check' && !flags.pr) throw new Error('check requires --pr');
    if (mode === 'calibrate' && flags.pr) throw new Error('calibrate does not accept --pr');
  }
  const result=globalThis.CoChangeSentinel.analyze(flags.repo ? gitHistory(flags.repo) : readJson(flags.history), mode === 'check' ? readJson(flags.pr) : null, opts);
  if (flags.json || flags.demo) console.log(JSON.stringify(result,null,2));
  else {
    if (mode === 'check') { console.log(`PR ${result.pr_id}: ${result.omissions.length ? 'incomplete' : 'complete'} (${result.omissions.length} omissions)`); for (const o of result.omissions) console.log(`  ${o.partner} ← ${o.touched_by.join(', ')}: confidence ${o.confidence.toFixed(3)}, support ${o.support}`); }
    console.log(`Calibration: ${(100*result.calibration.catch_rate).toFixed(1)}% (${result.calibration.caught}/${result.calibration.cases}); ${result.calibration.rules_never_fired.length} rules never fired`);
    console.log(`Escaped demand: ${result.escaped_demand.count}/${result.escaped_demand.merged_changes} merged changes`);
    for (const a of result.escaped_demand.attributions) console.log(`  ${a.commit} → ${a.fix_commit}: ${a.partner}`);
  }
  if (mode === 'check' && result.omissions.length && !flags.demo) process.exitCode=1;
} catch (e) { console.error(`Error: ${e.message}`); process.exitCode=2; }
