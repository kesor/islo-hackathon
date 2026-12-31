#!/usr/bin/env node
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { calculate } = require('./core.js');
const help = `Usage: node cli.mjs --input snapshot.json [--fractions 0,5,...,50] [--sunk-round-threshold 2] [--format json|text] [--html out.html]\n       node cli.mjs --demo [--json]\n`;
let input, html, fractions, threshold = 2, format = 'text', demo = false;
try {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help') { process.stdout.write(help); process.exit(0); }
    if (a === '--demo') { demo = true; continue; }
    if (a === '--json') { format = 'json'; continue; }
    if (!['--input','--fractions','--sunk-round-threshold','--format','--html'].includes(a) || i + 1 === args.length || args[i + 1].startsWith('--')) throw new Error('Invalid option: ' + a);
    const v = args[++i];
    if (a === '--input') input = v;
    if (a === '--html') html = v;
    if (a === '--fractions') { if (!/^\d+(?:\.\d+)?(?:,\d+(?:\.\d+)?)*$/.test(v)) throw new Error('Invalid fractions'); fractions = v.split(',').map(Number); if (fractions.some((n, j) => n > 50 || (j && n <= fractions[j-1]))) throw new Error('Fractions must increase from 0 to 50'); }
    if (a === '--sunk-round-threshold') { if (!/^\d+$/.test(v)) throw new Error('Invalid threshold'); threshold = Number(v); if (!Number.isSafeInteger(threshold)) throw new Error('Invalid threshold'); }
    if (a === '--format') { if (!['json','text'].includes(v)) throw new Error('Invalid format'); format = v; }
  }
  if (!!input === demo) throw new Error('Choose exactly one of --input or --demo');
} catch (e) { console.error(e.message + '\n' + help); process.exit(2); }
try {
  const snapshot = JSON.parse(fs.readFileSync(demo ? fileURLToPath(new URL('./fixtures/balanced.json', import.meta.url)) : input, 'utf8'));
  const result = calculate(snapshot, fractions, threshold);
  if (html) {
    const page = fs.readFileSync(fileURLToPath(new URL('./index.html', import.meta.url)), 'utf8');
    const payload = JSON.stringify(snapshot).replace(/</g, '\\u003c');
    fs.writeFileSync(html, page.replace('/* EMBEDDED_SNAPSHOT */ null', payload));
  }
  if (format === 'json') process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  else { console.log(`Snapshot ${result.as_of}; ${result.streams_total} streams`); console.log('Freeze%\tFrozen\tSunk rounds\tFrozen linked\tActive linked'); for (const s of result.sweep) console.log([s.freeze_fraction, s.frozen_count, s.frozen_sunk_rounds, s.frozen_customer_share === null ? 'n/a' : (s.frozen_customer_share * 100).toFixed(1) + '%', s.active_customer_share === null ? 'n/a' : (s.active_customer_share * 100).toFixed(1) + '%'].join('\t')); console.log('Knee: ' + (result.knee_fraction === null ? 'none' : result.knee_fraction + '%')); result.notes.forEach(n => console.log(n)); }
} catch (e) { console.error(e.message); process.exit(1); }
