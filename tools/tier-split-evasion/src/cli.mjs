#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { analyze } from './analyze.mjs';
const base = dirname(dirname(fileURLToPath(import.meta.url)));
const help = `Tier-Split Evasion Detector\n\nUsage: node cli.mjs --demo [--json]\n       node src/cli.mjs analyze --changes FILE --policy FILE [--window-days 7] [--out FILE] [--html FILE]\n\nExit: 0 no suspects, 2 suspects, 1 invalid input. Demo exits 0.\n`;
try {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { process.stdout.write(help); process.exit(0); }
  const demo = args.includes('--demo');
  if (!demo && args.shift() !== 'analyze') throw new Error('Expected analyze or --demo');
  const opts = {};
  while (args.length) {
    const key = args.shift();
    if (key === '--demo' || key === '--json') { if (opts[key]) throw new Error(`Duplicate ${key}`); opts[key] = true; continue; }
    if (!['--changes','--policy','--window-days','--out','--html'].includes(key) || opts[key] !== undefined || !args.length || args[0].startsWith('--')) throw new Error(`Invalid option ${key}`);
    opts[key] = args.shift();
  }
  if (!demo && (!opts['--changes'] || !opts['--policy'])) throw new Error('Both --changes and --policy are required');
  const report = analyze(readFileSync(opts['--changes'] || join(base,'fixtures/merged-changes.json')), readFileSync(opts['--policy'] || join(base,'fixtures/tier-policy.json')), opts['--window-days'] === undefined ? 7 : Number(opts['--window-days']));
  const json = JSON.stringify(report,null,2) + '\n';
  if (opts['--out']) writeFileSync(opts['--out'],json); else process.stdout.write(json);
  if (opts['--html']) {
    const html = readFileSync(join(base,'index.html'),'utf8').replace('/* EMBEDDED_REPORT */null', `/* EMBEDDED_REPORT */${JSON.stringify(report).replace(/</g,'\\u003c')}`);
    writeFileSync(opts['--html'],html);
  }
  if (!demo && report.clusters.some(c => c.verdict === 'EVASION_SUSPECT')) process.exitCode = 2;
} catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; }
