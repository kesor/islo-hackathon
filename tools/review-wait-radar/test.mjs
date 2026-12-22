import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {analyzeReviewQueue, modelQueue} from './metrics.mjs';

const base = Date.parse('2026-01-05T00:00:00Z');
const at = hour => new Date(base + hour * 3_600_000).toISOString();
const event = (hour, type, actor = 'human') => ({type, actor, at: at(hour)});
const request = hour => event(hour, 'review_requested', 'author');
const action = hour => event(hour, 'comment');
const approval = hour => event(hour, 'approved');
const dataset = (prs = []) => ({queue: 'Example review queue', window: {start: at(0), end: at(24)}, prs});
const distribution = (count, medianHours, p90Hours) => ({count, medianHours, p90Hours});
const fraction = (numerator, denominator) =>
  ({numerator, denominator, share: denominator ? numerator / denominator : null});

const tool = new URL('./', import.meta.url);
const path = name => fileURLToPath(new URL(name, tool));
const read = name => readFile(new URL(name, tool), 'utf8');
const run = (args, input) =>
  spawnSync(process.execPath, [path('cli.mjs'), ...args], {encoding: 'utf8', input});

test('splits the timeline at the first eligible action and preserves first-round yield', () => {
  const input = dataset([
    {id: 1, events: [
      event(4, 'approved', 'bot'), approval(12), request(1), event(2, 'comment', 'author'),
      event(3, 'comment', 'unknown'), action(0.5), event(6, 'review_comment'), request(8),
      event(9, 'changes_requested'), event(10, 'synchronized', 'author'), event(15, 'changes_requested'),
    ]},
    {id: 2, events: [request(3), approval(5)]},
    {id: 3, events: [request(4), event(7, 'reviewed'), approval(8)]},
  ]);
  const snapshot = structuredClone(input);
  const report = analyzeReviewQueue(input);
  assert.deepEqual(input, snapshot);
  assert.deepEqual(report.t1, distribution(3, 3, 4.6));
  assert.deepEqual(report.t2, distribution(3, 1, 5));
  assert.deepEqual(report.rolledThroughputYield, fraction(2, 3));
  assert.deepEqual(report.approvedMean, {t1Hours: 10 / 3, t2Hours: 7 / 3, totalHours: 10 / 3 + 7 / 3});
});

test('ignores approvals before request, honors tie order, and stops at first closure or approval', () => {
  const report = analyzeReviewQueue(dataset([
    {id: 1, events: [approval(1), request(1), event(2, 'approved', 'author'), approval(8)]},
    {id: 2, events: [request(2), approval(2), event(2, 'changes_requested')]},
    {id: 3, closedAt: at(4), events: [request(3), approval(7)]},
    {id: 4, closedAt: at(8), events: [request(7), approval(8)]},
    {id: 5, events: [action(1), approval(2)]},
  ]));
  const {count, medianHours, p90Hours} = report.t1;
  assert.equal(count, 3);
  assert.equal(medianHours, 1);
  assert.ok(Math.abs(p90Hours - 5.8) < 1e-9);
  assert.deepEqual(report.t2, distribution(3, 0, 0));
  assert.deepEqual(report.rolledThroughputYield, fraction(3, 3));
  assert.equal(report.cohort.closedBeforeAction, 1);
  assert.equal(report.cohort.requests, 4);
});

test('uses known sizes in the request cohort and counts a strict >200 LOC heavy tail', () => {
  const report = analyzeReviewQueue(dataset([
    {id: 1, additions: 150, deletions: 50, events: [request(2)]},
    {id: 2, additions: 160, deletions: 41, events: [request(4)]},
    {id: 3, additions: 0, deletions: 0, events: [request(8)]},
    {id: 4, additions: null, deletions: null, events: [request(10)]},
    {id: 5, additions: 900, deletions: 0, events: [request(-1)]},
    {id: 6, additions: 900, deletions: 0, events: [request(24)]},
  ]));
  assert.deepEqual(report.heavyTail, fraction(1, 3));
  assert.deepEqual(report.rolledThroughputYield, fraction(0, 0));
  assert.deepEqual(report.t1, distribution(0, null, null));
  assert.equal(report.littleLaw.fullReview.impliedWaitHours, null);
  assert.equal(report.littleLaw.fullReview.observedDepartureHours, null);
  assert.equal(report.littleLaw.fullReview.averageWip, (24 + 22 + 20 + 16 + 14) / 24);
});

