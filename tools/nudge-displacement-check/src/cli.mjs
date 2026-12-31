#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import './model.js';
const base = new URL('../', import.meta.url);
const help = `Nudge Displacement Check\n\nUsage: node cli.mjs analyze --events FILE --window-hours N --min-nudges N --salt SECRET [--marker TEXT] [--out FILE] [--html FILE]\n       node cli.mjs --demo [--json]\n       node cli.mjs --help\n\nAreas are salted hashes. Results are descriptive proxies, not causal estimates.\n`;
try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { process.stdout.write(help); }
  else {
    const demo = args.includes('--demo');
    if (!demo && args.shift() !== 'analyze') throw Error('Expected analyze or --demo');
    const opts = {};
    for (let i = 0; i < args.length; i++) {
      const key = args[i];
      if (key === '--demo' || key === '--json') continue;
      if (!['--events','--window-hours','--min-nudges','--marker','--salt','--out','--html'].includes(key) || i + 1 >= args.length || args[i+1].startsWith('--') || key in opts) throw Error('Invalid or repeated option');
      opts[key] = args[++i];
    }
    if (!demo && (!opts['--events'] || !opts['--window-hours'] || !opts['--min-nudges'] || !opts['--salt'])) throw Error('Missing required option');
    const input = await readFile(opts['--events'] || new URL('fixtures/clean-relief.jsonl', base), 'utf8');
    const report = await globalThis.NudgeModel.analyze(input, { windowHours: Number(opts['--window-hours'] ?? 24), minNudges: Number(opts['--min-nudges'] ?? 1), marker: opts['--marker'], salt: opts['--salt'] ?? 'demo-only' }, async (salt, name) => createHash('sha256').update(JSON.stringify([salt, name])).digest('hex'));
    const json = JSON.stringify(report, null, 2) + '\n';
    if (opts['--out']) await writeFile(opts['--out'], json);
    if (opts['--html']) {
      const html = await readFile(new URL('ui/index.html', base), 'utf8');
      await writeFile(opts['--html'], html.replace('/* EMBEDDED_REPORT */', `window.embeddedReport = ${JSON.stringify(report).replace(/</g, '\\u003c')};`));
    }
    process.stdout.write(json);
    if (report.areas.some(a => a.verdict === 'insufficient_n')) process.exitCode = 2;
  }
} catch (error) { process.stderr.write(`Error: ${error.message}\n`); process.exitCode = 1; }
