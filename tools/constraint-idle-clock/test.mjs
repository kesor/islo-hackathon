import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import './src/engine.js';
const report = globalThis.ConstraintIdleClock.report;
const fixture = name => readFileSync(new URL(`fixtures/${name}.jsonl`, import.meta.url), 'utf8');
const cli = new URL('cli.mjs', import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
test('steady, hold, mixed and empty fixtures', () => {
  const steady = report(fixture('steady')); assert.equal(steady.idle_hours, 0); assert.equal(steady.idle_share, 0);
  const hold = report(fixture('author-hold')); assert.equal(hold.idle_hours, 3); assert.equal(hold.starved_hours_by_cause.author_hold, 3); assert.equal(hold.starved_hours_by_cause.not_ready, 0);
  const mix = report(fixture('untraced-mix')); assert.equal(mix.starved_hours_linked, 2); assert.equal(mix.starved_hours_untraced, 1); assert.equal(mix.starved_hours_linked + mix.starved_hours_untraced, mix.idle_hours);
  const empty = report(fixture('empty')); assert.equal(empty.idle_share, null); assert.equal(empty.pacing_recoverable_share, null);
});
test('overlap, ties, pre-window state and weekly split', () => {
  const data = [
    {pr_id: 1, event:'reopened_for_rework', at:'2026-01-04T22:00:00Z'},
    {pr_id: 2, event:'ready_for_review', at:'2026-01-04T23:00:00Z'},
    {pr_id: 3, event:'review_requested', at:'2026-01-05T01:00:00Z'},
    {pr_id: 3, event:'first_human_action', at:'2026-01-05T02:00:00Z'},
    {pr_id: 3, event:'approved', at:'2026-01-05T03:00:00Z'},
    {pr_id: 2, event:'review_requested', at:'2026-01-05T03:00:00Z'},
    {pr_id: 2, event:'merged', at:'2026-01-05T04:00:00Z'}
  ].map(x => JSON.stringify(x)).join('\n');
  const r = report(data, {from:'2026-01-05', to:'2026-01-06'});
  assert.equal(r.starved_hours_by_cause.author_hold, 1); assert.equal(r.starved_hours_by_cause.not_ready, 20); assert.equal(r.busy_hours, 3); assert.equal(r.weekly.length, 1);
  const split = report(data); assert.equal(split.weekly.length, 2); assert.equal(split.weekly[0].author_hold, 1); assert.equal(split.weekly[1].author_hold, 1);
});
test('CLI deterministic and ignores identities', () => {
  const a = run('--demo'), b = run('--demo'); assert.equal(a.status, 0); assert.equal(a.stdout, b.stdout); assert.doesNotMatch(a.stdout, /reviewer|"author"/i);
  const dir = mkdtempSync(join(tmpdir(), 'idle-clock-')); const path = join(dir, 'input.jsonl');
  writeFileSync(path, '{"pr_id":1,"event":"ready_for_review","at":"2026-01-01T00:00:00Z","author":"secret","reviewer":"secret"}\n');
  assert.doesNotMatch(run('--events', path).stdout, /secret|"author"|"reviewer"/);
  writeFileSync(path, '{}\nnot json\n'); const bad = run('--events', path); assert.equal(bad.status, 2); assert.match(bad.stderr, /Line 1/);
  writeFileSync(path, fixture('steady') + 'not json\n'); const malformed = run('--events', path); assert.equal(malformed.status, 2); assert.match(malformed.stderr, /Line 3/);
  assert.equal(run('--events', '/missing/file').status, 2); assert.equal(run('--bad').status, 2); assert.equal(run('--help').status, 0);
});
test('HTML export is self-contained and embeds the report', () => {
  const html = run('--demo', '--format', 'html'); assert.equal(html.status, 0); assert.match(html.stdout, /const embedded = \{/); assert.doesNotMatch(html.stdout, /<script\s+src=/);
});
