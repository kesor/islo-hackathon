#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from './ledger.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node cli.mjs analyze <history.json> [--root <dir>] [--json]\n       node cli.mjs --demo [--json]\n       node cli.mjs --help';
const args = process.argv.slice(2);
try {
  if (args.length === 1 && args[0] === '--help') { console.log(usage); process.exit(0); }
  let input, root, json = false;
  if (args[0] === '--demo') { input = resolve(here, 'fixtures/history.json'); root = here; args.shift(); }
  else if (args[0] === 'analyze' && args[1] && !args[1].startsWith('--')) { input = resolve(args[1]); root = process.cwd(); args.splice(0, 2); }
  else throw new Error('usage');
  while (args.length) {
    const arg = args.shift();
    if (arg === '--json' && !json) json = true;
    else if (arg === '--root' && args.length && !args[0].startsWith('--')) root = resolve(args.shift());
    else throw new Error('usage');
  }
  const history = JSON.parse(readFileSync(input, 'utf8'));
  const report = analyze(history, { fileExists: path => existsSync(resolve(root, path)) });
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('Failure demand ledger');
    for (const [key, value] of Object.entries(report.summary)) console.log(`${key}: ${value ?? 'n/a'}`);
    console.log(`Next target: ${report.next_target ?? 'none'}`);
    for (const c of report.causes) console.log(`${c.cause}: ${c.failure_starts} (${c.status}${c.check ? `: ${c.check}` : ''})`);
    for (const warning of report.warnings) console.log(`Warning: ${warning}`);
  }
} catch (error) { console.error(error.message === 'usage' ? usage : `Error: ${error.message}`); process.exitCode = 2; }
