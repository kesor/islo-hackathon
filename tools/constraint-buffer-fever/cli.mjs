#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import './core.js';
const base = dirname(fileURLToPath(import.meta.url));
const help = `Usage: node cli.mjs --events FILE --as-of ISO [--window-days 28] [--target-buffer-days 3] [--customer-threshold 0.3] [--format json|html] [--out PATH]\n       node cli.mjs --demo [--json]\nDates are UTC; date-only values mean midnight UTC.\n`;
try {
  const args = process.argv.slice(2), opts = {};
  const flags = new Set(['--demo', '--json', '--help']);
  const values = new Set(['--events', '--as-of', '--window-days', '--target-buffer-days', '--customer-threshold', '--format', '--out']);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]; if (Object.hasOwn(opts, arg)) throw new Error(`Duplicate option ${arg}`);
    if (flags.has(arg)) opts[arg] = true;
    else if (values.has(arg) && i + 1 < args.length && !args[i + 1].startsWith('--')) opts[arg] = args[++i];
    else throw new Error(`Unknown or incomplete option ${arg}`);
  }
  if (opts['--help']) { process.stdout.write(help); process.exit(0); }
  if (opts['--demo'] && opts['--events']) throw new Error('Choose --demo or --events');
  const file = opts['--demo'] ? join(base, 'fixtures/green-steady.jsonl') : opts['--events'];
  const asOf = opts['--as-of'] || (opts['--demo'] ? '2026-01-29T00:00:00Z' : null);
  if (!file || !asOf) throw new Error('--events and --as-of are required');
  const options = {windowDays: Number(opts['--window-days'] ?? 28), target: Number(opts['--target-buffer-days'] ?? 3), threshold: Number(opts['--customer-threshold'] ?? 0.3)};
  const events = globalThis.Fever.parse(readFileSync(file, 'utf8'));
  const result = globalThis.Fever.calculate(events, asOf, options);
  result.weekly_series = globalThis.Fever.series(events, asOf, options);
  const format = opts['--format'] || 'json';
  if (!['json', 'html'].includes(format) || (opts['--json'] && format !== 'json')) throw new Error('Invalid format');
  let output = JSON.stringify(result, null, 2) + '\n';
  if (format === 'html') {
    const page = readFileSync(join(base, 'index.html'), 'utf8');
    const payload = JSON.stringify({events, asOf, options}).replace(/</g, '\\u003c');
    output = page.replace('/* CLI_DATA */', `globalThis.CLI_DATA = ${payload};`);
  }
  if (opts['--out']) writeFileSync(opts['--out'], output); else process.stdout.write(output);
} catch (error) { console.error(`fever: ${error.message}\n${help}`); process.exitCode = 2; }
