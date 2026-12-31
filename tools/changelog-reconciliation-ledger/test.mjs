import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import './core.js';
const dir = dirname(fileURLToPath(import.meta.url));
const fixture = name => readFileSync(join(dir, 'fixtures', name), 'utf8');
const run = (...args) => spawnSync(process.execPath, [join(dir, 'bin/ccl.mjs'), ...args], { encoding: 'utf8' });
const log = fixture('git-log.txt'), changelog = fixture('CHANGELOG.md');

test('fixture reconciles exactly and ignores author information', () => {
  const report = CCL.reconcile(log.replace('Date:', 'Author: Private Person <private@example.test>\nDate:'), changelog);
  assert.deepEqual(report, JSON.parse(fixture('expected.json')));
  assert.doesNotMatch(JSON.stringify(report), /author|private|email/i);
});
test('window, bucket boundaries, phantom and unreleased inventory', () => {
  const shorter = CCL.reconcile(log, changelog, 6);
  assert.equal(shorter.buckets[0].churn, 0);
  assert.equal(shorter.buckets[0].surviving, 1);
  const later = log.replace('2026-02-05T12:00:00Z', '2026-02-11T12:00:00Z');
  const report = CCL.reconcile(later, changelog);
  assert.equal(report.buckets[1].phantom, 2);
  assert.equal(report.buckets[2].release, 'Unreleased');
  assert.equal(report.buckets[2].unclaimed, 1);
});
test('same-file rework is strictly later, inclusive at window boundary and one churn per claim', () => {
  const base = `commit aaaaaaa\nDate: 2026-01-01T00:00:00Z\n\n    Feature (#1)\n\n1\t0\ta.js\n`;
  const fix = `commit bbbbbbb\nDate: 2026-01-15T00:00:00Z\n\n    Fix it\n\n1\t0\ta.js\n`;
  const cl = '## v1 - 2026-01-01\n- Feature (#1)\n## v2 - 2026-01-20\n';
  assert.equal(CCL.reconcile(base + fix, cl).buckets[0].churn, 1);
  assert.equal(CCL.reconcile(base + fix.replace('a.js', 'b.js'), cl).buckets[0].churn, 0);
  assert.equal(CCL.reconcile(base + fix.replace('2026-01-15', '2026-01-01'), cl).buckets[0].churn, 0);
});
test('CLI is deterministic, formats output, and rejects bad input', () => {
  const a = run('--demo', '--json'), b = run('--demo', '--json');
  assert.equal(a.status, 0); assert.equal(a.stdout, b.stdout);
  assert.deepEqual(JSON.parse(a.stdout), JSON.parse(fixture('expected.json')));
  assert.match(run('--help').stdout, /Usage:/);
  assert.match(run('--demo', '--format', 'md').stdout, /\| Release \|/);
  assert.notEqual(run('--demo', '--window-days', '-1').status, 0);
  assert.notEqual(run('--demo', '--format', 'bad').status, 0);
  const temp = mkdtempSync(join(tmpdir(), 'ccl-'));
  try { const out = join(temp, 'report.html'); assert.equal(run('--demo', '--format', 'html', '--out', out).status, 0); const html = readFileSync(out, 'utf8'); assert.match(html, /<table>/); assert.doesNotMatch(html, /https?:\/\//i); }
  finally { rmSync(temp, { recursive: true, force: true }); }
});
test('standalone UI embeds current engine and has no external URLs', () => {
  const ui = readFileSync(join(dir, 'index.html'), 'utf8');
  assert.ok(ui.includes(readFileSync(join(dir, 'core.js'), 'utf8')));
  assert.doesNotMatch(ui, /https?:\/\//i);
  assert.match(ui, /type="file"/);
});
