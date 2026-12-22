import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { analyze, estimateLeadTime } from './model.mjs';

const local = path => fileURLToPath(new URL(path, import.meta.url));
const fixture = name => JSON.parse(readFileSync(local(`./fixtures/${name}.json`), 'utf8'));
const before = fixture('before');
const after = fixture('after');
const ids = items => items.map(item => item.id);
const runCli = (args, input) => spawnSync(process.execPath, [local('./cli.mjs'), ...args], {
  encoding: 'utf8',
  input,
});

test('freezes the lowest-priority quarter of open started WIP', () => {
  const report = analyze(before);
  assert.equal(report.freeze.ratio, 0.25);
  assert.equal(report.freeze.started, 8);
  assert.equal(report.freeze.target, 2);
  assert.deepEqual(ids(report.freeze.candidates), ['EP-17', 'BR-22']);
  assert.deepEqual(ids(report.activeQueue), ['PR-57', 'PR-61', 'EP-12', 'PR-64', 'PR-68', 'BR-19']);
  assert.equal(report.flow.projectedWip, 6);
});

test('priority uses artifact readiness, then oldest first, then a deterministic ID tie-break', () => {
  const upstream = (id, openedAt, evidence) => ({
    id, title: id, kind: 'branch', stage: 'upstream', openedAt, ...evidence,
  });
  const customer = { ref: 'SUP-1', demand: 'failure' };
  const verification = { ref: 'ci/1', status: 'passed' };
  const old = '2026-11-01T00:00:00Z';
  const recent = '2026-11-30T00:00:00Z';
  const items = [
    upstream('full', recent, { customer, verification }),
    upstream('same-B', old, { customer, verification: { ...verification, status: 'failed' } }),
    upstream('no-customer', old, { verification }),
    upstream('same-A', old, { customer }),
    upstream('younger', recent, { customer }),
    upstream('none', old),
  ];
  const expected = ['full', 'same-A', 'same-B', 'younger', 'no-customer', 'none'];
  const options = { freezeRatio: 0 };
  assert.deepEqual(ids(analyze({ ...before, items }, options).activeQueue), expected);
  assert.deepEqual(ids(analyze({ ...before, items: items.toReversed() }, options).activeQueue), expected);
});

test('a freeze target is rounded and the review and validation queues are protected', () => {
  const small = { ...before, items: before.items.filter(item => ['BR-22', 'EP-17'].includes(item.id)) };
  assert.equal(analyze(small).freeze.target, 1);
  assert.deepEqual(analyze(before, { freezeRatio: 0 }).freeze.candidates, []);

  const report = analyze(before, { freezeRatio: 1 });
  assert.equal(report.freeze.target, 8);
  assert.equal(report.freeze.candidates.length, 4);
  assert.equal(report.freeze.unfilled, 4);
  assert.ok(report.activeQueue.every(item => ['review', 'validation'].includes(item.stage)));
});

test('applying the same freeze twice preserves the remaining active queue', () => {
  const plan = analyze(before);
  const frozen = new Set(ids(plan.freeze.candidates));
  const items = before.items.map(item => frozen.has(item.id) ? { ...item, stage: 'frozen' } : item);
  const rerun = analyze({ ...before, items });
  assert.equal(rerun.freeze.target, plan.freeze.target);
  assert.deepEqual(rerun.freeze.candidates, []);
  assert.deepEqual(new Set(ids(rerun.freeze.alreadyFrozen)), frozen);
  assert.deepEqual(rerun.activeQueue, plan.activeQueue);
  assert.deepEqual(rerun.constraint.current, plan.constraint.afterFreeze);
});

test('a full buffer holds and a departure opens one release slot for full-kit backlog', () => {
  const { constraint } = analyze(before);
  assert.equal(constraint.current.signal, 'HOLD');
  assert.equal(constraint.current.atConstraint, 3);
  assert.equal(constraint.current.inbound, 4);
  assert.equal(constraint.afterFreeze.committed, 5);
  assert.equal(constraint.afterFreeze.signal, 'HOLD');

  const items = before.items.map(item => item.id === 'PR-61' ? { ...item, stage: 'validation' } : item);
  const released = analyze({ ...before, items }).constraint.afterFreeze;
  assert.equal(released.signal, 'RELEASE 1');
  assert.deepEqual(ids(released.candidates), ['EP-21']);
  const moved = items.map(item => item.id === 'EP-21' ? { ...item, stage: 'upstream' } : item);
  const next = analyze({ ...before, items: moved }, { freezeRatio: 0.25 });
  assert.equal(next.constraint.afterFreeze.signal, 'HOLD');
});

test('conditional release is distinct from the signal for the current snapshot', () => {
  const { constraint } = analyze(before, { bufferSize: 6 });
  assert.equal(constraint.current.signal, 'HOLD');
  assert.equal(constraint.afterFreeze.signal, 'RELEASE 1');
  assert.deepEqual(ids(constraint.afterFreeze.candidates), ['EP-21']);
});

test('release is bounded by the buffer target and the prepared backlog', () => {
  const defaultSignal = analyze(after).constraint.current;
  assert.equal(defaultSignal.signal, 'RELEASE 2');
  assert.deepEqual(ids(defaultSignal.candidates), ['EP-21', 'BR-26']);
  assert.equal(analyze(after, { bufferSize: 4 }).constraint.current.signal, 'RELEASE 1');
  assert.equal(analyze(after, { bufferSize: 0 }).constraint.current.signal, 'HOLD');
  const large = analyze(after, { bufferSize: 9 }).constraint.current;
  assert.equal(large.freeSlots, 6);
  assert.equal(large.count, 2);

  const items = after.items.filter(item => !defaultSignal.candidates.some(ready => ready.id === item.id));
  const empty = analyze({ ...after, items }).constraint.current;
  assert.equal(empty.signal, 'HOLD');
  assert.equal(empty.reason, 'No full-kit backlog');
});

