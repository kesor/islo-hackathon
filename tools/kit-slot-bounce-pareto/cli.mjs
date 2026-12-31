#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {analyze} from './core.mjs';
const root = new URL('./', import.meta.url);
const args = process.argv.slice(2); const opts = {};
try {
  for (let i=0;i<args.length;i++) { const key=args[i]; if (['--demo','--json','--help'].includes(key)) opts[key]=true; else if (['--input','--rules','--intervention','--format','--now'].includes(key) && args[i+1] && !args[i+1].startsWith('--')) opts[key]=args[++i]; else throw new Error(`invalid argument ${key}`); }
  if (opts['--help']) { console.log('Usage: node cli.mjs --demo [--json] | --input prs.json --rules kit-slots.json [--intervention file] [--format json|md] [--now ISO]'); process.exit(0); }
  const load = async path => JSON.parse(await readFile(path,'utf8'));
  if (opts['--demo']) { opts['--input'] ??= fileURLToPath(new URL('fixtures/prs.json',root)); opts['--rules'] ??= fileURLToPath(new URL('rules/kit-slots.json',root)); opts['--intervention'] ??= fileURLToPath(new URL('fixtures/intervention.json',root)); opts['--now'] ??= '2026-12-31T00:00:00Z'; }
  if (!opts['--input'] || !opts['--rules']) throw new Error('--input and --rules are required');
  const format=opts['--json']?'json':opts['--format']??'json'; if (!['json','md'].includes(format)) throw new Error('--format must be json or md');
  const result=analyze(await load(opts['--input']),await load(opts['--rules']),opts['--intervention'] ? await load(opts['--intervention']) : null,opts['--now']);
  if (format==='json') console.log(JSON.stringify(result,null,2)); else { console.log('# Kit slot bounce Pareto\n\nTotal round-hours: '+result.total_round_hours+'\n\n| Slot | PRs | Hours | Cumulative share |\n|---|---:|---:|---:|'); for(const s of result.slots) console.log(`| ${s.slot.replaceAll('|','\\|')} | ${s.pr_count} | ${s.round_hours} | ${(s.cumulative_share*100).toFixed(1)}% |`); console.log(`\nUnclassified: ${result.unclassified.round_count} rounds, ${result.unclassified.round_hours} hours.\nCustomer-linked: ${result.customer_linked.round_hours} hours; unlinked: ${result.unlinked.round_hours} hours.`); if(result.intervention) for(const s of result.intervention.slots) console.log(`\n${s.slot}: ${s.verdict} (before ${s.before.mean_hours}, after ${s.after.mean_hours}, difference-in-differences ${s.difference_in_differences})`); }
} catch(e) { console.error(e.message); process.exitCode=2; }
