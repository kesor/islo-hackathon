#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const usage = `Review Round Delta\nUsage: node cli.mjs --repo PATH --events FILE [--codeowners FILE] [--format json|html] [--out FILE]\n       node cli.mjs --demo [--json] [--format json|html] [--out FILE]\nCodeowners is a JSON object mapping path prefixes to area names.\n`;
const norm = s => s.trim().replace(/\s+/gu, ' ');
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 100 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }); }
function fail(message) { throw new Error(message); }
function readJson(path) { try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) { fail(`Cannot read JSON ${path}: ${e.message}`); } }
function commit(repo, sha, context) {
  if (typeof sha !== 'string' || !/^[0-9a-fA-F]{4,64}$/.test(sha)) fail(`${context}: invalid SHA`);
  try { return git(repo, ['rev-parse', '--verify', `${sha}^{commit}`]).trim(); } catch { fail(`${context}: unknown commit ${sha}`); }
}
const ratio = (a, b) => b ? a / b : 1;
function timestamp(value, context, nullable = false) {
  if (nullable && value == null) return null;
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) fail(`${context}: invalid timestamp`);
  return Date.parse(value);
}
function addedByPath(repo, base, head) {
  const paths = git(repo, ['diff', '--no-renames', '--name-only', '-z', base, head]).split('\0').filter(Boolean);
  return paths.map(path => {
    const patch = git(repo, ['-c', 'core.quotePath=false', 'diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--unified=0', base, head, '--', `:(literal)${path}`]);
    if (/^Binary files .* differ$/m.test(patch) || /^GIT binary patch$/m.test(patch)) fail(`Binary diff cannot be counted: ${path}`);
    let hunk = false; const lines = [];
    for (const line of patch.split('\n')) { if (line.startsWith('@@ ')) hunk = true; else if (hunk && line.startsWith('+')) lines.push(norm(line.slice(1))); }
    return [path, lines];
  });
}
function rememberHead(repo, head, seen) {
  const entries = git(repo, ['ls-tree', '-rz', '--full-tree', head]).split('\0').filter(Boolean);
  for (const entry of entries) {
    const tab = entry.indexOf('\t'); const meta = entry.slice(0, tab).split(' '); const path = entry.slice(tab + 1);
    if (meta[1] !== 'blob') continue;
    const data = git(repo, ['cat-file', 'blob', meta[2]]); if (data.includes('\0')) continue;
    let set = seen.get(path); if (!set) seen.set(path, set = new Set());
    for (const line of data.split('\n')) set.add(norm(line));
  }
}
function aggregate(rows) {
  const initial = rows.reduce((s, x) => s + x.initial_lines, 0), rework = rows.reduce((s, x) => s + x.rework_lines, 0);
  const fresh = rows.reduce((s, pr) => s + pr.rounds.reduce((n, r) => n + r.fresh_added_lines, 0), 0), resurfaced = rows.reduce((s, pr) => s + pr.rounds.reduce((n, r) => n + r.resurfaced_added_lines, 0), 0);
  return { pr_count: rows.length, initial_lines: initial, rework_lines: rework, fresh_added_lines: fresh, resurfaced_added_lines: resurfaced, resurface_share: fresh + resurfaced ? resurfaced / (fresh + resurfaced) : 0, rolled_rework_yield: ratio(initial, initial + rework), mean_observed_lead_hours: rows.length ? rows.reduce((s, x) => s + x.observed_lead_hours, 0) / rows.length : null };
}
export function buildReport(repo, input, owners = {}) {
  const prs = Array.isArray(input) ? input : input?.prs ?? input?.PRs;
  if (!Array.isArray(prs)) fail('events must contain a prs array');
  if (!owners || Array.isArray(owners) || typeof owners !== 'object' || Object.values(owners).some(x => typeof x !== 'string' || !x)) fail('codeowners must be a JSON object of path prefixes to area names');
  const prefixes = Object.keys(owners).sort((a,b) => b.length - a.length);
  const areas = new Map();
  const result = prs.map(pr => {
    if (!pr || (typeof pr.pr_id !== 'string' && typeof pr.pr_id !== 'number') || !Array.isArray(pr.rounds) || !pr.rounds.length || !(pr.customer_request_id == null || typeof pr.customer_request_id === 'string' || typeof pr.customer_request_id === 'number')) fail('invalid PR or rounds');
    const label = `PR ${pr.pr_id}`, base = commit(repo, pr.base_sha, `${label} base`), seen = new Map(); let previousTime = -Infinity, previousRound = -Infinity;
    const rounds = pr.rounds.map(r => {
      const ctx = `${label} round ${r?.round}`;
      if (!r || !Number.isInteger(r.round) || r.round <= previousRound || typeof r.reviewer_area !== 'string' || !r.reviewer_area.trim()) fail(`${ctx}: invalid round or reviewer_area`);
      previousRound = r.round;
      const requested = timestamp(r.review_requested_at, ctx), changed = timestamp(r.change_requested_at, ctx, true);
      if (requested < previousTime || (changed !== null && changed < requested)) fail(`${ctx}: timestamps out of order`);
      previousTime = changed ?? requested;
      const head = commit(repo, r.head_sha, ctx), counts = new Map();
      for (const [path, lines] of addedByPath(repo, base, head)) {
        const area = owners[prefixes.find(p => path.startsWith(p))] ?? r.reviewer_area;
        let count = counts.get(area); if (!count) counts.set(area, count = {fresh_added_lines: 0, resurfaced_added_lines: 0});
        for (const line of lines) count[seen.get(path)?.has(line) ? 'resurfaced_added_lines' : 'fresh_added_lines']++;
      }
      let fresh = 0, resurfaced = 0;
      for (const [area, count] of counts) {
        fresh += count.fresh_added_lines; resurfaced += count.resurfaced_added_lines;
        const a = areas.get(area) ?? {area, fresh_added_lines: 0, resurfaced_added_lines: 0, rebuild_cost_lines: 0};
        a.fresh_added_lines += count.fresh_added_lines; a.resurfaced_added_lines += count.resurfaced_added_lines; a.rebuild_cost_lines += count.resurfaced_added_lines; areas.set(area, a);
      }
      rememberHead(repo, head, seen);
      return {round: r.round, review_requested_at: r.review_requested_at, change_requested_at: r.change_requested_at ?? null, fresh_added_lines: fresh, resurfaced_added_lines: resurfaced, resurface_share: fresh + resurfaced ? resurfaced / (fresh + resurfaced) : 0, rebuild_cost_lines: resurfaced, area: counts.size === 1 ? [...counts.keys()][0] : counts.size > 1 ? 'Multiple areas' : r.reviewer_area, areas: [...counts].map(([area, c]) => ({area, ...c, rebuild_cost_lines: c.resurfaced_added_lines}))};
    });
    const initial = rounds[0].fresh_added_lines + rounds[0].resurfaced_added_lines;
    const rework = rounds.slice(1).reduce((s, r) => s + r.fresh_added_lines + r.resurfaced_added_lines, 0);
    const first = Date.parse(rounds[0].review_requested_at), last = rounds.at(-1);
    return {pr_id: pr.pr_id, customer_request_id: pr.customer_request_id ?? null, rounds, initial_lines: initial, rework_lines: rework, rework_yield: ratio(initial, initial + rework), observed_lead_hours: ((last.change_requested_at ? Date.parse(last.change_requested_at) : Date.parse(last.review_requested_at)) - first) / 3600000};
  });
  const total = aggregate(result);
  return {version: 1, prs: result, areas: [...areas.values()].sort((a,b) => b.rebuild_cost_lines - a.rebuild_cost_lines || a.area.localeCompare(b.area)), customer_link: {linked: aggregate(result.filter(x => x.customer_request_id !== null)), unlinked: aggregate(result.filter(x => x.customer_request_id === null))}, rolled_rework_yield: total.rolled_rework_yield};
}
export function main() {
  const args = process.argv.slice(2), opts = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]; if (['--help','--demo','--json'].includes(arg)) { opts[arg] = true; continue; }
    if (!['--repo','--events','--codeowners','--format','--out'].includes(arg) || !args[i+1] || args[i+1].startsWith('--')) fail(`Invalid option: ${arg}`);
    opts[arg] = args[++i];
  }
  if (opts['--help']) { process.stdout.write(usage); return; }
  if (opts['--json'] && opts['--format'] && opts['--format'] !== 'json') fail('--json conflicts with --format');
  const format = opts['--format'] ?? 'json'; if (!['json','html'].includes(format)) fail('Invalid format');
  let report;
  if (opts['--demo']) { if (opts['--repo'] || opts['--events'] || opts['--codeowners']) fail('--demo cannot be combined with inputs'); report = readJson(resolve(here, '../fixtures/golden.json')); }
  else { if (!opts['--repo'] || !opts['--events']) fail('--repo and --events are required'); report = buildReport(opts['--repo'], readJson(opts['--events']), opts['--codeowners'] ? readJson(opts['--codeowners']) : {}); }
  const json = JSON.stringify(report, null, 2);
  const output = format === 'json' ? json + '\n' : readFileSync(resolve(here, '../ui/index.html'), 'utf8').replace('/* EMBED_REPORT */', `window.EMBEDDED_REPORT = ${json.replace(/</g, '\\u003c')};`);
  if (opts['--out']) writeFileSync(opts['--out'], output); else process.stdout.write(output);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { main(); } catch (e) { console.error(`review-round-delta: ${e.message}`); process.exitCode = 2; } }