test('review is inbound and protected when customer validation is the constraint', () => {
  const snapshot = { ...before, constraint: { stage: 'validation', bufferSize: 7 } };
  const { constraint, freeze } = analyze(snapshot);
  assert.equal(constraint.current.atConstraint, 1);
  assert.equal(constraint.current.inbound, 7);
  assert.equal(constraint.current.signal, 'HOLD');
  assert.equal(constraint.afterFreeze.inbound, 5);
  assert.equal(constraint.afterFreeze.signal, 'RELEASE 1');
  assert.ok(freeze.candidates.every(item => item.stage === 'upstream'));
});

test('Little’s Law compares WIP at a fixed rate and distinguishes demand classes', () => {
  const a = analyze(before).flow;
  const b = analyze(after).flow;
  assert.equal(a.currentLeadDays, 14);
  assert.equal(a.projectedLeadDays, 10.5);
  assert.equal(b.currentLeadDays, 7);
  assert.deepEqual(a.delivered, { value: 4, failure: 3, unclassified: 1 });
  assert.deepEqual(b.delivered, { value: 7, failure: 3, unclassified: 0 });
  assert.equal(estimateLeadTime(6, 2), 3);
  assert.equal(estimateLeadTime(0, 2), 0);
  assert.equal(estimateLeadTime(6, 0), null);
});

test('empty WIP and zero deliveries produce a valid HOLD with no lead-time estimate', () => {
  const flow = { windowDays: 14, constraintCompleted: 0, delivered: { value: 0, failure: 0, unclassified: 0 } };
  const report = analyze({ ...before, items: [], flow });
  assert.equal(report.freeze.started, 0);
  assert.equal(report.constraint.current.signal, 'HOLD');
  assert.equal(report.flow.currentLeadDays, null);
  assert.equal(report.flow.projectedLeadDays, null);
});

test('malformed data and unsafe options give actionable errors', () => {
  assert.throws(() => analyze(before, { freezeRatio: 1.01 }), /freezeRatio/);
  assert.throws(() => analyze(before, { bufferSize: 1.25 }), /bufferSize/);
  assert.throws(() => analyze({ ...before, asOf: '2026-02-30T09:00:00Z' }), /asOf.*valid UTC/);
  assert.throws(() => analyze({ ...before, items: [...before.items, before.items[0]] }), /Duplicate item id/);
  assert.throws(() => analyze({ ...before, items: [{ ...before.items[0], stage: 'coding' }] }), /items\[0\]\.stage/);
  assert.throws(() => analyze({ ...before, items: [{ ...before.items[0], openedAt: after.asOf }] }), /openedAt is after asOf/);
  assert.throws(() => analyze({ ...before, flow: { ...before.flow, windowDays: 0 } }), /windowDays/);
});

test('CLI demo text and JSON match the engine and work without an explicit input', () => {
  const demo = runCli(['--demo']);
  assert.equal(demo.status, 0, demo.stderr);
  assert.match(demo.stdout, /Freeze candidates.*\(2\)/);
  assert.match(demo.stdout, /Rope now.*HOLD/);
  assert.match(demo.stdout, /Rope now.*RELEASE 2/);
  const json = runCli(['--json']);
  assert.equal(json.status, 0, json.stderr);
  assert.deepEqual(JSON.parse(json.stdout), [analyze(before), analyze(after)]);
});

test('CLI accepts a file or stdin and applies both numeric overrides', () => {
  const options = ['--json', '--freeze-ratio', '0.5', '--buffer-size', '6'];
  const expected = analyze(before, { freezeRatio: 0.5, bufferSize: 6 });
  for (const result of [
    runCli([local('./fixtures/before.json'), ...options]),
    runCli(['-', ...options], JSON.stringify(before)),
  ]) {
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), expected);
  }
});

test('CLI help succeeds and errors do not pollute stdout', () => {
  const help = runCli(['--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--demo[\s\S]*--json[\s\S]*--freeze-ratio[\s\S]*--buffer-size/);
  for (const [args, input, diagnostic] of [
    [['--json', '--freeze-ratio', 'twenty-five'], undefined, /freezeRatio/],
    [['--demo', '--buffer-size', '1.5'], undefined, /bufferSize/],
    [['--demo', local('./fixtures/before.json')], undefined, /Choose --demo/],
    [['-', '--json'], '{', /Cannot read snapshot/],
    [['--bogus'], undefined, /--bogus/],
  ]) {
    const result = runCli(args, input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, diagnostic);
  }
});

test('the offline board embeds the live model and fixtures with no external resources', () => {
  const check = spawnSync(process.execPath, [local('./sync-board.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  const html = readFileSync(local('./index.html'), 'utf8');
  assert.doesNotMatch(html, /<(?:script|link)\b[^>]*(?:src|href)\s*=/i);
  const data = html.match(/<script id="dbr-data">([\s\S]+?)<\/script>/)[1];
  const ui = html.match(/<script id="dbr-ui">([\s\S]+?)<\/script>/)[1];
  assert.doesNotThrow(() => new vm.Script(ui));
  const result = vm.runInNewContext(`${data}
    JSON.stringify([analyze(demoSnapshots.before), analyze(demoSnapshots.after)]);
  `);
  assert.deepEqual(JSON.parse(result), [analyze(before), analyze(after)]);
});
