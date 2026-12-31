#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './engine.js';
const help = `Self-Rework Yield\nUsage: node cli.mjs analyze --pr-timeline FILE [--format json|html] [--window DAYS] [--out PATH]\n       node cli.mjs --demo [--json] | --help\n`;
try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { process.stdout.write(help); process.exit(0); }
  const demo = args[0] === '--demo';
  if (!demo && args.shift() !== 'analyze') throw new Error('expected analyze or --demo');
  if (demo) args.shift();
  let file = demo ? fileURLToPath(new URL('./fixtures/pr-timeline-basic.json', import.meta.url)) : null, format = 'json', output, window;
  while (args.length) {
    const arg = args.shift();
    if (arg === '--json') { format = 'json'; continue; }
    if (!['--pr-timeline', '--format', '--window', '--out'].includes(arg) || !args.length) throw new Error(`invalid option: ${arg}`);
    const val = args.shift();
    if (arg === '--pr-timeline') file = val;
    if (arg === '--format') format = val;
    if (arg === '--out') output = val;
    if (arg === '--window') window = Number(val);
  }
  if (!file) throw new Error('missing --pr-timeline');
  if (!['json', 'html'].includes(format)) throw new Error('invalid --format');
  const source = readFileSync(file, 'utf8');
  let data;
  try { data = JSON.parse(source); } catch (e) { throw new Error(`line ${source.slice(0, Number(/position (\d+)/.exec(e.message)?.[1] || 0)).split('\n').length}: invalid JSON: ${e.message}`); }
  let result;
  try { result = globalThis.SelfReworkYield.analyze(data, { window }); }
  catch (e) { const key = /\.([a-z_]+)(?:\[\d+\])?:/.exec(e.message)?.[1]; let index = key ? source.indexOf(`"${key}"`) : -1; if (index < 0) { const prIndex = /\$\.prs\[(\d+)\]/.exec(e.message)?.[1]; const repository = data.prs?.[Number(prIndex)]?.repository; if (typeof repository === 'string') index = source.indexOf(JSON.stringify(repository)); } const line = index < 0 ? 1 : source.slice(0, index).split('\n').length; throw new Error(`line ${line}: ${e.message}`); }
  let text = JSON.stringify(result, null, 2) + '\n';
  if (format === 'html') {
    const template = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
    text = template.replace('/* EMBEDDED_RESULT */', `globalThis.initialResult = ${JSON.stringify(result).replace(/</g, '\\u003c')};`);
  }
  if (output) writeFileSync(output, text); else process.stdout.write(text);
} catch (e) { process.stderr.write(`Error: ${e.message}\n`); process.exitCode = 2; }
