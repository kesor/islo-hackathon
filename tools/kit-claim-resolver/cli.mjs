#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolvePackets} from './resolver.mjs';
const usage = `Usage: node cli.mjs --packets FILE [--tracker FILE] [--window-days N] [--format json|md] [--ceiling 0..1]\n       node cli.mjs --demo [--json] [--ceiling 0..1]\n`;
export async function main(args = process.argv.slice(2)) {
  try {
    const opts = {};
    for (let i=0;i<args.length;i++) {
      const a=args[i];
      if (['--help','--demo','--json'].includes(a)) {opts[a]=true; continue;}
      if (!['--packets','--tracker','--window-days','--format','--ceiling'].includes(a) || i+1>=args.length || args[i+1].startsWith('--')) throw new Error(`invalid option: ${a}`);
      opts[a]=args[++i];
    }
    if (opts['--help']) { process.stdout.write(usage); return 0; }
    if (opts['--demo'] && (opts['--packets'] || opts['--tracker'])) throw new Error('--demo cannot be combined with input files');
    if (!opts['--demo'] && !opts['--packets']) throw new Error('--packets is required');
    const format = opts['--json'] ? 'json' : (opts['--format'] || 'json');
    if (!['json','md'].includes(format) || (opts['--json'] && opts['--format'] && opts['--format'] !== 'json')) throw new Error('format must be json or md');
    const load = async f => JSON.parse(await readFile(f,'utf8'));
    const packets = await load(opts['--demo'] ? new URL('./fixtures/packets.json',import.meta.url) : opts['--packets']);
    const trackerPath = opts['--demo'] ? new URL('./fixtures/tracker.json',import.meta.url) : opts['--tracker'];
    const tracker = trackerPath ? await load(trackerPath) : [];
    const report = resolvePackets(packets,tracker,{windowDays:opts['--window-days'] === undefined ? undefined : Number(opts['--window-days']), ceiling:opts['--ceiling'] === undefined ? undefined : Number(opts['--ceiling']),trackerSupplied:!!trackerPath});
    if (format === 'json') process.stdout.write(JSON.stringify(report,null,2)+'\n');
    else { const pct = x => x === null ? 'unavailable' : `${(x*100).toFixed(1)}%`; process.stdout.write(`# Kit claim resolver\n\nRound-0 kit yield: ${pct(report.round0_kit_yield)}\n\nCustomer-linked yield: ${pct(report.customer_linked_yield)}\n\nDangling claims: ${pct(report.dangling_claim_fraction)}\n\nUnverifiable PRs: ${report.trust_flags.unverifiable_prs}\n\n## Dangling causes\n\n${report.dangling_by_cause.map(c => `- ${c.cause}: ${c.count} (PRs ${c.example_pr_ids.join(', ')})`).join('\n') || 'None'}\n`); }
    return report.ceiling_breached ? 2 : 0;
  } catch (e) { process.stderr.write(`Error: ${e.message}\n${usage}`); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main();
