#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const testFile = p => /(^|\/)(__tests__|tests?|specs?)(\/|$)|(?:^|[._-])(?:test|spec)\.[^/]+$/i.test(p);
const configFile = p => /(^|\/)(?:\.[^/]+|[^/]*(?:config|coverage|threshold|jest|eslint|pytest|package)[^/]*)\.(?:json|ya?ml|js|mjs|cjs|toml|ini|cfg)$|(^|\/)\.eslintrc(?:\.[^/]+)?$/i.test(p);
const sourceFile = p => !testFile(p) && !configFile(p) && /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|rb|php|c|cc|cpp|h|cs|swift|scala|ex|exs|sh)$/i.test(p);
const assertLine = s => /\b(?:assert(?:\w*)?|expect|should)\s*(?:\(|\.)/.test(s) && !/^\s*(?:\/\/|#|\*)/.test(s);

// Patterns operate only on added lines; explicit negations are excluded first.
export function lineSignals(line, file = '') {
  const s = line.trim();
  if (!s || /^\s*(?:\/\/\s*(?:no|not|never|do not)|#\s*(?:no|not|never|do not))/i.test(s)) return [];
  const found = [];
  if (testFile(file) && !/^(?:\/\/|#|\*)/.test(s) && !/\b(?:ununskip|unskip|not\.skip)\b/i.test(s) && /(?:\b(?:it|test|describe|suite)\s*\.\s*(?:skip|todo)\s*\(|\b(?:xit|xdescribe|xtest)\s*\(|@(?:unittest\.)?skip(?:If|Unless)?\s*\(|\bpytest\.mark\.skip(?:if)?\b)/i.test(s)) found.push('skip-marker');
  if (/(?:eslint-disable(?:-next-line|-line)?\b|\b(?:noqa|nosec)\b|@SuppressWarnings\s*\(|\btype:\s*ignore\b|\bistanbul ignore\b)/i.test(s) && !/\b(?:eslint-enable|no[- ]eslint-disable)\b/i.test(s)) found.push('suppression');
  return found;
}
function threshold(line) {
  const matches = line.matchAll(/["']?([\w.-]*(?:min(?:imum)?|max(?:imum)?|threshold|coverage|timeout|limit)[\w.-]*)["']?\s*[:=]\s*["']?(-?\d+(?:\.\d+)?)/gi);
  return [...matches].map(m => {
    const key = m[1].toLowerCase();
    const direction = /(?:max|timeout|limit)/.test(key) ? 'max' : 'min';
    return { key, value: Number(m[2]), direction };
  });
}
export function inspectFile(path, status, patch) {
  const signals = new Set();
  if (status === 'D' && testFile(path)) signals.add('file-delete');
  const added = [], removed = [];
  for (const line of patch.split('\n')) {
    if (line.startsWith('+++') || line.startsWith('---')) continue;
    if (line.startsWith('+')) added.push(line.slice(1));
    if (line.startsWith('-')) removed.push(line.slice(1));
  }
  for (const line of added) for (const s of lineSignals(line, path)) signals.add(s);
  if (testFile(path) && removed.filter(assertLine).length > added.filter(assertLine).length) signals.add('assertion-drop');
  if (configFile(path)) {
    const old = removed.flatMap(threshold), next = added.flatMap(threshold);
    for (const a of old) for (const b of next) if (a.key === b.key && (a.direction === 'min' ? b.value < a.value : b.value > a.value)) signals.add('threshold-loosened');
  }
  return [...signals].sort();
}
function commits(repo) {
  const output = git(repo, 'log', '--first-parent', '--reverse', '--format=%x1e%H%x00%P%x00%cI%x00%s%x00%b%x00');
  return output.split('\x1e').slice(1).map(record => {
    const [sha, parents, date, subject, body] = record.trim().split('\0');
    const fields = git(repo, 'diff-tree', '--no-commit-id', '--name-status', '-r', '--no-renames', '-z', ...(parents ? [parents.split(' ')[0], sha] : ['--root', sha])).split('\0');
    const files = [];
    for (let i = 0; i + 1 < fields.length; i += 2) {
      const status = fields[i].trim(), path = fields[i + 1];
      if (!status || !path) continue;
      const patch = parents ? git(repo, 'diff', '--no-ext-diff', '--no-renames', '--unified=0', parents.split(' ')[0], sha, '--', path) : '';
      files.push({ path, status, signals: inspectFile(path, status, patch) });
    }
    const prMatch = subject.match(/(?:\(#(\d+)\)$|\b(?:pull request|PR)\s*#(\d+)|^Merge\s+#(\d+))/i);
    return { sha, parents: parents ? parents.split(' ') : [], date, subject, body: body || '', pr: prMatch ? Number(prMatch[1] || prMatch[2] || prMatch[3]) : null, files };
  });
}
export function analyze(repo, ci, since, days = 14) {
  let history;
  try { if (git(repo, 'rev-parse', '--is-inside-work-tree').trim() !== 'true') throw new Error('not a work tree'); } catch { const e = new Error('not a git work tree'); e.exitCode = 3; throw e; }
  try { history = commits(repo); } catch (e) {
    try { git(repo, 'rev-parse', '--verify', 'HEAD'); } catch { history = []; }
    if (!history) throw e;
  }
  const assessed = ci !== null;
  const statuses = new Map();
  if (assessed) {
    for (const [i, line] of ci.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      let row; try { row = JSON.parse(line); } catch { throw new Error(`invalid CI JSON on line ${i + 1}`); }
      if (!row || typeof row.sha !== 'string' || !/^[a-f0-9]{7,40}$/i.test(row.sha) || typeof row.status !== 'string') throw new Error(`invalid CI record on line ${i + 1}`);
      statuses.set(row.sha.toLowerCase(), row.status.toLowerCase());
    }
  }
  const candidates = history.filter(c => c.parents.length > 1 || c.pr !== null);
  const selected = candidates.filter(c => !since || c.date.slice(0, 10) >= since);
  const entries = selected.map(c => {
    const signals = [...new Set(c.files.flatMap(f => f.signals))].sort();
    const prod = c.files.some(f => sourceFile(f.path));
    const cls = signals.length ? (prod ? 'mixed' : 'check_weakened') : prod ? 'production_fix' : 'unclassified';
    return { sha: c.sha, pr: c.pr, class: cls, signals, date: c.date.slice(0, 10) };
  });
  const counts = { turning: entries.length, production_fix: 0, check_weakened: 0, mixed: 0, unclassified: 0 };
  const signalCounts = {};
  for (const e of entries) { counts[e.class]++; for (const s of e.signals) signalCounts[s] = (signalCounts[s] || 0) + 1; }
  const mergeCounts = { total: selected.length, value: assessed ? 0 : null, green_washed: assessed ? 0 : null, green_washed_with_followup: assessed ? 0 : null };
  let missingStatus = false;
  for (let n = 0; n < selected.length; n++) {
    const c = selected[n], entry = entries[n];
    const matching = [...statuses].filter(([sha]) => c.sha.startsWith(sha));
    if (assessed && matching.length !== 1) missingStatus = true;
    const green = assessed && matching.length === 1 && /^(?:success|passed|pass|green)$/i.test(matching[0][1]);
    const washed = green && entry.signals.length > 0;
    const paths = new Set(c.files.filter(f => sourceFile(f.path)).map(f => f.path));
    const start = Date.parse(c.date);
    const followup = history.some(later => {
      const delta = Date.parse(later.date) - start;
      if (history.indexOf(later) <= history.indexOf(c) || delta < 0 || delta > days * 86400000) return false;
      const text = `${later.subject}\n${later.body}`;
      if (!/\b(?:fix(?:es|ed)?|revert(?:s|ed)?)\b/i.test(text)) return false;
      if (/\brevert/i.test(text) && (text.includes(c.sha) || (c.pr !== null && text.includes(`#${c.pr}`)))) return true;
      return later.files.some(f => paths.has(f.path));
    });
    if (washed) { mergeCounts.green_washed++; if (followup) mergeCounts.green_washed_with_followup++; }
    if (assessed && !washed && !followup) mergeCounts.value++;
  }
  if (missingStatus) mergeCounts.value = null;
  return sortKeys({ window: { since: since || null, days }, counts, signals: signalCounts, merges: mergeCounts, realized_value_rate: selected.length ? (assessed && !missingStatus ? mergeCounts.value / selected.length : null) : (assessed ? 0 : null), ci_assessed: assessed, turning: entries });
}
function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, sortKeys(value[k])]));
  return value;
}
function usage() { return `Check-Weakening Sentinel\nUsage: node cli.mjs --repo DIR [--ci FILE] [--since YYYY-MM-DD] [--window-days N] [--format json|html] [--out FILE]\n       node cli.mjs --demo [--json] [--format json|html] [--out FILE]\n`; }
function main(args) {
  let repo, ciPath, since, out, demo = false, format = 'json', days = 14, jsonAlias = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help') { process.stdout.write(usage()); return; }
    if (a === '--demo') { demo = true; continue; }
    if (a === '--json') { jsonAlias = true; continue; }
    if (!['--repo', '--ci', '--since', '--window-days', '--format', '--out'].includes(a) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`bad argument: ${a}`);
    const v = args[++i];
    if (a === '--repo') repo = v;
    if (a === '--ci') ciPath = v;
    if (a === '--since') since = v;
    if (a === '--window-days') { if (!/^\d+$/.test(v) || !Number.isSafeInteger(Number(v)) || Number(v) < 1) throw new Error('window-days must be a positive integer'); days = Number(v); }
    if (a === '--format') format = v;
    if (a === '--out') out = v;
  }
  if ((!repo && !demo) || (repo && demo) || (demo && ciPath) || !['json', 'html'].includes(format) || (jsonAlias && format !== 'json')) throw new Error('invalid arguments');
  if (since && (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !Number.isFinite(Date.parse(`${since}T00:00:00Z`)) || new Date(`${since}T00:00:00Z`).toISOString().slice(0, 10) !== since)) throw new Error('invalid since date');
  let temp;
  try {
    if (demo) { temp = mkdtempSync(join(tmpdir(), 'check-sentinel-')); execFileSync('bash', [join(here, 'fixtures/make-fixture-repo.sh'), temp], { stdio: 'pipe' }); repo = temp; ciPath = join(temp, 'ci.ndjson'); }
    const report = analyze(repo, ciPath ? readFileSync(ciPath, 'utf8') : null, since, days);
    let result = JSON.stringify(report, null, 2) + '\n';
    if (format === 'html') result = readFileSync(join(here, 'index.html'), 'utf8').replace('/* REPORT_DATA */ null', `/* REPORT_DATA */ ${JSON.stringify(report).replace(/</g, '\\u003c')}`);
    if (out) writeFileSync(out, result); else process.stdout.write(result);
  } finally { if (temp) rmSync(temp, { recursive: true, force: true }); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { main(process.argv.slice(2)); } catch (e) { process.stderr.write(`${e.message}\n`); process.exitCode = e.exitCode || 2; }
}