test('integrates stage WIP over the window and accounts for carry-in, closure, and the exclusive end', () => {
  const report = analyzeReviewQueue(dataset([
    {id: 1, events: [request(-4), action(2), approval(8)]},
    {id: 2, closedAt: at(20), events: [request(4), action(10)]},
    {id: 3, events: [request(12)]},
    {id: 4, events: [request(16), action(17), approval(24)]},
    {id: 5, events: [request(24), action(25)]},
  ]));
  assert.deepEqual(report.cohort, {
    requests: 3, openBeforeAction: 1, openAfterAction: 1, closedBeforeAction: 0, closedAfterAction: 1,
  });
  assert.deepEqual(report.t1, distribution(2, 3.5, 5.5));
  assert.deepEqual(report.t2, distribution(0, null, null));
  assert.deepEqual(report.approvedMean, {t1Hours: null, t2Hours: null, totalHours: null});
  assert.deepEqual(report.littleLaw, {
    awaitingAction: {
      arrivals: 3, departures: 3, carryIn: 1, carryOut: 1, averageWip: 21 / 24,
      departuresPerDay: 3, impliedWaitHours: 7, observedDepartureHours: 13 / 3,
    },
    inReview: {
      arrivals: 3, departures: 2, carryIn: 0, carryOut: 1, averageWip: 23 / 24,
      departuresPerDay: 2, impliedWaitHours: 11.5, observedDepartureHours: 8,
    },
    fullReview: {
      arrivals: 3, departures: 2, carryIn: 1, carryOut: 2, averageWip: 44 / 24,
      departuresPerDay: 2, impliedWaitHours: 22, observedDepartureHours: 14,
    },
  });
  for (const stage of Object.values(report.littleLaw)) {
    assert.equal(stage.carryIn + stage.arrivals - stage.departures, stage.carryOut);
  }
});

test('represents empty queues, zero-duration stages, and time zone offsets', () => {
  const empty = analyzeReviewQueue(dataset());
  assert.deepEqual(empty.t1, distribution(0, null, null));
  assert.deepEqual(empty.t2, distribution(0, null, null));
  assert.equal(empty.littleLaw.fullReview.averageWip, 0);
  assert.equal(empty.littleLaw.fullReview.impliedWaitHours, null);

  const report = analyzeReviewQueue(dataset([
    {id: 1, events: [{...request(0), at: '2026-01-05T02:00:00+02:00'}, approval(0)]},
    {id: 2, events: [request(-2), approval(0)]},
    {id: 3, events: [request(-2)], closedAt: at(0)},
  ]));
  assert.deepEqual(report.t1, distribution(1, 0, 0));
  assert.deepEqual(report.t2, distribution(1, 0, 0));
  assert.equal(report.littleLaw.fullReview.carryIn, 2);
  assert.equal(report.littleLaw.fullReview.departures, 3);
  assert.equal(report.littleLaw.fullReview.averageWip, 0);
  assert.equal(report.littleLaw.fullReview.impliedWaitHours, 0);
  assert.equal(report.littleLaw.fullReview.observedDepartureHours, 4 / 3);
});

test('validates inputs with field paths and keeps actor identities out of results', () => {
  assert.throws(() => analyzeReviewQueue([]), /window object and a prs array/);
  assert.throws(() => analyzeReviewQueue({...dataset(), window: {start: at(24), end: at(24)}}), /window.end must be later/);
  for (const value of ['2026-02-30T00:00:00Z', '2026-01-05T00:00:00', '2026-01-05T24:00:00Z']) {
    assert.throws(() => analyzeReviewQueue({...dataset(), window: {start: value, end: at(24)}}), /window.start must be an ISO/);
  }
  assert.throws(() => analyzeReviewQueue(dataset([{id: 1, events: [], additions: 2}])), /provide both additions and deletions/);
  assert.throws(() => analyzeReviewQueue(dataset([{id: 1, events: []}, {id: '1', events: []}])), /prs\[1\].id must be unique/);
  assert.throws(() => analyzeReviewQueue(dataset([{id: 1, events: [event(0, 'comment', 'private-login')]}])),
    error => /prs\[0\].events\[0\].actor/.test(error.message) && !error.message.includes('private-login'));

  const report = analyzeReviewQueue(dataset([
    {id: 'private-pr', title: 'private-title', events: [request(1), {...approval(2), login: 'private-login'}]},
  ]));
  assert.doesNotMatch(JSON.stringify(report), /private-/);
});

