#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {analyze} from './lib.mjs';
import {readGit} from './git-input.mjs';
export function main(args) {
  const opts={};
  for (let i=0;i<args.length;i++) {
    const arg=args[i];
    if (['--json','--demo','--help'].includes(arg)) opts[arg]=true;
    else if (['--input','--git','--requests','--window-end'].includes(arg)) { if (!args[i+1] || args[i+1].startsWith('--')) throw new Error(`${arg} requires a value`); opts[arg]=args[++i]; }
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (opts['--help']) { console.log('Usage: node cli.mjs (--demo | --input changes.json | --git repo) [--requests requests.json] [--window-end ISO] [--json]'); return; }
  if ([opts['--demo'],opts['--input'],opts['--git']].filter(Boolean).length !== 1) throw new Error('Choose exactly one of --demo, --input or --git');
  if (opts['--requests'] && !opts['--git']) throw new Error('--requests requires --git');
  const input = opts['--git'] ? readGit(opts['--git'],opts['--requests'],opts['--window-end']) : JSON.parse(readFileSync(opts['--demo'] ? new URL('./fixtures/input.json',import.meta.url) : opts['--input'],'utf8'));
  if (opts['--window-end']) input.window_end=opts['--window-end'];
  const report=analyze(input);
  if (opts['--json']) console.log(JSON.stringify(report,null,2));
  else console.log(`Value released: ${report.throughput.value_released} of ${report.counts.released}\nUnreleased: ${report.inventory.count} (${report.inventory.age_days} age-days)\nValue lead time: median ${report.lead_time.median_days ?? 'n/a'} days; p90 ${report.lead_time.p90_days ?? 'n/a'} days\nLinks: ${report.links.resolved} resolved, ${report.links.dangling} dangling, ${report.links.missing} missing\nFlags: ${report.flags.join(', ') || 'none'}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { try { main(process.argv.slice(2)); } catch(e) { console.error(e.message); process.exitCode=1; } }
