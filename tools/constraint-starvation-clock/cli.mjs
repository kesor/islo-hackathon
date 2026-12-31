#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import './engine.js';
const usage = `Usage: node cli.mjs (--events FILE | --demo) [--window-start ISO] [--window-end ISO] [--json]\nAnalyzes normalized PR lifecycle events. See README.md for the event format.`;
try {
  const args = process.argv.slice(2); let file, start, end, json = false, demo = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') { console.log(usage); process.exit(0); }
    else if (arg === '--json') json = true;
    else if (arg === '--demo') demo = true;
    else if (['--events', '--window-start', '--window-end'].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${arg} requires a value`);
      const value = args[++i]; if (arg === '--events') file = value; else if (arg === '--window-start') start = value; else end = value;
    } else throw new Error(`unknown option: ${arg}`);
  }
  if (Boolean(file) === demo) throw new Error('choose exactly one of --events or --demo');
  const input = readFileSync(demo ? new URL('./fixtures/events.ndjson', import.meta.url) : file, 'utf8');
  const result = globalThis.StarvationClock.analyze(input, {start, end});
  if (json) console.log(JSON.stringify(result, null, 2));
  else {
    for (const key of ['window_start', 'window_end', 'idle_constraint_hours', 'starved_hours', 'starvation_ratio', 'merged_prs']) console.log(`${key}: ${result[key]}`);
    console.log('blocker_breakdown (idle hours):');
    for (const [key, value] of Object.entries(result.blocker_breakdown)) console.log(`  ${key}: ${value}`);
  }
} catch (error) { console.error(error.message); process.exitCode = 2; }
