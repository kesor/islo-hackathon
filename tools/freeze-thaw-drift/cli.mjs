#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import core from './core.js';

const usage = 'Usage: node tools/freeze-thaw-drift/cli.mjs [--json] <snapshot.json> | --demo | --help';
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') { console.log(usage); process.exit(0); }
const inputs = args.filter(a => a !== '--json');
if (inputs.length !== 1 || args.filter(a => a === '--json').length > 1 || (inputs[0].startsWith('-') && inputs[0] !== '--demo')) { console.error(usage); process.exit(2); }
try {
  const path = inputs[0] === '--demo' ? new URL('./fixtures/sample.json', import.meta.url) : inputs[0];
  const result = core.evaluate(JSON.parse(readFileSync(path, 'utf8')));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
} catch (error) {
  console.log(JSON.stringify({ ok: false, errors: [error.message] }, null, 2));
  process.exitCode = 1;
}
