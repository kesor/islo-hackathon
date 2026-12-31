import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import './engine.js';
const base = new URL('../', import.meta.url);
const usage = `Usage: node cli.mjs (--events FILE | --demo) [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--format json|html] [--json] [--out FILE]\nDates are UTC; --to is exclusive.\n`;
try {
  const args = process.argv.slice(2), opts = {}; let input, format = 'json', output, demo = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') { process.stdout.write(usage); process.exit(0); }
    if (arg === '--demo') { demo = true; continue; }
    if (arg === '--json') { format = 'json'; continue; }
    if (!['--events', '--from', '--to', '--format', '--out'].includes(arg) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Bad argument: ${arg}`);
    const value = args[++i];
    if (arg === '--events') input = value; else if (arg === '--from') opts.from = value; else if (arg === '--to') opts.to = value; else if (arg === '--format') format = value; else output = value;
  }
  if ((!input && !demo) || (input && demo) || !['json', 'html'].includes(format)) throw new Error('Choose --events or --demo and a valid format');
  const data = fs.readFileSync(input || fileURLToPath(new URL('fixtures/author-hold.jsonl', base)), 'utf8');
  const result = globalThis.ConstraintIdleClock.report(data, opts);
  let content = JSON.stringify(result, null, 2) + '\n';
  if (format === 'html') {
    const template = fs.readFileSync(new URL('index.html', base), 'utf8');
    content = template.replace('/* EMBEDDED_REPORT */ null', JSON.stringify(result).replace(/</g, '\\u003c'));
  }
  if (output) fs.writeFileSync(output, content); else process.stdout.write(content);
} catch (err) { process.stderr.write(`${err.message}\n`); process.exitCode = 2; }