test('models the queue utilisation cliff and capacity at zero load, near saturation, and beyond', () => {
  assert.deepEqual(modelQueue(0, 0.75), {waitHours: 0, arrivalsPerHour: 0, capacityPerHour: 4 / 3});
  assert.equal(modelQueue(0.75, 2).waitHours, 6);
  assert.ok(modelQueue(0.99, 1).waitHours > 98);
  assert.equal(modelQueue(1, 1).waitHours, null);
  assert.equal(modelQueue(1.1, 1).arrivalsPerHour, 1.1);
  assert.equal(modelQueue(1.1, 1).waitHours, null);
  assert.throws(() => modelQueue(0.5, 0), /positive service time/);
});

test('CLI demo compares both fixtures with the expected queue-level results', () => {
  const runDemo = run(['--demo']);
  assert.equal(runDemo.status, 0, runDemo.stderr);
  assert.match(runDemo.stdout, /Overloaded review queue/);
  assert.match(runDemo.stdout, /Paced review queue/);
  assert.match(runDemo.stdout, /Little's Law/);
  assert.match(runDemo.stdout, /Rolled Throughput Yield/);
  const asJson = run(['--demo', '--json']);
  assert.equal(asJson.status, 0, asJson.stderr);
  const [before, after] = JSON.parse(asJson.stdout);
  assert.deepEqual(before.t1, distribution(11, 47, 53));
  assert.deepEqual(after.t1, distribution(11, 1, 2));
  assert.deepEqual(before.t2, distribution(9, 19, 50.4));
  assert.deepEqual(after.t2, distribution(11, 1, 3));
  assert.deepEqual(before.heavyTail, fraction(5, 13));
  assert.deepEqual(after.heavyTail, fraction(1, 12));
  assert.deepEqual(before.rolledThroughputYield, fraction(5, 9));
  assert.deepEqual(after.rolledThroughputYield, fraction(9, 11));
  assert.ok(before.approvedMean.totalHours > after.approvedMean.totalHours);
  assert.ok(before.littleLaw.awaitingAction.averageWip > after.littleLaw.awaitingAction.averageWip);
});

test('CLI reads files and stdin, documents its flags, and returns an error for invalid input', async () => {
  const fromFile = run(['--input', path('fixtures/after.json'), '--json']);
  assert.equal(fromFile.status, 0, fromFile.stderr);
  assert.deepEqual(JSON.parse(fromFile.stdout), analyzeReviewQueue(JSON.parse(await read('fixtures/after.json'))));
  const fromStdin = run(['--input', '-', '--json'], JSON.stringify(dataset()));
  assert.equal(fromStdin.status, 0, fromStdin.stderr);
  assert.deepEqual(JSON.parse(fromStdin.stdout), analyzeReviewQueue(dataset()));
  assert.match(run(['--help']).stdout, /--demo \| --input/);
  for (const [args, input, message] of [
    [['--input', '-'], '{broken', /stdin contains invalid JSON/],
    [['--input'], undefined, /requires a path/],
    [['--demo', '--input', '-'], undefined, /Choose one/],
    [['--unknown'], undefined, /Unknown option/],
  ]) {
    const invalid = run(args, input);
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, '');
    assert.match(invalid.stderr, message);
  }
});

test('the offline HTML embeds runnable copies of the shared calculations and demo fixtures', async () => {
  const [html, core, before, after] = await Promise.all(
    ['index.html', 'metrics.mjs', 'fixtures/before.json', 'fixtures/after.json'].map(read),
  );
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const embedded = script.match(/\/\/ BEGIN SHARED METRICS\n([\s\S]*?)\n\/\/ END SHARED METRICS/)[1];
  const timelines = html.match(/<script type="application\/json" id="demo-timelines">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Script(script));
  assert.equal(embedded, core.split('\nexport {')[0].trim());
  assert.deepEqual(JSON.parse(timelines), [JSON.parse(before), JSON.parse(after)]);
  assert.doesNotMatch(html, /<(script|link)\b[^>]*\b(?:src|href)=/i);
});
