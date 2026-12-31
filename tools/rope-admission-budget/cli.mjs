#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import logic from './logic.js';
const help = `Rope Admission Budget\nUsage: node cli.mjs --merges FILE --open FILE --backlog FILE [--as-of DATE] [--window-weeks N] [--buffer-weeks N] [--freeze-fraction N] [--batch-line-threshold N] [--json|--text]\n       node cli.mjs --demo [--json|--text]\n`;
try {
  const args = process.argv.slice(2), opts = {}, flags = new Set();
  for (let i=0;i<args.length;i++) {
    const arg=args[i];
    if (['--help','--demo','--json','--text'].includes(arg)) { if(flags.has(arg)) throw Error('Duplicate option'); flags.add(arg); continue; }
    if (!['--merges','--open','--backlog','--as-of','--window-weeks','--buffer-weeks','--freeze-fraction','--batch-line-threshold'].includes(arg) || opts[arg] !== undefined || !args[i+1] || args[i+1].startsWith('--')) throw Error('Invalid option');
    opts[arg]=args[++i];
  }
  if (flags.has('--help')) { console.log(help); process.exit(0); }
  if (flags.has('--json') && flags.has('--text')) throw Error('Choose JSON or text');
  if (flags.has('--demo') && ['--merges','--open','--backlog'].some(k=>opts[k])) throw Error('Demo cannot be combined with input files');
  const base = fileURLToPath(new URL('./fixtures/steady-flow/', import.meta.url));
  const names=['merges','open','backlog'];
  if (!flags.has('--demo') && names.some(n=>!opts[`--${n}`])) throw Error('All three input files are required');
  const contents = await Promise.all(names.map(n=>readFile(flags.has('--demo') ? `${base}${n}.json` : opts[`--${n}`], 'utf8')));
  const input=Object.fromEntries(names.map((n,i)=>[n,JSON.parse(contents[i])]));
  const config = {};
  if (flags.has('--demo')) config.as_of='2026-12-31';
  for (const [arg,key] of [['--as-of','as_of'],['--window-weeks','window_weeks'],['--buffer-weeks','buffer_weeks'],['--freeze-fraction','freeze_fraction'],['--batch-line-threshold','batch_line_threshold']]) if(opts[arg]!==undefined) config[key]=arg==='--as-of'?opts[arg]:Number(opts[arg]);
  const r=logic.calculate(input,config);
  if (flags.has('--json')) console.log(JSON.stringify(r,null,2));
  else console.log(`Admission budget: ${r.admission_budget}\nDrum: ${r.rate_per_week} merges/week; review queue: ${r.constraint_queue}; buffer target: ${r.buffer_target}\nFreeze: ${r.freeze_ids.join(', ') || 'none'}\nRelease: ${r.release_order.map(x=>x.id).join(', ') || 'none'}\nLinked share: ${r.linked_share === null ? 'n/a' : (100*r.linked_share).toFixed(1)+'%'}\nStarts: ${r.starts}; merges: ${r.merges}; ratio: ${r.starts_to_merges ?? 'n/a'}; net in-flight: ${r.net_in_flight_change}${r.growth_warning ? ' (in-flight growth)' : ''}\nLargest wait stage: ${r.largest_wait_stage ? `${r.largest_wait_stage.stage} (${r.largest_wait_stage.total_wait_days.toFixed(1)} item-days)` : 'unknown'}\nBatch spiral: ${r.batch_spiral.map(x=>x.id).join(', ') || 'none'}${r.no_merges ? '\nNo merges in window; budget held at zero.' : ''}`);
  process.exitCode=r.no_merges?3:0;
} catch (e) { console.error(`Invalid input: ${e.message}`); process.exitCode=2; }
