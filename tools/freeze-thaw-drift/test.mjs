import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import core from './core.js';

const sample = JSON.parse(readFileSync(new URL('./fixtures/sample.json', import.meta.url)));
const item = (id, overrides = {}) => ({ id, customer_link: null, started_at: '2026-01-01', progress: 0, lines_changed: 10, files: [], main_churn_lines: {}, ...overrides });
const snapshot = items => ({ as_of: '2026-12-31', freeze_fraction: 1, items });

test('counts churn only on touched files and selects actions by ceiling and overlap', () => {
  const result = core.evaluate(snapshot([
    item('a', { lines_changed: 200, files: ['x'], main_churn_lines: { x: 41, other: 500 } }),
    item('b', { lines_changed: 210, files: ['y'], main_churn_lines: { y: 30 } }),
    item('c', { main_churn_lines: { other: 500 } }),
  ]));
  assert.deepEqual(result.freeze_set.map(x => [x.id, x.thaw_batch_lines, x.conflict_files, x.action]), [
    ['a', 241, ['x'], 'rebase-and-split-before-freeze'], ['b', 240, ['y'], 'rebase-before-freeze'], ['c', 10, [], 'freeze-ready'],
  ]);
  assert.equal(result.frozen_thaw_batch_lines, 491);
  assert.equal(result.freeze_spiral_risk_count, 1);
});
test('orders unlinked, progress, newest, then id and keeps the rest', () => {
  const result = core.evaluate({ ...snapshot([
    item('linked', { customer_link: 'request', progress: 0 }), item('z', { progress: 0.5 }),
    item('b', { progress: 0.1, started_at: '2026-02-01' }), item('a', { progress: 0.1, started_at: '2026-02-01' }),
    item('old', { progress: 0.1, started_at: '2026-01-01' }),
  ]), freeze_fraction: 0.41 });
  assert.equal(result.freeze_target, 3);
  assert.deepEqual(result.freeze_set.map(x => x.id), ['a', 'b', 'old']);
  assert.deepEqual(result.keep_set_ids, ['z', 'linked']);
});
test('defaults to one quarter and handles empty snapshots', () => {
  assert.equal(core.evaluate(sample).freeze_target, 2);
  const empty = core.evaluate({ as_of: '2026-12-31', items: [] });
  assert.equal(empty.ok, true); assert.equal(empty.freeze_target, 0); assert.deepEqual(empty.freeze_set, []); assert.deepEqual(empty.keep_set_ids, []);
});
test('rejects person fields at snapshot and item levels', () => {
  for (const key of ['author', 'assignee', 'owner', 'reviewer', 'user', 'login']) {
    assert.equal(core.evaluate({ ...snapshot([]), [key]: 'x' }).ok, false);
    assert.equal(core.evaluate(snapshot([item('x', { [key]: 'x' })])).ok, false);
  }
});
test('rejects malformed data and duplicate ids', () => {
  for (const bad of [{}, snapshot([item('x'), item('x')]), snapshot([item('x', { progress: 2 })]), snapshot([item('x', { files: ['a', 'a'] })]), snapshot([item('x', { lines_changed: -1 })])]) assert.equal(core.evaluate(bad).ok, false);
});
test('CLI demo and legacy entrypoint produce JSON', () => {
  for (const entry of ['cli.mjs', 'freeze-thaw-drift.mjs']) {
    const run = spawnSync(process.execPath, [new URL(entry, import.meta.url).pathname, '--demo', '--json'], { encoding: 'utf8' });
    assert.equal(run.status, 0); assert.equal(JSON.parse(run.stdout).freeze_target, 2);
  }
});
test('CLI reports usage and validation errors with specified exit codes', () => {
  const cli = new URL('./cli.mjs', import.meta.url).pathname;
  assert.equal(spawnSync(process.execPath, [cli], { encoding: 'utf8' }).status, 2);
  assert.equal(spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' }).status, 0);
  const run = spawnSync(process.execPath, [cli, '/does/not/exist'], { encoding: 'utf8' });
  assert.equal(run.status, 1); assert.equal(JSON.parse(run.stdout).ok, false);
});
