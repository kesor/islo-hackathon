#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { calculate } = createRequire(import.meta.url)('./lib/pacer.js');
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node cli.mjs <work-items.json> [--json]\n       node cli.mjs --demo [--json]');
  process.exit(0);
}
const positional = args.filter(x => !x.startsWith('--'));
if (!positional.length && !args.includes('--demo')) { console.error('Missing work-items file (or --demo)'); process.exit(2); }
try {
  if (args.some(x => x.startsWith('--') && !['--demo', '--json'].includes(x)) || positional.length > 1 || (args.includes('--demo') && positional.length)) throw new Error('Invalid arguments');
  const path = args.includes('--demo') ? new URL('./fixtures/work-items.json', import.meta.url) : positional[0];
  const result = calculate(JSON.parse(readFileSync(path, 'utf8')));
  if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`WIP ${result.wip}/${result.cap} | buffer ${result.queuedBefore}/${result.buffer} | starts allowed ${result.startsAllowed}`);
    console.log(`Freeze: ${result.freezeIds.join(', ') || 'none'} | stale: ${result.staleIds.join(', ') || 'none'}`);
    console.log(`Outcome-linked WIP ${result.outcomeLinkedWip}/${result.wip}; unlinked ${result.unlinkedWip}`);
    console.log(`Delivered ${result.delivered} (${result.deliveredWithOutcome} outcome-linked) in ${result.windowDays} days; lead time ${result.leadTimeDays === null ? 'unavailable' : result.leadTimeDays + ' days'}`);
    if (result.skipped.length) console.log(`Skipped: ${result.skipped.map(x => x.id + ' (' + x.reason + ')').join(', ')}`);
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
