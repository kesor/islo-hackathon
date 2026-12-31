#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {replay} from './core.cjs';
const usage = 'Usage: node cli.mjs <export.json> [--json] | --demo [--json] | --help';
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(usage); process.exit(0); }
const json = args.includes('--json');
const positional = args.filter(x => x !== '--json');
if (positional.length !== 1 || (positional[0].startsWith('--') && positional[0] !== '--demo') || args.filter(x => x === '--json').length > 1) { console.error(usage); process.exit(2); }
try {
  const path = positional[0] === '--demo' ? fileURLToPath(new URL('./fixtures/sample-changes.json', import.meta.url)) : positional[0];
  const report = replay(JSON.parse(await readFile(path, 'utf8')));
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    const pct = n => n === null ? 'n/a' : `${(n * 100).toFixed(1)}%`;
    console.log('Kit Bounce Replay\nCohort       First-round yield  Bounce minutes  Unresolved');
    for (const [name, b] of Object.entries(report.cohorts)) console.log(`${name.padEnd(13)}${pct(b.firstRoundYield).padEnd(19)}${String(b.bounceMinutes).padEnd(16)}${b.unresolved}`);
    console.log(`Rolled yield: ${pct(report.rolledYield)}\nTier breakdown:`);
    for (const [tier, groups] of Object.entries(report.tiers)) for (const [name, b] of Object.entries(groups)) console.log(`  ${tier} / ${name}: yield ${pct(b.firstRoundYield)}, bounce ${b.bounceMinutes} min, unresolved ${b.unresolved}`);
    console.log('Gap counts: ' + Object.entries(report.gapCounts).map(([k, v]) => `${k}=${v}`).join(', '));
  }
} catch (err) { console.error(`Error: ${err.message}`); process.exit(2); }
