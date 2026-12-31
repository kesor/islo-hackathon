#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ledger } from './lib/ledger.mjs';
export async function main(args) {
  let file, from, to, format = 'text', demo = false;
  try {
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '--help') { console.log('Usage: node cli.mjs <prs.json> [--from ISO] [--to ISO] [--format json|text] [--json] [--demo]'); return 0; }
      if (a === '--demo') demo = true;
      else if (a === '--json') format = 'json';
      else if (['--from','--to','--format'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw new Error(`Missing value for ${a}`); const v = args[++i]; if (a === '--from') from = v; else if (a === '--to') to = v; else format = v; }
      else if (a.startsWith('-') || file) throw new Error(`Unexpected argument: ${a}`);
      else file = a;
    }
    if (!file && !demo) { console.error('Missing input file; use --help for usage'); return 2; }
    if (!['json','text'].includes(format)) throw new Error('Format must be json or text');
    const input = JSON.parse(await readFile(demo ? new URL('./fixtures/prs.json', import.meta.url) : file, 'utf8'));
    if (demo) { from ??= '2026-01-01T00:00:00Z'; to ??= '2026-01-03T00:00:00Z'; }
    const result = ledger(input, {from,to});
    if (format === 'json') console.log(JSON.stringify(result, null, 2));
    else { console.log(`Window: ${result.window.from} to ${result.window.to}\nMerged: ${result.throughput.merged} (${result.throughput.customer_linked} customer-linked)\nBoard hours: ${result.board_hours.toFixed(2)} | Hidden hours: ${result.hidden_wip_hours.toFixed(2)}\n${result.states.map(s => `${s.name}: ${s.hours.toFixed(2)} h`).join('\n')}\n${result.verdict}`); }
    return 0;
  } catch (error) { console.error(error.message); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
