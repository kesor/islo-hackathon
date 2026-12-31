#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import './core.js';

const dir = dirname(fileURLToPath(import.meta.url));
const help = `Usage: node cli.mjs --log FILE --changelog FILE [--window-days DAYS] [--format json|md|html] [--out FILE]
       node cli.mjs --demo [--json] [--format json|md|html] [--out FILE]
       node cli.mjs --help
`;
try {
  const options = {};
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--demo', '--json', '--help'].includes(arg)) options[arg] = true;
    else if (['--log', '--changelog', '--window-days', '--format', '--out'].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Missing value for ' + arg);
      options[arg] = args[++i];
    } else throw new Error('Unknown option: ' + arg);
  }
  if (options['--help']) process.stdout.write(help);
  else {
    const log = options['--log'] || (options['--demo'] && join(dir, 'fixtures/git-log.txt'));
    const changelog = options['--changelog'] || (options['--demo'] && join(dir, 'fixtures/CHANGELOG.md'));
    if (!log || !changelog) throw new Error('Supply --log and --changelog, or --demo');
    const format = options['--json'] ? 'json' : (options['--format'] || 'json');
    if (!['json', 'md', 'html'].includes(format)) throw new Error('Unknown format: ' + format);
    const window = options['--window-days'] === undefined ? 14 : Number(options['--window-days']);
    const report = globalThis.CCL.reconcile(readFileSync(log, 'utf8'), readFileSync(changelog, 'utf8'), window);
    const output = format === 'json' ? JSON.stringify(report, null, 2) + '\n' : format === 'md' ? globalThis.CCL.markdown(report) : globalThis.CCL.html(report) + '\n';
    if (options['--out']) writeFileSync(options['--out'], output); else process.stdout.write(output);
  }
} catch (error) { console.error('ccl: ' + error.message); process.exitCode = 1; }
