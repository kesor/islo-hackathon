#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DAY = 86400000;
const help = `Correction Channel Ledger
Usage: node cli.mjs [--repo PATH] [--since DATE] [--horizon-days N] [--min-sample N] [--from-json FILE] [--demo] [--json] [--help]
Reads Git patches or an array of pre-parsed commits; prints rule-channel-ledger/v1 JSON.`;
const prose = p => /(^|\/)(agents\.md|contributing\.md|rules?\/.*|[^/]*rules?[^/]*\.md)$/i.test(p);
const check = p => /(^|\/)(tests?\/|__tests__\/|\.github\/workflows\/|\.gitlab-ci\.yml$)|(^|\/)(eslint|prettier|ruff|pytest|tsconfig|package)\.(config\.)?[^/]*$|(?:^|[._-])(test|spec)\.[^/]+$/i.test(p);
const source = p => !prose(p) && !check(p) && !/\.(md|txt|rst|adoc)$/i.test(p);
const repair = s => /\b(fix(?:es|ed)?|bug(?:fix)?|repair(?:ed)?|regression|revert(?:ed)?)\b/i.test(s || '');

export function analyze(input, { horizonDays = 30, minSample = 4, since } = {}) {
  if (!Array.isArray(input)) throw new Error('Input must be an array of commits or an object with a commits array');
  const commits = input.map((c, i) => {
    const time = Date.parse(c.date);
    if (!Number.isFinite(time) || !Array.isArray(c.files) || c.files.some(f => typeof f !== 'string')) throw new Error(`Commit ${i + 1} needs a valid date and a files array of paths`);
    return { time, message: String(c.message || ''), files: [...new Set(c.files)] };
  }).sort((a, b) => a.time - b.time);
  const cutoff = since ? Date.parse(since) : -Infinity;
  if (Number.isNaN(cutoff)) throw new Error('Invalid --since date');
  const newest = commits.at(-1)?.time;
  const channels = Object.fromEntries(['prose', 'check'].map(k => [k, { events: 0, measurable: 0, recurred: 0, unmeasurable: 0, censored: 0, recurrenceRate: null }]));
  const months = new Map();
  const month = time => { const key = new Date(time).toISOString().slice(0, 7); if (!months.has(key)) months.set(key, { month: key, prose: 0, check: 0, hits: 0, commits: 0 }); return months.get(key); };
  const hits = new Set();
  commits.forEach((c, i) => {
    if (c.time < cutoff) return;
    month(c.time).commits++;
    for (const [name, predicate] of [['prose', prose], ['check', check]]) {
      if (!c.files.some(predicate)) continue;
      const stats = channels[name]; stats.events++; month(c.time)[name]++;
      const paths = c.files.filter(source);
      if (!paths.length) { stats.unmeasurable++; continue; }
      if (c.time + horizonDays * DAY > newest) { stats.censored++; continue; }
      stats.measurable++;
      let found = false;
      for (let j = i + 1; j < commits.length && commits[j].time <= c.time + horizonDays * DAY; j++) {
        const later = commits[j];
        if (repair(later.message) && later.files.some(f => paths.includes(f))) { found = true; hits.add(j); }
      }
      if (found) stats.recurred++;
    }
  });
  for (const i of hits) if (commits[i].time >= cutoff) month(commits[i].time).hits++;
  for (const stats of Object.values(channels)) if (stats.measurable) stats.recurrenceRate = stats.recurred / stats.measurable;
  const a = channels.prose, b = channels.check;
  let verdict = 'insufficient-evidence';
  if (a.measurable >= minSample && b.measurable >= minSample) {
    const gap = a.recurrenceRate - b.recurrenceRate;
    verdict = Math.abs(gap) + 1e-12 < 0.2 ? 'no-channel-difference' : gap > 0 ? 'prose-leaking' : 'check-leaking';
  }
  return { schema: 'rule-channel-ledger/v1', asOf: newest === undefined ? null : new Date(newest).toISOString(), horizonDays, minSample, commits: commits.filter(c => c.time >= cutoff).length, channels, verdict, monthly: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)) };
}

function gitCommits(repo) {
  const log = execFileSync('git', ['-C', repo, 'log', '--reverse', '--no-renames', '--format=%x1e%cI%x1f%s', '-p', '--unified=0', '--no-ext-diff', '--no-color', '--'], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  return log.split('\x1e').filter(Boolean).map(record => {
    const [header, ...lines] = record.trimStart().split('\n');
    const [date, message] = header.split('\x1f');
    const files = lines.filter(l => l.startsWith('+++ ')).map(l => l.slice(4)).filter(p => p !== '/dev/null').map(p => p.startsWith('"') ? JSON.parse(p) : p).map(p => p.startsWith('b/') ? p.slice(2) : p);
    // Deleted paths have no +++ name.
    for (const line of lines.filter(l => l.startsWith('--- '))) { let p = line.slice(4); if (p !== '/dev/null') { if (p.startsWith('"')) p = JSON.parse(p); if (p.startsWith('a/')) p = p.slice(2); files.push(p); } }
    return { date, message, files };
  });
}
export function main(args) {
  let repo = '.', since, horizonDays = 30, minSample = 4, fromJson, demo = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') { console.log(help); return; }
    if (arg === '--json') continue;
    if (arg === '--demo') { demo = true; continue; }
    if (!['--repo', '--since', '--horizon-days', '--min-sample', '--from-json'].includes(arg)) throw new Error(`Unknown argument: ${arg}`);
    if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${arg}`);
    const value = args[++i];
    if (arg === '--repo') repo = value;
    if (arg === '--since') since = value;
    if (arg === '--horizon-days') horizonDays = Number(value);
    if (arg === '--min-sample') minSample = Number(value);
    if (arg === '--from-json') fromJson = value;
  }
  if (!Number.isInteger(horizonDays) || horizonDays < 1 || !Number.isInteger(minSample) || minSample < 1) throw new Error('Horizon and minimum sample must be positive integers');
  if (demo && fromJson) throw new Error('--demo and --from-json cannot be combined');
  const input = demo || fromJson ? JSON.parse(readFileSync(demo ? new URL('./fixtures/demo.json', import.meta.url) : fromJson, 'utf8')) : gitCommits(repo);
  console.log(JSON.stringify(analyze(Array.isArray(input) ? input : input.commits, { horizonDays, minSample, since }), null, 2));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
