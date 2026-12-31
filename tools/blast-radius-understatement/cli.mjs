#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import core from './core.cjs';
const { analyze } = core;

const help = `Usage: node cli.mjs <fixture.json> [--depth N] [--json] [--gate]
       node cli.mjs --demo [--depth N] [--json] [--gate]

Analyze the reverse-dependency closure from a base snapshot.
--depth N  Follow at most N dependency edges (default: unlimited)
--json     Emit the complete report as JSON
--gate     Exit 2 if any declaration is incomplete or undeclared
--help     Show this help`;
try {
  let path, depth = Infinity, json = false, gate = false, demo = false, showHelp = false;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') showHelp = true;
    else if (arg === '--demo') demo = true;
    else if (arg === '--json') json = true;
    else if (arg === '--gate') gate = true;
    else if (arg === '--depth') {
      const value = args[++i];
      if (!value || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error('--depth requires a non-negative integer');
      depth = Number(value);
    } else if (arg.startsWith('-')) throw new Error('unknown option: ' + arg);
    else if (path) throw new Error('only one input file may be supplied');
    else path = arg;
  }
  if (showHelp) console.log(help);
  else {
    if (demo && path) throw new Error('choose --demo or an input file');
    if (!demo && !path) throw new Error('provide an input file or --demo');
    const input = demo ? fileURLToPath(new URL('./fixtures/sample.json', import.meta.url)) : path;
    const report = analyze(JSON.parse(await readFile(input, 'utf8')), depth);
    if (json) console.log(JSON.stringify(report, null, 2));
    else {
      const a = report.aggregate;
      console.log(`PRs: ${a.total}; complete: ${a.complete}; understated: ${a.understated}; undeclared: ${a.undeclared}`);
      console.log(`Customer-linked: ${a.customer_linked.total} (${a.customer_linked.failure_demand} incomplete); other: ${a.other.total} (${a.other.failure_demand} incomplete)`);
      for (const pr of report.prs.filter(row => row.status !== 'complete')) console.log(`PR ${pr.id}: ${pr.status}; missed ${pr.missed_files.length}/${pr.closure.length} (${(pr.understatement_fraction * 100).toFixed(1)}%): ${pr.missed_files.join(', ') || '(none)'}`);
    }
    if (gate && report.aggregate.failure_demand) process.exitCode = 2;
  }
} catch (error) { console.error('Error: ' + error.message); process.exitCode = 1; }
