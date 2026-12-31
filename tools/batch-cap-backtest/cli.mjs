#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const {run} = createRequire(import.meta.url)('./core.js');
const help = `Batch Cap Backtest\nUsage: node cli.mjs --input merged.json --caps 100,150,250 --window-days 90 [--format json|text] [--json]\n       node cli.mjs --demo [--json]\nCaps and window must be registered before replay. --demo uses the spiral fixture and registered example settings.\n`;
try {
  const args = process.argv.slice(2); let input, caps, days, format = 'text', demo = false;
  for (let i=0;i<args.length;i++) {
    const a=args[i]; if (a==='--help') { console.log(help); process.exit(0); }
    if (a==='--demo') {demo=true; continue;} if (a==='--json') {format='json'; continue;}
    if (!['--input','--caps','--window-days','--format'].includes(a) || !args[i+1] || args[i+1].startsWith('--')) throw Error(`Unknown or incomplete option: ${a}`);
    const v=args[++i]; if(a==='--input') input=v; if(a==='--caps') caps=v; if(a==='--window-days') days=v; if(a==='--format') format=v;
  }
  if (demo) { input ??= fileURLToPath(new URL('./fixtures/spiral.json', import.meta.url)); caps ??= '100,150,250'; days ??= '90'; }
  const missing = [!input && '--input', !caps && '--caps', !days && '--window-days'].filter(Boolean); if(missing.length) throw Error(`Missing required flags: ${missing.join(', ')}`);
  if (!/^\d+(,\d+)*$/.test(caps) || !/^\d+$/.test(days)) throw Error('Invalid preregistration: --caps and --window-days must be positive integers');
  if (!['json','text'].includes(format)) throw Error('--format must be json or text');
  const bytes=readFileSync(input), hash=createHash('sha256').update(bytes).digest('hex');
  const result=run(JSON.parse(bytes.toString('utf8')),caps.split(',').map(Number),Number(days),hash);
  if(format==='json') console.log(JSON.stringify(result,null,2));
  else { console.log(`Input SHA-256: ${hash}\nRegistered caps: ${result.caps.join(', ')} | Window: ${days} days\nWindow: ${result.window_start_exclusive} (exclusive) to ${result.window_end_inclusive} (inclusive)\nScenario, not a causal forecast. Recommendation: ${result.recommendation ?? 'none'}`); for(const r of result.results) console.log(`\nCap ${r.cap}: ${r.verdict}\n  Slots ${r.before.review_slots} → ${r.after.review_slots}; lines ${r.before.reviewed_lines} → ${r.after.reviewed_lines}; median T1 hours ${r.before.median_t1_hours} → ${r.after.median_t1_hours}\n  Customer-linked cleared ${r.before.customer_linked_cleared} → ${r.after.customer_linked_cleared}; per slot ${r.after.customer_linked_per_slot}; median lead hours ${r.before.customer_linked_median_lead_hours} → ${r.after.customer_linked_median_lead_hours}; deferred ${r.deferred_changes}`); }
} catch(e) { console.error(e.message); process.exitCode=2; }
