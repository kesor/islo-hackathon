import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {analyze, formatText} from './freeze-thaw-churn.mjs';
const fixture = JSON.parse(await readFile(new URL('./fixtures/sample-freeze.json', import.meta.url)));
const cli = new URL('./cli.mjs', import.meta.url).pathname;
const direct = new URL('./freeze-thaw-churn.mjs', import.meta.url).pathname;
test('sample outcomes and rope', () => {
  const r = analyze(fixture);
  assert.deepEqual([r.frozen,r.thawed,r.value,r.wasted,r.starts,r.approvals,r.ratio], [4,3,1,2,3,4,.75]);
  assert.equal(r.streams.find(s => s.key === 'F4').outcome, 'held');
  assert.doesNotMatch(formatText(r), /author|assignee|developer/i);
});
test('window boundaries and pending outcomes', () => {
  const d = structuredClone(fixture);
  d.streams[0].events[0].at = '2025-12-31T23:59:59Z';
  d.streams[1].closed_at = '2026-02-01T00:00:00Z';
  d.streams[4].opened_at = '2026-02-01T00:00:00Z';
  assert.equal(analyze(d).streams[0].outcome, 'held');
  assert.equal(analyze(d).streams[1].outcome, 'pending');
  assert.equal(analyze(d).starts, 2);
});
test('zero approvals and starts flags rope breach', () => {
  const d = structuredClone(fixture);
  for (const s of d.streams) s.events = s.events.filter(e => e.type !== 'approval');
  const r = analyze(d); assert.equal(r.ratio, null); assert.ok(r.flags.includes('rope_breach'));
  d.streams = d.streams.filter(s => d.freeze.keys.includes(s.key));
  assert.ok(!analyze(d).flags.includes('rope_breach'));
});
test('bad timestamps and missing frozen records are rejected', () => {
  assert.throws(() => analyze({freeze:{keys:[]}, streams:[]}), /freeze\.at/);
  const d = structuredClone(fixture); d.streams[0].events[0].at = 'bad';
  assert.throws(() => analyze(d), /events\[0\]\.at/);
  d.streams.shift(); assert.throws(() => analyze(d), /Missing frozen stream/);
});
test('CLI demo, direct entry, help and missing input', () => {
  const run = (file, ...args) => spawnSync(process.execPath, [file, ...args], {encoding:'utf8'});
  assert.equal(run(cli, '--demo').status, 0);
  const result = run(cli, '--demo', '--json'); assert.equal(result.status, 0); assert.equal(JSON.parse(result.stdout).thawed, 3);
  assert.equal(run(cli, '--help').status, 0); assert.equal(run(cli).status, 2); assert.equal(run(direct).status, 2);
});
