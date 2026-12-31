#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import './core.js';

export const evaluate = globalThis.Fullkit.evaluate;
export async function main(args) {
  const usage = 'Usage: node cli.mjs <snapshot.json> [--format=text|json] [--strict]\n       node cli.mjs --demo [--json] [--strict]';
  if (args.includes('--help')) { console.log(usage); return 0; }
  let file, format = 'text', strict = false, demo = false;
  for (const arg of args) {
    if (arg === '--demo' && !demo) demo = true;
    else if (arg === '--strict' && !strict) strict = true;
    else if (arg === '--json') format = 'json';
    else if (arg === '--format=json' || arg === '--format=text') format = arg.slice(9);
    else if (!arg.startsWith('-') && !file) file = arg;
    else { console.error(usage); return 2; }
  }
  if ((!file && !demo) || (file && demo)) { console.error(usage); return 2; }
  try {
    const snapshot = JSON.parse(await readFile(demo ? new URL('./fixtures/snapshot.json', import.meta.url) : file, 'utf8'));
    const result = evaluate(snapshot);
    if (format === 'json') console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`Full kit: ${result.rollup.ready}/${result.rollup.total} ready; ${result.rollup.valueLinked} value-linked`);
      for (const pr of result.prs) {
        console.log(`\n#${pr.iid} ${pr.title}: ${pr.ready ? 'READY' : 'HOLD'}${pr.valueLinked ? ' (value-linked)' : ''}`);
        for (const [name, ok] of Object.entries(pr.checks)) console.log(`  ${ok ? '✓' : '✗'} ${name}`);
        for (const reason of pr.reasons) console.log(`  - ${reason}`);
      }
    }
    return strict && result.rollup.ready < result.rollup.total ? 1 : 0;
  } catch (error) { console.error(`Invalid snapshot: ${error.message}`); return 2; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
