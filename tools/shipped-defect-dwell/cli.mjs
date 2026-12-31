#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './engine.js';
const base = new URL('./fixtures/', import.meta.url);
const help = 'Usage: node cli.mjs --commits commits.ndjson --releases releases.json [--as-of YYYY-MM-DD] [--threshold-days 14] [--format text|json] [--json] | --demo';
try {
  const args = process.argv.slice(2), opts = {};
  while (args.length) { const k = args.shift(); if (['--demo','--json','--help'].includes(k)) opts[k] = true; else if (['--commits','--releases','--as-of','--threshold-days','--format'].includes(k) && args.length && !args[0].startsWith('--')) opts[k] = args.shift(); else throw Error('Invalid argument: ' + k); }
  if (opts['--help']) console.log(help);
  else {
    const demo = opts['--demo'];
    if (!demo && (!opts['--commits'] || !opts['--releases'])) throw Error(help);
    const commits = readFileSync(demo ? fileURLToPath(new URL('commits.ndjson',base)) : opts['--commits'], 'utf8').split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));
    const releases = JSON.parse(readFileSync(demo ? fileURLToPath(new URL('releases.json',base)) : opts['--releases'], 'utf8'));
    const format = opts['--json'] ? 'json' : (opts['--format'] || 'text');
    if (!['text','json'].includes(format)) throw Error('Invalid format');
    const result = globalThis.dwellReport(commits,releases,opts['--as-of'] || (demo ? '2026-02-01' : new Date().toISOString().slice(0,10)),opts['--threshold-days'] === undefined ? 14 : Number(opts['--threshold-days']));
    if (format === 'json') console.log(JSON.stringify(result,null,2));
    else { console.log(`As of ${result.as_of}: ${result.summary.exposed_defect_days} exposed defect-days`); for (const r of result.releases) console.log(`${r.tag} ${r.date}: ${r.value_commits.length} value commits, ${r.live_defects} live defects, ${r.defect_days} defect-days`); console.log(`Unreleased origins: ${result.summary.unreleased_defects}; open fixes: ${result.summary.open_defects}; customer-linked exposed-release share: ${result.summary.customer_linked_exposed_release_share ?? 'n/a'}`); }
  }
} catch (e) { console.error(e.message); process.exitCode = 2; }
