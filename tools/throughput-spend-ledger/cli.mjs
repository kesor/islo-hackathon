#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ledger, parseCommits, parseSpend, parseRequests } from './src/ledger.mjs';
const root = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs --commits FILE [--commits FILE...] --spend CSV --period YYYY-MM [--requests JSON] [--compare YYYY-MM] [--format json|text]\n       node cli.mjs --demo [--json]\n       node cli.mjs --help\n\nSupply all comparison-period commits using repeated --commits options or a combined JSONL file.`;
try {
  const args = process.argv.slice(2), opts = { commits: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help') { console.log(usage); process.exit(0); }
    if (a === '--demo' || a === '--json') { opts[a.slice(2)] = true; continue; }
    if (!['--commits', '--spend', '--requests', '--period', '--compare', '--format'].includes(a) || !args[i + 1] || args[i + 1].startsWith('--')) throw Error(`Invalid option: ${a}`);
    const v = args[++i], key = a.slice(2); if (key === 'commits') opts.commits.push(v); else { if (opts[key] !== undefined) throw Error(`Duplicate option: ${a}`); opts[key] = v; }
  }
  if (opts.demo) { if (opts.commits.length || opts.spend || opts.requests || opts.period || opts.compare) throw Error('--demo cannot be combined with input options'); opts.commits = ['2026-11/commits.jsonl', '2026-12/commits.jsonl'].map(p => join(root, 'fixtures', p)); opts.spend = join(root, 'fixtures/spend.csv'); opts.requests = join(root, 'fixtures/requests.json'); opts.period = '2026-12'; opts.compare = '2026-11'; }
  if (!opts.commits.length || !opts.spend || !opts.period || (opts.format && !['json', 'text'].includes(opts.format)) || (opts.json && opts.format && opts.format !== 'json')) throw Error(usage);
  const commits = opts.commits.flatMap(path => parseCommits(readFileSync(path, 'utf8')));
  if (new Set(commits.map(c => c.sha)).size !== commits.length) throw Error('Duplicate commit SHA');
  const result = ledger(commits, parseSpend(readFileSync(opts.spend, 'utf8')), opts.requests ? parseRequests(readFileSync(opts.requests, 'utf8')) : null, opts.period, opts.compare);
  if (opts.json || opts.format !== 'text') console.log(JSON.stringify(result, null, 2));
  else { console.log(`Throughput-Spend Ledger — ${result.period}`); for (const [k, v] of Object.entries(result)) if (k !== 'period') console.log(`${k}: ${v === null ? 'N/A' : typeof v === 'object' ? JSON.stringify(v) : v}`); }
} catch (err) { console.error(err.message); process.exitCode = 2; }
