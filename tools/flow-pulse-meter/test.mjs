/* Flow Pulse Meter — node --test suite.
 *
 *   node --test tools/flow-pulse-meter/test.mjs
 *
 * Covers: percentile math, Little's Law identity, stage decomposition,
 * bottleneck classification, failure demand, normalisation and privacy
 * (person fields never reach output), edge cases, CLI contract, fixture
 * integrity, and the embedded browser UI (booted against a tiny DOM stub).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SCHEMA,
  CRT_NODES,
  STAGE_PRIORITY,
  InputError,
  percentile,
  round1,
  round2,
  fmtHours,
  fmtNum,
  fmtPct,
  fmtSigned,
  truncTitle,
  parseTimestamp,
  normalizeDataset,
  normalizePr,
  analyzePr,
  buildReport,
  compareReports,
  renderHuman,
  renderComparisonHuman,
  renderMarkdown,
} from './core.mjs';
import { buildIndexHtml, stripCoreForBrowser } from './build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, 'cli.mjs');
const CORE_PATH = path.join(HERE, 'core.mjs');
const CLI_PATH = path.join(HERE, 'cli.mjs');
const HTML_PATH = path.join(HERE, 'index.html');
const README_PATH = path.join(HERE, 'README.md');
const BEFORE_PATH = path.join(HERE, 'fixtures', 'before.json');
const AFTER_PATH = path.join(HERE, 'fixtures', 'after.json');

const H = 3600000;
const T0 = '2026-01-01T00:00:00.000Z';
const isoFrom = (hours, base = T0) => new Date(Date.parse(base) + Math.round(hours * H)).toISOString();

const rawBefore = JSON.parse(readFileSync(BEFORE_PATH, 'utf8'));
const rawAfter = JSON.parse(readFileSync(AFTER_PATH, 'utf8'));
const beforeReport = buildReport(rawBefore);
const afterReport = buildReport(rawAfter);
const beforeJson = JSON.stringify(beforeReport);
const afterJson = JSON.stringify(afterReport);

const htmlSource = readFileSync(HTML_PATH, 'utf8');

const SENTINELS = ['zoe.sentinel', 'max.sentinel', 'rita.sentinel', 'qa.sentinel@example.test'];

const FORBIDDEN_KEYS = new Set([
  'author', 'authors', 'author_login', 'author_name', 'reviewer', 'reviewers', 'reviewer_login',
  'reviewer_name', 'user', 'users', 'login', 'logins', 'email', 'emails', 'email_address', 'actor',
  'actors', 'assignee', 'assignees', 'avatar', 'avatar_url', 'committer', 'merged_by', 'created_by',
  'updated_by', 'owner', 'owners', 'requested_reviewers', 'leaderboard', 'ranking', 'rankings',
  'per_person', 'person_metrics', 'individual_scores', 'velocity', 'velocity_by_author',
  'reviewer_speed', 'author_velocity', 'scorecard', 'person', 'people',
]);

const ALLOWED_PR_KEYS = new Set([
  'number', 'title', 'state', 'queue', 'draft', 'created_at', 'ready_at', 'merged_at', 'closed_at',
  'lead_time_hours', 'flow_time_hours', 'queue_wait_hours', 'open_age_hours', 'idle_hours',
  'waiting_for_first_human', 'review_rounds', 'change_requests', 'first_pass', 'stage_hours',
]);

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PERSON_WORD_RE = /\b(author|authors|reviewer|reviewers|login|logins|email|emails|e-mail)\b/i;
const LEADERBOARD_RE = /leaderboard|per[_-]?person|velocity[_-]?by|author[_-]?velocity|reviewer[_-]?speed|individual[_-]?score/i;

/* ------------------------------------------------------------- test helpers */

function collectKeys(value, out = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, out);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      out.add(key);
      collectKeys(child, out);
    }
  }
  return out;
}

function assertNoPersonKeys(value, label) {
  const keys = collectKeys(value);
  for (const key of keys) {
    assert.ok(!FORBIDDEN_KEYS.has(String(key).toLowerCase()), `${label}: forbidden key "${key}" leaked`);
  }
}

function assertNoPersonText(text, label) {
  for (const sentinel of SENTINELS) {
    assert.ok(!text.includes(sentinel), `${label}: sentinel "${sentinel}" leaked`);
  }
  assert.ok(!EMAIL_RE.test(text), `${label}: email-like string leaked`);
}

function assertClean(text, label) {
  assertNoPersonText(text, label);
  assert.ok(!LEADERBOARD_RE.test(text), `${label}: leaderboard/per-person identifier found`);
}

function mkEvent(type, hours, extra = {}) {
  return { type, at: isoFrom(hours), ...extra };
}

/* One merged PR with explicit queue wait / review cycle / merge gate. */
function mkMergedPr({
  number = 1,
  title = 'synthetic change',
  queue = 'core',
  created = 0,
  draft = 0,
  queueWait = 2,
  cycle = 1,
  gate = 1,
  changeRequests = 0,
  firstIsComment = true,
  extraEvents = [],
} = {}) {
  const ready = created + draft;
  const first = ready + queueWait;
  const events = [mkEvent('review_requested', ready, { queue })];
  if (changeRequests === 0) {
    if (firstIsComment) events.push(mkEvent('commented', first));
    events.push(mkEvent('review_submitted', first + cycle, { state: 'approved' }));
  } else {
    events.push(mkEvent('review_submitted', first, { state: 'changes_requested' }));
    events.push(mkEvent('review_submitted', first + cycle, { state: 'approved' }));
  }
  const merged = first + cycle + gate;
  events.push(mkEvent('merged', merged));
  events.push(...extraEvents);
  const mergedAt = isoFrom(merged);
  const readyAt = isoFrom(ready);
  return {
    number,
    title,
    state: 'merged',
    queue,
    draft: draft > 0,
    created_at: isoFrom(created),
    ready_for_review_at: readyAt,
    merged_at: mergedAt,
    events,
  };
}

function mkOpenWaiting({ number = 100, title = 'waiting change', queue = 'core', created = 0, ready = 0 } = {}) {
  return {
    number,
    title,
    state: 'open',
    queue,
    created_at: isoFrom(created),
    ready_for_review_at: isoFrom(ready),
    merged_at: null,
    events: [mkEvent('review_requested', ready, { queue })],
  };
}

function mkOpenDraft({ number = 200, title = 'draft change', queue = 'core', created = 0 } = {}) {
  return {
    number,
    title,
    state: 'open',
    queue,
    draft: true,
    created_at: isoFrom(created),
    ready_for_review_at: null,
    merged_at: null,
    events: [],
  };
}

function cli(args, opts = {}) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: opts.cwd || HERE,
    encoding: 'utf8',
    input: opts.input,
    timeout: 30000,
  });
  return { code: result.status, stdout: result.stdout || '', stderr: result.stderr || '' };
}

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'flow-pulse-meter-'));
function writeTemp(name, content) {
  const file = path.join(tmpDir, name);
  writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  return file;
}

/* ------------------------------------------------------------------ T01 math */

test('T01 percentile uses linear interpolation and tolerates empty input', () => {
  assert.equal(percentile([], 0.5), null);
  assert.equal(percentile(null, 0.5), null);
  assert.equal(percentile([5], 0.75), 5);
  assert.equal(percentile([5], 0), 5);
  assert.equal(percentile([2, 4, 6, 8, 10], 0.5), 6);
  assert.equal(percentile([2, 4, 6, 8, 10], 0.75), 8);
  assert.ok(Math.abs(percentile([2, 4, 6, 8, 10], 0.9) - 9.2) < 1e-9);
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(percentile([1, 2, 3, 4], 0.25), 1.75);
  const source = [4, 1, 3, 2];
  percentile(source, 0.5);
  assert.deepEqual(source, [4, 1, 3, 2], 'percentile must not mutate its input');
  assert.equal(percentile([1, 2, 3, NaN, Infinity], 1), 3);
});

test('T01 formatting helpers stay deterministic and null-safe', () => {
  assert.equal(round1(1.24), 1.2);
  assert.equal(round1(1.25), 1.3);
  assert.equal(round2(1.005), 1.01);
  assert.ok(Object.is(round1(-0.0001), 0));
  assert.equal(round1(null), null);
  assert.equal(fmtHours(null), '—');
  assert.equal(fmtHours(4.75), '4.8h');
  assert.equal(fmtNum(6, 2), '6.00');
  assert.equal(fmtNum(null, 2), '—');
  assert.equal(fmtPct(43.789), '43.8%');
  assert.equal(fmtSigned(12.34, 1, '%'), '+12.3%');
  assert.equal(fmtSigned(-12.34, 1, '%'), '-12.3%');
  assert.equal(fmtSigned(0, 1, '%'), '0.0%');
  assert.equal(truncTitle('short title', 40), 'short title');
  assert.equal(truncTitle('x'.repeat(80), 20).length, 20);
  assert.equal(truncTitle(null), '(untitled)');
});

test('T02 timestamp parsing accepts ISO, space-separated, date-only and epoch values', () => {
  assert.equal(parseTimestamp('2026-02-02T00:00:00Z'), Date.parse('2026-02-02T00:00:00Z'));
  assert.equal(parseTimestamp('2026-02-02 03:04:05'), Date.parse('2026-02-02T03:04:05Z'));
  assert.equal(parseTimestamp('2026-02-02'), Date.parse('2026-02-02T00:00:00Z'));
  assert.equal(parseTimestamp('2026-02-02T00:00:00+02:00'), Date.parse('2026-02-02T00:00:00+02:00'));
  const seconds = 1770000000;
  assert.equal(parseTimestamp(seconds), seconds * 1000);
  assert.equal(parseTimestamp(seconds * 1000), seconds * 1000);
  assert.equal(parseTimestamp(String(seconds)), seconds * 1000);
  assert.equal(parseTimestamp(null), null);
  assert.equal(parseTimestamp(''), null);
  assert.throws(() => parseTimestamp('not a date'), InputError);
  assert.throws(() => parseTimestamp({}), InputError);
});

/* ------------------------------------------------------- T03 normalisation */

test('T03 dataset shapes: bare array, pull_requests, prs and items are accepted', () => {
  const pr = mkMergedPr({ number: 1, queueWait: 2 });
  for (const shape of [[pr], { pull_requests: [pr] }, { prs: [pr] }, { items: [pr] }]) {
    const report = buildReport(shape);
    assert.equal(report.schema, SCHEMA);
    assert.equal(report.counts.total, 1);
    assert.equal(report.counts.merged, 1);
    assert.equal(report.queue.completed.median_hours, 2);
  }
  assert.throws(() => normalizeDataset([]), InputError);
  assert.throws(() => normalizeDataset({ pull_requests: [] }), InputError);
  assert.throws(() => normalizeDataset({ foo: 1 }), InputError);
  assert.throws(() => normalizeDataset([42]), InputError);
  assert.throws(() => normalizeDataset('nope'), InputError);
});

test('T03 dataset label keeps punctuation and strips email-like text', () => {
  const pr = mkMergedPr({ number: 1 });
  const report = buildReport({ label: 'before — gate, unbounded starts', pull_requests: [pr] });
  assert.equal(report.label, 'before — gate, unbounded starts');
  const cleaned = buildReport({ label: 'snapshot by qa.sentinel@example.test', pull_requests: [pr] });
  assert.ok(!cleaned.label.includes('@'));
  assert.ok(!cleaned.label.includes('qa.sentinel'));
  const fallback = buildReport({ pull_requests: [pr] }, { fallbackLabel: 'uploaded-file' });
  assert.equal(fallback.label, 'uploaded-file');
  const overridden = buildReport({ label: 'from file', pull_requests: [pr] }, { label: 'from flag' });
  assert.equal(overridden.label, 'from flag');
});

test('T03 queue attribution: explicit queue, event queue, label prefix, fallback', () => {
  const withQueue = normalizePr(mkMergedPr({ number: 1, queue: 'payments' }), 0, []);
  assert.equal(withQueue.queue, 'payments');

  const fromEvent = normalizePr(
    {
      number: 2,
      state: 'open',
      created_at: isoFrom(0),
      ready_for_review_at: isoFrom(0),
      events: [mkEvent('review_requested', 0, { queue: 'checkout' })],
    },
    0,
    [],
  );
  assert.equal(fromEvent.queue, 'checkout');

  const fromLabel = normalizePr(
    { number: 3, state: 'open', created_at: isoFrom(0), labels: ['priority-1', 'team:platform'] },
    0,
    [],
  );
  assert.equal(fromLabel.queue, 'platform');

  const fallback = normalizePr({ number: 4, state: 'open', created_at: isoFrom(0) }, 0, []);
  assert.equal(fallback.queue, 'unassigned');

  const sanitised = normalizePr(
    { number: 5, state: 'open', created_at: isoFrom(0), queue: 'payments by qa.sentinel@example.test' },
    0,
    [],
  );
  assert.ok(!sanitised.queue.includes('@'));
  assert.ok(!sanitised.queue.includes('qa.sentinel'));
});

/* ------------------------------------------------------------- T04 privacy */

function sentinelDataset() {
  return {
    label: 'sentinel dataset',
    owner: 'zoe.sentinel',
    pull_requests: [
      {
        number: 7001,
        title: 'Add idempotency key to refund webhook',
        state: 'merged',
        queue: 'payments',
        created_at: isoFrom(0),
        ready_for_review_at: isoFrom(1),
        merged_at: isoFrom(12),
        author: 'zoe.sentinel',
        author_login: 'zoe.sentinel',
        user: { login: 'zoe.sentinel', email: 'qa.sentinel@example.test', avatar_url: 'https://example.test/a.png' },
        assignees: [{ login: 'max.sentinel' }],
        requested_reviewers: [{ login: 'rita.sentinel' }],
        email: 'qa.sentinel@example.test',
        merged_by: 'max.sentinel',
        events: [
          { type: 'review_requested', at: isoFrom(1), queue: 'payments', actor: 'zoe.sentinel' },
          { type: 'review_submitted', at: isoFrom(5), state: 'approved', reviewer: 'rita.sentinel', user: { login: 'rita.sentinel' } },
          { type: 'merged', at: isoFrom(12), committer: 'max.sentinel', merged_by: 'max.sentinel' },
        ],
      },
      {
        number: 7002,
        title: 'Waiting change',
        state: 'open',
        created_at: isoFrom(8),
        ready_for_review_at: isoFrom(9),
        author: 'max.sentinel',
        reviewer: 'rita.sentinel',
        events: [{ type: 'review_requested', at: isoFrom(9), actor: 'max.sentinel', login: 'max.sentinel' }],
      },
    ],
  };
}

test('T04 person fields are counted and discarded at parse time', () => {
  const raw = sentinelDataset();
  const dataset = normalizeDataset(raw);
  assert.ok(dataset.droppedPersonFields >= 12, `expected many person fields, got ${dataset.droppedPersonFields}`);
  for (const pr of dataset.prs) {
    for (const key of Object.keys(pr)) {
      assert.ok(!FORBIDDEN_KEYS.has(key.toLowerCase()), `normalised PR kept person key ${key}`);
    }
    for (const ev of pr.events) {
      for (const key of Object.keys(ev)) {
        assert.ok(!FORBIDDEN_KEYS.has(key.toLowerCase()), `normalised event kept person key ${key}`);
      }
    }
  }
  const report = buildReport(raw);
  assert.equal(report.inputs.dropped_person_fields, dataset.droppedPersonFields);
  assertNoPersonKeys(report, 'sentinel report');
  assertClean(JSON.stringify(report), 'sentinel report json');
  assertClean(renderHuman(report), 'sentinel report human');
  assertClean(renderMarkdown(report), 'sentinel report markdown');

  const prs = report.prs;
  assert.equal(prs.length, 2);
  for (const pr of prs) {
    for (const key of Object.keys(pr)) {
      assert.ok(ALLOWED_PR_KEYS.has(key), `unexpected public PR key ${key}`);
    }
  }
  assert.equal(prs[0].number, 7001);
  assert.equal(prs[0].queue_wait_hours, 4);
});

test('T04 reports never expose per-person metrics, rankings or logins', () => {
  for (const [label, report] of [['before', beforeReport], ['after', afterReport]]) {
    const keys = collectKeys(report);
    for (const key of keys) {
      assert.ok(!FORBIDDEN_KEYS.has(String(key).toLowerCase()), `${label}: forbidden key ${key}`);
    }
    const json = JSON.stringify(report);
    assertClean(json, `${label} json`);
    assertClean(renderHuman(report), `${label} human`);
    assertClean(renderMarkdown(report), `${label} markdown`);
    assert.ok(!PERSON_WORD_RE.test(renderHuman(report)), `${label}: person word in human output`);
    assert.ok(!PERSON_WORD_RE.test(renderMarkdown(report)), `${label}: person word in markdown output`);
    assert.ok(!PERSON_WORD_RE.test(json), `${label}: person word in json output`);
  }
  const cmp = compareReports(beforeReport, afterReport);
  assertClean(JSON.stringify(cmp), 'comparison json');
  assertClean(renderComparisonHuman(cmp), 'comparison human');
  assert.ok(!PERSON_WORD_RE.test(renderComparisonHuman(cmp)));
  assert.ok(!PERSON_WORD_RE.test(renderHuman(afterReport)));

  for (const file of [CORE_PATH, CLI_PATH]) {
    const source = readFileSync(file, 'utf8');
    assert.ok(!LEADERBOARD_RE.test(source), `${path.basename(file)} mentions a per-person metric identifier`);
  }
  assert.ok(!LEADERBOARD_RE.test(htmlSource), 'index.html mentions a per-person metric identifier');
  for (const fixture of [readFileSync(BEFORE_PATH, 'utf8'), readFileSync(AFTER_PATH, 'utf8')]) {
    assert.ok(!EMAIL_RE.test(fixture), 'fixture contains an email address');
    assert.ok(!/@/.test(fixture), 'fixture contains an @ character');
    assert.ok(!PERSON_WORD_RE.test(fixture), 'fixture contains a person-related field name');
  }
});

/* ------------------------------------------------------------ T05 queue math */

test('T05 queue wait, review rounds, change requests and first-pass yield', () => {
  const data = {
    pull_requests: [
      mkMergedPr({ number: 1, queueWait: 2, cycle: 1, gate: 1 }),
      mkMergedPr({ number: 2, queueWait: 4, cycle: 1, gate: 1 }),
      mkMergedPr({ number: 3, queueWait: 6, cycle: 1, gate: 1, changeRequests: 1 }),
      mkMergedPr({ number: 4, queueWait: 8, cycle: 1, gate: 1 }),
      mkMergedPr({ number: 5, queueWait: 10, cycle: 1, gate: 1 }),
      mkOpenDraft({ number: 6, created: 0 }),
      mkOpenWaiting({ number: 7, created: 6, ready: 6 }),
    ],
  };
  const report = buildReport(data);
  const q = report.queue.completed;
  assert.equal(q.n, 5);
  assert.equal(q.median_hours, 6);
  assert.equal(q.p75_hours, 8);
  assert.ok(Math.abs(q.p90_hours - 9.2) < 1e-9);
  assert.equal(q.mean_hours, 6);
  assert.equal(q.max_hours, 10);

  assert.equal(report.counts.total, 7);
  assert.equal(report.counts.merged, 5);
  assert.equal(report.counts.open, 2);
  assert.equal(report.counts.open_ready, 1);
  assert.equal(report.counts.open_draft, 1);

  assert.equal(report.failure_demand.n, 5);
  assert.equal(report.failure_demand.first_pass_count, 4);
  assert.equal(report.failure_demand.first_pass_yield_pct, 80);
  assert.equal(report.failure_demand.prs_with_change_requests, 1);
  assert.equal(report.failure_demand.change_requests_total, 1);
  assert.equal(report.failure_demand.avg_review_rounds, 1.2);

  const pr3 = report.prs.find((p) => p.number === 3);
  assert.equal(pr3.queue_wait_hours, 6);
  assert.equal(pr3.change_requests, 1);
  assert.equal(pr3.review_rounds, 2);
  assert.equal(pr3.first_pass, false);
  assert.equal(pr3.lead_time_hours, 8);
  assert.equal(pr3.stage_hours.queue_wait, 6);
  assert.equal(pr3.stage_hours.review_cycle, 1);
  assert.equal(pr3.stage_hours.merge_gate, 1);
  assert.equal(pr3.stage_hours.draft, 0);

  const pr1 = report.prs.find((p) => p.number === 1);
  assert.equal(pr1.first_pass, true);
  assert.equal(pr1.lead_time_hours, 4);

  // open draft never ready → no queue age, still counted as WIP
  const pr6 = report.prs.find((p) => p.number === 6);
  assert.equal(pr6.open_age_hours, null);
  assert.equal(pr6.idle_hours, null);
  assert.equal(pr6.ready_at, null);
  assert.equal(report.queue.open.n, 1);
  assert.equal(report.queue.open.waiting_for_first_human, 1);
  assert.equal(report.little_law.open_wip_end, 2);
});

test('T05 comments count as first human action but not as review rounds', () => {
  const pr = mkMergedPr({ number: 1, queueWait: 4, cycle: 1, gate: 1, firstIsComment: true });
  const raw = { pull_requests: [pr] };
  const report = buildReport(raw);
  assert.equal(report.prs[0].queue_wait_hours, 4);
  assert.equal(report.prs[0].review_rounds, 1);
  assert.equal(report.prs[0].change_requests, 0);
  assert.equal(report.prs[0].first_pass, true);
  assert.equal(report.prs[0].stage_hours.review_cycle, 1);
});

test('T05 events marked by_author are ignored and out-of-order events are sorted', () => {
  const pr = {
    number: 11,
    title: 'self-comment ignored',
    state: 'merged',
    created_at: isoFrom(0),
    ready_for_review_at: isoFrom(0),
    merged_at: isoFrom(10),
    events: [
      { type: 'review_submitted', at: isoFrom(1), state: 'commented', by_author: true },
      { type: 'review_submitted', at: isoFrom(8), state: 'approved' },
      { type: 'merged', at: isoFrom(10) },
      { type: 'review_requested', at: isoFrom(0), queue: 'core' },
    ],
  };
  const report = buildReport({ pull_requests: [pr] });
  assert.equal(report.prs[0].queue_wait_hours, 8);
  assert.equal(report.prs[0].review_rounds, 1);
  assert.equal(report.prs[0].stage_hours.review_cycle, 0);
  assert.equal(report.prs[0].stage_hours.merge_gate, 2);
});

test('T05 ready_for_review defaults to created_at for non-drafts, drafts wait for ready', () => {
  const pr = {
    number: 12,
    title: 'no ready marker',
    state: 'merged',
    created_at: isoFrom(0),
    merged_at: isoFrom(6),
    events: [
      { type: 'review_submitted', at: isoFrom(2), state: 'approved' },
      { type: 'merged', at: isoFrom(6) },
    ],
  };
  const report = buildReport({ pull_requests: [pr] });
  assert.equal(report.prs[0].queue_wait_hours, 2);
  assert.equal(report.prs[0].stage_hours.queue_wait, 2);
  assert.equal(report.prs[0].stage_hours.review_cycle, 0);
  assert.equal(report.prs[0].stage_hours.merge_gate, 4);
  assert.equal(report.prs[0].stage_hours.draft, 0);

  const draftMerged = {
    number: 13,
    title: 'draft with ready marker',
    state: 'merged',
    draft: true,
    created_at: isoFrom(0),
    merged_at: isoFrom(10),
    events: [
      { type: 'ready_for_review', at: isoFrom(4) },
      { type: 'review_submitted', at: isoFrom(6), state: 'approved' },
      { type: 'merged', at: isoFrom(10) },
    ],
  };
  const draftReport = buildReport({ pull_requests: [draftMerged] });
  assert.equal(draftReport.prs[0].stage_hours.draft, 4);
  assert.equal(draftReport.prs[0].queue_wait_hours, 2);
});

/* ------------------------------------------------- T06 stage decomposition */

test('T06 stage hours are non-negative and sum exactly to lead time for every merged PR', () => {
  for (const [name, raw, report] of [
    ['before fixture', rawBefore, beforeReport],
    ['after fixture', rawAfter, afterReport],
  ]) {
    const asOf = Date.parse(report.as_of);
    const dataset = normalizeDataset(raw);
    let checked = 0;
    for (const pr of dataset.prs) {
      const a = analyzePr(pr, asOf);
      if (a.state !== 'merged') continue;
      const s = a._stageRaw;
      assert.ok(s, `${name} #${a.number}: merged PR has stages`);
      for (const [stage, hours] of Object.entries(s)) {
        assert.ok(hours >= 0, `${name} #${a.number}: negative ${stage}`);
      }
      const sum = s.draft + s.queue_wait + s.review_cycle + s.merge_gate;
      assert.ok(
        Math.abs(sum - a.lead_time_hours) < 1e-9,
        `${name} #${a.number}: stage sum ${sum} != lead time ${a.lead_time_hours}`,
      );
      checked += 1;
    }
    assert.ok(checked > 0, `${name}: at least one merged PR analysed`);
  }
  for (const pr of afterReport.prs.filter((p) => p.state === 'merged')) {
    const s = pr.stage_hours;
    const sum = s.draft + s.queue_wait + s.review_cycle + s.merge_gate;
    assert.ok(Math.abs(sum - pr.lead_time_hours) <= 0.21, `#${pr.number}: rounded stages drift`);
  }
});

/* ------------------------------------------------- T07 bottleneck & failure */

test('T07 bottleneck stage is the largest stage with queue_wait winning ties', () => {
  const gateHeavy = buildReport({
    pull_requests: [mkMergedPr({ number: 1, queueWait: 1, cycle: 1, gate: 10 })],
  });
  assert.equal(gateHeavy.bottleneck.stage, 'merge_gate');
  const gateStage = gateHeavy.bottleneck.stages.find((s) => s.stage === 'merge_gate');
  assert.ok(gateStage.share_pct > 80);

  const queueHeavy = buildReport({
    pull_requests: [mkMergedPr({ number: 1, queueWait: 12, cycle: 1, gate: 1 })],
  });
  assert.equal(queueHeavy.bottleneck.stage, 'queue_wait');

  const reviewHeavy = buildReport({
    pull_requests: [mkMergedPr({ number: 1, queueWait: 1, cycle: 12, gate: 1, firstIsComment: true })],
  });
  assert.equal(reviewHeavy.bottleneck.stage, 'review_cycle');

  const draftHeavy = buildReport({
    pull_requests: [mkMergedPr({ number: 1, draft: 20, queueWait: 1, cycle: 1, gate: 1 })],
  });
  assert.equal(draftHeavy.bottleneck.stage, 'draft');

  const tie = buildReport({
    pull_requests: [mkMergedPr({ number: 1, draft: 0, queueWait: 5, cycle: 0, gate: 5 })],
  });
  const shares = Object.fromEntries(tie.bottleneck.stages.map((s) => [s.stage, s.total_hours]));
  assert.equal(shares.queue_wait, shares.merge_gate);
  assert.equal(tie.bottleneck.stage, 'queue_wait', 'tie-break must prefer the constraint queue');
  assert.equal(STAGE_PRIORITY[0], 'queue_wait');

  const openOnly = buildReport({ pull_requests: [mkOpenWaiting({ number: 1, created: 0 })] }, { now: isoFrom(10) });
  assert.equal(openOnly.bottleneck.stage, 'none');
  assert.equal(openOnly.bottleneck.n, 0);
  assert.equal(openOnly.little_law.wip_status, 'no_throughput');
});

test('T07 failure demand counts change requests per merged PR', () => {
  const data = {
    pull_requests: [
      mkMergedPr({ number: 1, changeRequests: 0 }),
      mkMergedPr({ number: 2, changeRequests: 1 }),
      mkMergedPr({ number: 3, changeRequests: 1, cycle: 3 }),
      mkOpenWaiting({ number: 4, created: 1, ready: 1 }),
    ],
  };
  const report = buildReport(data);
  assert.equal(report.failure_demand.n, 3);
  assert.equal(report.failure_demand.first_pass_count, 1);
  assert.equal(report.failure_demand.first_pass_yield_pct, 33.3);
  assert.equal(report.failure_demand.prs_with_change_requests, 2);
  assert.equal(report.failure_demand.change_requests_total, 2);
  assert.equal(report.failure_demand.review_rounds_total, 5);
  assert.equal(report.failure_demand.avg_review_rounds, 1.67);
});

/* ------------------------------------------------------- T08 Little's Law */

test('T08 Little\'s Law holds exactly in a steady-state synthetic flow', () => {
  const prs = [];
  for (let i = 0; i < 25; i += 1) {
    const created = i * 24;
    const merged = created + 5 * 24;
    prs.push({
      number: i + 1,
      title: `steady ${i + 1}`,
      state: 'merged',
      created_at: isoFrom(created),
      ready_for_review_at: isoFrom(created),
      merged_at: isoFrom(merged),
      events: [
        mkEvent('review_requested', created, { queue: 'core' }),
        mkEvent('commented', created + 1),
        mkEvent('review_submitted', created + 4 * 24, { state: 'approved' }),
        mkEvent('merged', merged),
      ],
    });
  }
  const report = buildReport({ pull_requests: prs }, { now: isoFrom(30 * 24) });
  assert.equal(report.window.days, 30);
  assert.equal(report.counts.merged, 25);
  assert.equal(report.counts.open, 0);
  assert.equal(report.throughput.per_week, round2(25 / (30 / 7)));
  // 25 PRs × 5 days = 125 PR-days spread over 30 days
  assert.ok(Math.abs(report.little_law.avg_wip - 125 / 30) < 0.06, `avg WIP ${report.little_law.avg_wip}`);
  assert.equal(report.little_law.peak_wip, 5);
  assert.equal(report.little_law.open_wip_end, 0);
  assert.equal(report.little_law.observed_mean_lead_hours, 120);
  assert.equal(report.little_law.implied_lead_hours, 120);
  assert.equal(report.little_law.deviation_pct, 0);
  assert.equal(report.little_law.wip_status, 'aligned');
  const lead = report.lead_time;
  assert.equal(lead.n, 25);
  assert.equal(lead.median_hours, 120);
  assert.equal(lead.max_hours, 120);
});

test('T08 Little\'s Law classifies a growing queue', () => {
  const ll = beforeReport.little_law;
  assert.equal(ll.wip_status, 'queue_building');
  assert.ok(ll.implied_lead_hours > ll.observed_mean_lead_hours * 2);
  assert.ok(ll.deviation_pct > 100);
  assert.ok(ll.avg_wip > 5);
  assert.ok(ll.open_wip_end > 15);
  assert.equal(ll.wip_trend.direction, 'rising');
  assert.equal(afterReport.little_law.wip_status, 'aligned');
});

test('T08 Little\'s Law classifies a draining queue when the window starts after work began', () => {
  const prs = [];
  for (let k = 0; k < 10; k += 1) {
    prs.push({
      number: k + 1,
      title: `old work ${k + 1}`,
      state: 'merged',
      created_at: isoFrom(0),
      ready_for_review_at: isoFrom(0),
      merged_at: isoFrom((10 + k) * 24),
      events: [
        mkEvent('review_requested', 0, { queue: 'core' }),
        mkEvent('review_submitted', 1, { state: 'approved' }),
        mkEvent('merged', (10 + k) * 24),
      ],
    });
  }
  const report = buildReport({ pull_requests: prs }, { now: isoFrom(20 * 24), since: isoFrom(10 * 24) });
  assert.equal(report.counts.merged, 10);
  assert.equal(report.window.days, 10);
  assert.equal(report.little_law.avg_wip, 4.5);
  assert.equal(report.little_law.observed_mean_lead_hours, 348);
  assert.equal(report.little_law.implied_lead_hours, 108);
  assert.ok(report.little_law.deviation_pct < -50);
  assert.equal(report.little_law.wip_status, 'queue_draining');
});

/* ------------------------------------------- T09 throughput & weekly buckets */

test('T09 throughput per week and weekly buckets reconcile with PR counts', () => {
  for (const [name, report] of [['before', beforeReport], ['after', afterReport]]) {
    const buckets = report.throughput.weekly_buckets;
    assert.equal(buckets.length, 4, `${name}: 28-day window gives 4 buckets`);
    const openedSum = buckets.reduce((acc, b) => acc + b.opened, 0);
    const mergedSum = buckets.reduce((acc, b) => acc + b.merged, 0);
    assert.equal(openedSum, report.counts.total, `${name}: opened buckets sum to total PRs`);
    assert.equal(mergedSum, report.counts.merged, `${name}: merged buckets sum to merged count`);
    assert.equal(report.throughput.merged_in_window, report.counts.merged);
    for (let i = 1; i < buckets.length; i += 1) {
      assert.equal(Date.parse(buckets[i].start) - Date.parse(buckets[i - 1].start), 7 * 24 * H);
    }
  }
  assert.equal(beforeReport.window.weeks, 4);
  assert.equal(beforeReport.throughput.per_week, 4);
  assert.equal(afterReport.throughput.per_week, 6);
  assert.equal(beforeReport.little_law.open_wip_end, bucketsEnd(beforeReport));
  assert.equal(afterReport.little_law.open_wip_end, bucketsEnd(afterReport));
  function bucketsEnd(report) {
    return report.throughput.weekly_buckets[report.throughput.weekly_buckets.length - 1].wip_end;
  }
});

test('T09 partial final bucket is included and counts only in-window merges', () => {
  const base = [
    mkMergedPr({ number: 1, created: 0, queueWait: 1, cycle: 1, gate: 1 }),
    mkMergedPr({ number: 2, created: 48, queueWait: 1, cycle: 1, gate: 1 }),
    mkMergedPr({ number: 3, created: 120, queueWait: 1, cycle: 1, gate: 1 }),
  ];
  const sixDays = buildReport({ pull_requests: base }, { now: isoFrom(144) }); // 6 days
  assert.equal(sixDays.window.weeks, round2(6 / 7));
  assert.equal(sixDays.throughput.weekly_buckets.length, 1);
  assert.equal(sixDays.throughput.weekly_buckets[0].opened, 3);
  assert.equal(sixDays.throughput.weekly_buckets[0].merged, 3);
  assert.equal(sixDays.throughput.per_week, round2(3 / (6 / 7)));

  const withLateDraft = [
    ...base,
    mkOpenDraft({ number: 4, created: 180 }),
  ];
  const twoBuckets = buildReport({ pull_requests: withLateDraft }, { now: isoFrom(200) }); // 8.33 days
  assert.equal(twoBuckets.throughput.weekly_buckets.length, 2);
  const first = twoBuckets.throughput.weekly_buckets[0];
  const second = twoBuckets.throughput.weekly_buckets[1];
  assert.equal(first.opened, 3, 'created hours 0, 48 and 120 fall in the first 7-day bucket');
  assert.equal(second.opened, 1, 'the draft created at hour 180 falls in the short final bucket');
  assert.equal(first.merged, 3);
  assert.equal(second.merged, 0);
  assert.equal(first.wip_end, 0);
  assert.equal(second.wip_end, 1);
  assert.equal(first.merged + second.merged, twoBuckets.counts.merged);
});

/* --------------------------------------------------- T10 fixtures & compare */

test('T10 bundled fixtures demonstrate the bottleneck transformation', () => {
  assert.equal(beforeReport.schema, SCHEMA);
  assert.equal(afterReport.schema, SCHEMA);
  assert.deepEqual(beforeReport.crt_nodes, [...CRT_NODES]);
  assert.deepEqual(beforeReport.crt_nodes, ['U1', 'E2', 'E15']);
  assert.equal(beforeReport.warnings.length, 0);
  assert.equal(afterReport.warnings.length, 0);
  assert.equal(beforeReport.window.weeks, 4);
  assert.equal(afterReport.window.weeks, 4);

  assert.equal(beforeReport.counts.total, 38);
  assert.equal(beforeReport.counts.merged, 16);
  assert.equal(beforeReport.counts.open, 20);
  assert.equal(beforeReport.counts.open_ready, 18);
  assert.equal(beforeReport.counts.open_draft, 2);
  assert.equal(beforeReport.counts.closed_unmerged, 2);
  assert.equal(beforeReport.queue.completed.median_hours, 45);
  assert.equal(beforeReport.queue.completed.p75_hours, 75);
  assert.equal(beforeReport.queue.completed.p90_hours, 102);
  assert.equal(beforeReport.queue.open.stale_n, 18);
  assert.equal(beforeReport.queue.open.waiting_for_first_human, 12);
  assert.equal(beforeReport.bottleneck.stage, 'queue_wait');
  assert.ok(beforeReport.bottleneck.share_pct >= 60);
  assert.equal(beforeReport.failure_demand.first_pass_yield_pct, 43.8);
  assert.equal(beforeReport.failure_demand.change_requests_total, 11);
  assert.equal(beforeReport.little_law.wip_status, 'queue_building');
  assert.equal(beforeReport.recommendation.wip_cap, 2);
  assert.equal(beforeReport.recommendation.wip_cap_breach, 18);

  assert.equal(afterReport.counts.total, 28);
  assert.equal(afterReport.counts.merged, 24);
  assert.equal(afterReport.counts.open, 3);
  assert.equal(afterReport.counts.open_ready, 2);
  assert.equal(afterReport.counts.closed_unmerged, 1);
  assert.equal(afterReport.queue.completed.median_hours, 4.8);
  assert.equal(afterReport.queue.completed.p75_hours, 7.3);
  assert.equal(afterReport.queue.open.stale_n, 0);
  assert.equal(afterReport.bottleneck.stage, 'review_cycle');
  assert.equal(afterReport.failure_demand.first_pass_yield_pct, 83.3);
  assert.equal(afterReport.failure_demand.change_requests_total, 4);
  assert.equal(afterReport.little_law.wip_status, 'aligned');
  assert.equal(afterReport.recommendation.wip_cap, 3);
  assert.equal(afterReport.recommendation.wip_cap_breach, 0);

  // The transformation: constraint exploited and subordinated, not merely added to.
  assert.ok(afterReport.throughput.per_week > beforeReport.throughput.per_week);
  assert.ok(afterReport.queue.completed.median_hours < beforeReport.queue.completed.median_hours / 4);
  assert.ok(afterReport.little_law.avg_wip < beforeReport.little_law.avg_wip / 4);
  assert.ok(afterReport.failure_demand.first_pass_yield_pct > beforeReport.failure_demand.first_pass_yield_pct * 1.5);
  assert.notEqual(beforeReport.bottleneck.stage, afterReport.bottleneck.stage);

  // The headline and recommendation stay deterministic and readable.
  assert.match(beforeReport.headline, /median queue wait 45\.0h/);
  assert.match(beforeReport.headline, /queue building/);
  assert.match(afterReport.headline, /bottleneck review_cycle/);
  assert.ok(beforeReport.recommendation.actions.length >= 3);
  assert.ok(afterReport.recommendation.actions.length >= 3);
  assertClean(JSON.stringify(beforeReport) + JSON.stringify(afterReport), 'fixture reports');
});

test('T10 fixture PR timelines are coherent (events sorted, merged after ready, no drafts merged)', () => {
  for (const [name, raw] of [['before', rawBefore], ['after', rawAfter]]) {
    const dataset = normalizeDataset(raw);
    assert.equal(dataset.droppedPersonFields, 0, `${name}: fixtures carry no person fields at all`);
    for (const pr of dataset.prs) {
      const created = Date.parse(pr.created_at);
      if (pr.ready_at) assert.ok(Date.parse(pr.ready_at) >= created, `${name} #${pr.number} ready before created`);
      if (pr.merged_at) {
        assert.ok(Date.parse(pr.merged_at) > created, `${name} #${pr.number} merged before created`);
        assert.equal(pr.state, 'merged');
        assert.ok(pr.ready_at, `${name} #${pr.number} merged PR must have a ready marker`);
        assert.ok(Date.parse(pr.ready_at) <= Date.parse(pr.merged_at));
      }
      let prev = -Infinity;
      for (const ev of pr.events) {
        const at = Date.parse(ev.at);
        assert.ok(at >= prev, `${name} #${pr.number} events must be sorted after normalisation`);
        prev = at;
        assert.ok(at >= created - 0, `${name} #${pr.number} event before creation`);
      }
    }
  }
  assert.equal(beforeReport.as_of, '2026-03-02T00:00:00.000Z');
  assert.equal(afterReport.as_of, '2026-04-06T00:00:00.000Z');
  assert.equal(beforeReport.window.start, '2026-02-02T00:00:00.000Z');
  assert.equal(afterReport.window.start, '2026-03-09T00:00:00.000Z');
});

test('T10 before/after comparison reports the bottleneck shift and improvement', () => {
  const cmp = compareReports(beforeReport, afterReport);
  assert.equal(cmp.schema, SCHEMA);
  assert.equal(cmp.rows.length, 11);
  assert.equal(cmp.bottleneck.shifted, true);
  assert.equal(cmp.bottleneck.before_stage, 'queue_wait');
  assert.equal(cmp.bottleneck.after_stage, 'review_cycle');
  assert.match(cmp.bottleneck.note, /queue_wait \(72\.0%\) → review_cycle \(45\.4%\)/);
  assert.ok(cmp.bottleneck.share_delta_pct < 0);
  assert.equal(cmp.improved_count, 10);
  assert.equal(cmp.worsened_count, 0);
  const byKey = Object.fromEntries(cmp.rows.map((r) => [r.key, r]));
  assert.equal(byKey.bottleneck_stage.direction, 'shifted');
  assert.equal(byKey.throughput_per_week.direction, 'better');
  assert.equal(byKey.throughput_per_week.delta_pct, 50);
  assert.equal(byKey.median_queue_wait_hours.direction, 'better');
  assert.ok(byKey.median_queue_wait_hours.delta_pct < -80);
  assert.equal(byKey.avg_wip.direction, 'better');
  assert.equal(byKey.first_pass_yield_pct.direction, 'better');
  assert.equal(byKey.change_requests_total.direction, 'better');
  assert.match(cmp.verdict, /shifted/);
  assert.match(cmp.verdict, /throughput \+50\.0%/);
  assertClean(renderComparisonHuman(cmp), 'comparison render');

  const reversed = compareReports(afterReport, beforeReport);
  assert.ok(reversed.worsened_count >= 5, 'reversing the pair must flag regressions');
  assert.equal(
    reversed.rows.find((r) => r.key === 'throughput_per_week').direction,
    'worse',
  );
  assert.equal(reversed.bottleneck.note.startsWith('shifted: review_cycle'), true);
});

test('T10 compareReports rejects reports it did not produce', () => {
  assert.throws(() => compareReports({}, afterReport), InputError);
  assert.throws(() => compareReports(beforeReport, null), InputError);
  assert.throws(() => compareReports({ schema: 'other' }, afterReport), InputError);
});

test('T10 compare of identical reports shows no movement', () => {
  const cmp = compareReports(beforeReport, beforeReport);
  assert.equal(cmp.bottleneck.shifted, false);
  assert.match(cmp.bottleneck.note, /^unchanged: queue_wait/);
  for (const row of cmp.rows) {
    if (row.key === 'bottleneck_stage') assert.equal(row.direction, 'same');
    else assert.equal(row.direction, 'same', `${row.key} should be same`);
  }
  assert.equal(cmp.improved_count, 0);
  assert.equal(cmp.worsened_count, 0);
});

/* ------------------------------------------------------------- T11 edge cases */

test('T11 input edge cases raise InputError or degrade gracefully with warnings', () => {
  // No timestamps at all
  assert.throws(
    () => buildReport({ pull_requests: [{ number: 5, state: 'open', title: 'no dates' }] }),
    /PR #5: no created_at/,
  );
  // merged before created
  assert.throws(
    () =>
      buildReport({
        pull_requests: [
          { number: 6, state: 'merged', created_at: isoFrom(10), merged_at: isoFrom(2) },
        ],
      }),
    /merged_at precedes created_at/,
  );
  // zero-length window
  assert.throws(
    () =>
      buildReport({
        pull_requests: [{ number: 7, state: 'open', created_at: isoFrom(0) }],
        now: isoFrom(0),
      }),
    /zero length/,
  );
  // now before window start
  assert.throws(
    () =>
      buildReport(
        { pull_requests: [{ number: 8, state: 'open', created_at: isoFrom(10) }] },
        { now: isoFrom(2) },
      ),
    /precedes the window start/,
  );
  // invalid timestamp
  assert.throws(
    () => buildReport({ pull_requests: [{ number: 9, state: 'open', created_at: 'yesterday-ish' }] }),
    InputError,
  );

  // state merged without merged_at → warning, treated as closed
  const mergedNoDate = buildReport({
    pull_requests: [
      mkMergedPr({ number: 10 }),
      {
        number: 11,
        state: 'merged',
        created_at: isoFrom(20),
        closed_at: isoFrom(26),
        ready_for_review_at: isoFrom(21),
        events: [{ type: 'closed', at: isoFrom(26) }],
      },
    ],
  });
  assert.equal(mergedNoDate.prs.find((p) => p.number === 11).state, 'closed');
  assert.ok(mergedNoDate.warnings.some((w) => w.includes('PR #11') && w.includes('without merged_at')));
  assert.equal(mergedNoDate.counts.closed_unmerged, 1);

  // ready_for_review after merged_at → warning and queue wait collapses
  const readyAfter = buildReport({
    pull_requests: [
      {
        number: 12,
        state: 'merged',
        created_at: isoFrom(0),
        ready_for_review_at: isoFrom(30),
        merged_at: isoFrom(10),
        events: [{ type: 'merged', at: isoFrom(10) }],
      },
    ],
  });
  assert.ok(readyAfter.warnings.some((w) => w.includes('PR #12') && w.includes('after merged_at')));
  assert.equal(readyAfter.prs[0].queue_wait_hours, 10);
  const sumStages = Object.values(readyAfter.prs[0].stage_hours).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sumStages - 10) < 0.2);

  // closed without closed_at → warning, uses last event timestamp
  const closedNoDate = buildReport(
    {
      pull_requests: [
        mkMergedPr({ number: 13, created: 0, queueWait: 1, cycle: 1, gate: 1 }),
        {
          number: 14,
          state: 'closed',
          created_at: isoFrom(20),
          ready_for_review_at: isoFrom(21),
          events: [
            { type: 'review_requested', at: isoFrom(21), queue: 'core' },
            { type: 'review_submitted', at: isoFrom(25), state: 'changes_requested' },
          ],
        },
      ],
    },
    { now: isoFrom(40) },
  );
  assert.ok(closedNoDate.warnings.some((w) => w.includes('PR #14') && w.includes('closed without closed_at')));
  const closedPr = closedNoDate.prs.find((p) => p.number === 14);
  assert.equal(closedPr.state, 'closed');
  assert.equal(closedPr.closed_at, isoFrom(25));
  assert.equal(closedNoDate.counts.closed_unmerged, 1);

  // missing created_at falls back to earliest event and warns
  const noCreated = buildReport({
    pull_requests: [
      {
        number: 15,
        state: 'merged',
        merged_at: isoFrom(8),
        events: [
          { type: 'review_requested', at: isoFrom(2), queue: 'core' },
          { type: 'review_submitted', at: isoFrom(4), state: 'approved' },
        ],
      },
    ],
  });
  assert.ok(noCreated.warnings.some((w) => w.includes('PR #15') && w.includes('missing created_at')));
  assert.equal(noCreated.prs[0].created_at, isoFrom(2));
  assert.equal(noCreated.prs[0].queue_wait_hours, 2);

  // unknown event types and malformed events are ignored, not fatal
  const messy = buildReport({
    pull_requests: [
      mkMergedPr({
        number: 16,
        extraEvents: [
          { type: 'labeled', at: isoFrom(0.2) },
          { type: 'force-pushed', at: isoFrom(0.4) },
          { type: 'review_submitted' },
          'not-an-object',
        ],
      }),
    ],
  });
  assert.equal(messy.counts.merged, 1);
  assert.ok(messy.warnings.some((w) => w.includes('PR #16') && w.includes('skipped')));
});

test('T11 duplicate PR numbers warn but are both analysed; single PR percentiles are equal', () => {
  const dup = buildReport({
    pull_requests: [
      mkMergedPr({ number: 1, queueWait: 2, cycle: 1, gate: 1 }),
      mkMergedPr({ number: 1, queueWait: 6, cycle: 1, gate: 1 }),
    ],
  });
  assert.equal(dup.counts.total, 2);
  assert.ok(dup.warnings.some((w) => w.includes('duplicate number')));
  assert.equal(dup.queue.completed.median_hours, 4);

  const single = buildReport({ pull_requests: [mkMergedPr({ number: 2, queueWait: 3, cycle: 1, gate: 1 })] });
  assert.equal(single.queue.completed.median_hours, 3);
  assert.equal(single.queue.completed.p75_hours, 3);
  assert.equal(single.queue.completed.p90_hours, 3);
  assert.equal(single.queue.completed.mean_hours, 3);
});

test('T11 open-only dataset renders without a throughput or bottleneck and stays readable', () => {
  const report = buildReport(
    {
      pull_requests: [
        mkOpenWaiting({ number: 1, created: 0, ready: 1 }),
        mkOpenDraft({ number: 2, created: 2 }),
      ],
    },
    { now: isoFrom(48) },
  );
  assert.equal(report.counts.merged, 0);
  assert.equal(report.queue.completed.n, 0);
  assert.equal(report.queue.completed.median_hours, null);
  assert.equal(report.throughput.per_week, 0);
  assert.equal(report.little_law.implied_lead_hours, null);
  assert.equal(report.little_law.wip_status, 'no_throughput');
  assert.equal(report.bottleneck.stage, 'none');
  assert.equal(report.failure_demand.first_pass_yield_pct, null);
  assert.equal(report.recommendation.wip_cap, null);
  assert.equal(report.recommendation.queue_wait_cut_hours, null);
  assert.ok(report.little_law.open_wip_end === 2);
  assert.ok(report.queue.open.n === 1);
  const human = renderHuman(report);
  assert.match(human, /no merged pull requests in window/);
  assert.match(human, /not measurable yet/);
  assert.ok(!/NaN|undefined|null/.test(human), 'human output must not leak NaN/undefined/null');
  const md = renderMarkdown(report);
  assert.ok(!/NaN|undefined/.test(md));
  assertClean(human, 'open-only human');
});

test('T11 --now yields a point-in-time snapshot and --since narrows the window', () => {
  const mid = buildReport(rawBefore, { now: '2026-02-20T00:00:00.000Z' });
  assert.equal(mid.as_of, '2026-02-20T00:00:00.000Z');
  assert.equal(mid.counts.total, 20, 'PRs created after --now are invisible');
  assert.equal(mid.counts.merged, 12);
  assert.equal(mid.window.start, '2026-02-02T00:00:00.000Z');
  for (const pr of mid.prs) {
    assert.ok(Date.parse(pr.created_at) <= Date.parse(mid.as_of));
    if (pr.merged_at) assert.ok(Date.parse(pr.merged_at) <= Date.parse(mid.as_of));
  }

  const narrowed = buildReport(rawBefore, { since: '2026-02-16T00:00:00.000Z' });
  assert.equal(narrowed.window.start, '2026-02-16T00:00:00.000Z');
  assert.equal(narrowed.window.weeks, 2);
  assert.ok(narrowed.counts.merged < beforeReport.counts.merged, 'only merges in the narrowed window count');
  assert.equal(narrowed.throughput.merged_in_window, narrowed.counts.merged);
});

test('T11 target lead days and stale hours options change recommendations only', () => {
  const tight = buildReport(rawBefore, { targetLeadDays: 1 });
  const loose = buildReport(rawBefore, { targetLeadDays: 7 });
  assert.equal(tight.recommendation.wip_cap, 1);
  assert.equal(loose.recommendation.wip_cap, 4);
  assert.equal(tight.queue.completed.median_hours, beforeReport.queue.completed.median_hours);

  const staleFast = buildReport(rawAfter, { staleHours: 1 });
  assert.equal(staleFast.queue.open.stale_n, 2);
  assert.equal(afterReport.queue.open.stale_n, 0);
  assert.equal(staleFast.queue.open.stale_threshold_hours, 1);
});

/* ---------------------------------------------------------------- T12 CLI */

test('T12 CLI --help prints usage, flags, CRT nodes and exit codes', () => {
  const res = cli(['--help']);
  assert.equal(res.code, 0);
  for (const needle of ['USAGE', '--input', '--baseline', '--demo', '--json', '--format', '--help', 'U1, E2, E15', 'EXIT CODES', 'PRIVACY']) {
    assert.ok(res.stdout.includes(needle), `help missing "${needle}"`);
  }
  assert.equal(res.stderr, '');
  assert.equal(cli(['-h']).code, 0);
});

test('T12 CLI --demo is deterministic and shows before → after → comparison', () => {
  const first = cli(['--demo']);
  const second = cli(['--demo']);
  assert.equal(first.code, 0);
  assert.equal(first.stderr, '');
  assert.equal(first.stdout, second.stdout, 'demo output must be byte-identical across runs');
  for (const needle of [
    'BEFORE',
    'AFTER',
    'BEFORE → AFTER BOTTLENECK VIEW',
    'queue_wait (72.0%) → review_cycle (45.4%)',
    'Little\'s Law',
    'FAILURE DEMAND IN REVIEW (E15 → U13)',
    'No individual people are parsed, stored or printed',
  ]) {
    assert.ok(first.stdout.includes(needle), `demo output missing "${needle}"`);
  }
  assertClean(first.stdout, 'demo stdout');
  assert.ok(!PERSON_WORD_RE.test(first.stdout), 'demo stdout must not mention people fields');
  assert.ok(!/NaN|undefined\.0|\[object/.test(first.stdout));
});

test('T12 CLI --demo --json returns a complete machine-readable demo bundle', () => {
  const res = cli(['--demo', '--json']);
  assert.equal(res.code, 0);
  const data = JSON.parse(res.stdout);
  assert.equal(data.mode, 'demo');
  assert.equal(data.schema, SCHEMA);
  assert.deepEqual(data.crt_nodes, ['U1', 'E2', 'E15']);
  assert.equal(data.before.label, beforeReport.label);
  assert.equal(data.after.label, afterReport.label);
  assert.equal(data.comparison.bottleneck.shifted, true);
  assert.equal(data.comparison.improved_count, 10);
  assert.equal(data.before.queue.completed.median_hours, 45);
  assert.equal(data.after.bottleneck.stage, 'review_cycle');
  assertNoPersonKeys(data, 'demo json');
  assertClean(res.stdout, 'demo json');
});

test('T12 CLI file input works as flag, positional argument and stdin', () => {
  const byFlag = cli(['--input', BEFORE_PATH]);
  assert.equal(byFlag.code, 0);
  assert.ok(byFlag.stdout.includes(beforeReport.label));
  assert.ok(byFlag.stdout.includes('BOTTLENECK SNAPSHOT'));
  assert.ok(byFlag.stdout.includes('← constraint'));

  const positional = cli([AFTER_PATH]);
  assert.equal(positional.code, 0);
  assert.equal(positional.stdout, cli(['-i', AFTER_PATH]).stdout);
  assert.ok(positional.stdout.includes(afterReport.label));

  const viaStdin = cli(['--input', '-'], { input: readFileSync(AFTER_PATH, 'utf8') });
  assert.equal(viaStdin.code, 0);
  assert.equal(viaStdin.stdout, positional.stdout, 'stdin and file input must render identically');

  const json = cli(['--input', AFTER_PATH, '--json']);
  assert.equal(json.code, 0);
  const parsed = JSON.parse(json.stdout);
  assert.equal(parsed.schema, SCHEMA);
  assert.equal(parsed.label, afterReport.label);
  assert.equal(parsed.counts.merged, 24);
  assert.equal(parsed.prs.length, 28);
  assertClean(json.stdout, 'single json');
});

test('T12 CLI --baseline produces the compare bundle and comparison view', () => {
  const res = cli(['--input', AFTER_PATH, '--baseline', BEFORE_PATH]);
  assert.equal(res.code, 0);
  assert.ok(res.stdout.includes('BEFORE → AFTER BOTTLENECK VIEW'));
  assert.ok(res.stdout.includes('shifted: queue_wait (72.0%) → review_cycle (45.4%)'));
  assert.ok(res.stdout.includes('+50.0%'));
  const json = JSON.parse(cli(['-i', AFTER_PATH, '-b', BEFORE_PATH, '--json']).stdout);
  assert.equal(json.mode, 'compare');
  assert.equal(json.before.label, beforeReport.label);
  assert.equal(json.after.label, afterReport.label);
  assert.equal(json.comparison.bottleneck.shifted, true);
  assert.equal(json.comparison.rows.length, 11);
  assertNoPersonKeys(json, 'compare json');
  assertClean(JSON.stringify(json), 'compare json');
});

test('T12 CLI --format md emits Markdown tables and headings', () => {
  const res = cli(['--input', AFTER_PATH, '--format', 'md']);
  assert.equal(res.code, 0);
  assert.ok(res.stdout.startsWith('# Flow Pulse Meter — '));
  assert.ok(res.stdout.includes('| stage | total h | share | median | p75 |'));
  assert.ok(res.stdout.includes('## Failure demand in review (E15 → U13)'));
  assert.ok(res.stdout.includes('_No individual people are parsed, stored or printed'));
  const demoMd = cli(['--demo', '--format', 'md']);
  assert.equal(demoMd.code, 0);
  assert.ok(demoMd.stdout.includes('## Before → after bottleneck view'));
  assert.ok(demoMd.stdout.includes('| metric | before | after | delta | direction |'));
});

test('T12 CLI JSON strips person fields from uploaded files', () => {
  const file = writeTemp('sentinel.json', sentinelDataset());
  const res = cli(['--input', file, '--json']);
  assert.equal(res.code, 0);
  assertClean(res.stdout, 'sentinel cli json');
  assert.ok(!PERSON_WORD_RE.test(res.stdout), 'CLI JSON must not name person fields');
  const report = JSON.parse(res.stdout);
  assert.ok(report.inputs.dropped_person_fields >= 12);
  const human = cli(['--input', file]);
  assert.equal(human.code, 0);
  assertClean(human.stdout, 'sentinel cli human');
  assert.ok(!PERSON_WORD_RE.test(human.stdout));
  assert.ok(human.stdout.includes('person field(s) neutralised at parse'));
});

test('T12 CLI options --label, --now, --since, --target-lead-days, --stale-hours', () => {
  const labelled = JSON.parse(cli(['-i', BEFORE_PATH, '--json', '--label', 'Team A Q1']).stdout);
  assert.equal(labelled.label, 'Team A Q1');

  const atNow = JSON.parse(cli(['-i', BEFORE_PATH, '--json', '--now', '2026-02-20T00:00:00Z']).stdout);
  assert.equal(atNow.as_of, '2026-02-20T00:00:00.000Z');
  assert.equal(atNow.counts.total, 20);

  const since = JSON.parse(cli(['-i', BEFORE_PATH, '--json', '--since', '2026-02-16T00:00:00Z']).stdout);
  assert.equal(since.window.start, '2026-02-16T00:00:00.000Z');
  assert.equal(since.window.weeks, 2);

  const target = JSON.parse(cli(['-i', BEFORE_PATH, '--json', '--target-lead-days', '1']).stdout);
  assert.equal(target.recommendation.wip_cap, 1);

  const stale = JSON.parse(cli(['-i', AFTER_PATH, '--json', '--stale-hours', '1']).stdout);
  assert.equal(stale.queue.open.stale_n, 2);
});

test('T12 CLI gate exits 3 on breach and 0 when within thresholds', () => {
  const breach = cli(['-i', BEFORE_PATH, '--max-median-queue-wait', '10']);
  assert.equal(breach.code, 3);
  assert.ok(breach.stderr.includes('gate breach'));
  assert.ok(breach.stderr.includes('median queue wait 45.0h > max 10h'));
  assert.ok(breach.stdout.includes('BOTTLENECK SNAPSHOT'), 'report is still printed before failing');

  const defaultGate = cli(['-i', BEFORE_PATH, '--gate', '--json']);
  assert.equal(defaultGate.code, 3);
  assert.ok(defaultGate.stderr.includes('gate breach'));
  assert.ok(JSON.parse(defaultGate.stdout).schema === SCHEMA);

  const wipBreach = cli(['-i', BEFORE_PATH, '--json', '--max-avg-wip', '5']);
  assert.equal(wipBreach.code, 3);
  assert.ok(wipBreach.stderr.includes('avg WIP 7.3 > max 5'));

  const within = cli(['-i', AFTER_PATH, '--max-median-queue-wait', '8', '--max-avg-wip', '4']);
  assert.equal(within.code, 0);
  assert.equal(within.stderr, '');

  const defaultGateAfter = cli(['-i', AFTER_PATH, '--gate']);
  assert.equal(defaultGateAfter.code, 0);
});

test('T12 CLI rejects bad usage and malformed input with exit code 2', () => {
  const cases = [
    { args: [] },
    { args: ['--nope'] },
    { args: ['--input'] },
    { args: ['--input', path.join(tmpDir, 'missing.json')] },
    { args: ['--input', writeTemp('bad.json', '{oops')] },
    { args: ['--input', writeTemp('empty.json', { pull_requests: [] })] },
    { args: ['--input', writeTemp('shape.json', { foo: 1 })] },
    { args: ['-i', BEFORE_PATH, '--format', 'yaml'] },
    { args: ['-i', BEFORE_PATH, '--now', 'whenever'] },
    { args: ['-i', BEFORE_PATH, '--target-lead-days', 'abc'] },
    { args: ['-i', BEFORE_PATH, '--max-avg-wip', '-1'] },
    { args: ['-i', BEFORE_PATH, 'extra.json'] },
  ];
  for (const { args } of cases) {
    const res = cli(args);
    assert.equal(res.code, 2, `expected exit 2 for ${JSON.stringify(args)}, got ${res.code}`);
    assert.ok(res.stderr.startsWith('flow-pulse-meter:'), `stderr for ${JSON.stringify(args)}: ${res.stderr}`);
  }
  const usage = cli(['--nope']);
  assert.ok(usage.stderr.includes('Run with --help for usage.'));
  const noInput = cli([]);
  assert.ok(noInput.stderr.includes('no input given'));
  const badFormat = cli(['-i', BEFORE_PATH, '--format', 'yaml']);
  assert.ok(badFormat.stderr.includes('--format expects human, json or md'));
});

test('T12 CLI runs correctly from the repository root as documented in the README', () => {
  const repoRoot = path.resolve(HERE, '..', '..');
  const res = cli(['--demo', '--json'], { cwd: repoRoot });
  assert.equal(res.code, 0);
  const data = JSON.parse(res.stdout);
  assert.equal(data.mode, 'demo');
  assert.equal(data.before.schema, SCHEMA);
});

/* -------------------------------------------------------------- T13 HTML UI */

test('T13 index.html is self-contained with inline CSS/JS, no external requests', () => {
  assert.ok(!/https?:\/\//i.test(htmlSource), 'index.html must not reference remote URLs');
  assert.ok(!/<link\b/i.test(htmlSource), 'index.html must not use external <link> tags');
  assert.ok(!/<script[^>]+\bsrc\s*=/i.test(htmlSource), 'index.html must not load external scripts');
  assert.ok(!/\bsrc\s*=\s*["']/i.test(htmlSource), 'index.html must not use src attributes');
  assert.ok(!/@import/i.test(htmlSource), 'index.html must not @import CSS');
  assert.ok(!/url\(\s*["']?https?:/i.test(htmlSource), 'index.html must not use remote url()');
  const hrefs = [...htmlSource.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ['#main'], 'only the internal skip link is allowed');

  assert.ok(/<style>[\s\S]*<\/style>/.test(htmlSource), 'inline style block present');
  assert.ok(/<script id="fpm-ui">/.test(htmlSource), 'inline UI script present');
  assert.ok(/<script id="fpm-core">/.test(htmlSource), 'inline core engine present');
  assert.ok(htmlSource.includes('prefers-color-scheme: dark'), 'dark theme media query present');
  assert.ok(htmlSource.includes('data-theme'), 'theme toggle attribute present');
  assert.ok(htmlSource.includes('type="file"'), 'file upload control present');
  assert.ok(htmlSource.includes('<textarea'), 'JSON paste textarea present');
  assert.ok(htmlSource.includes('keydown'), 'keyboard shortcuts present');
  assert.ok(htmlSource.includes('viewBox'), 'inline SVG charts present');
  assert.ok(htmlSource.includes('aria-live'), 'live region for status present');
  assert.ok(htmlSource.includes('aria-label'), 'accessible labels present');
  assert.ok(htmlSource.includes('role="img"'), 'charts labelled as images');
  assert.ok(!LEADERBOARD_RE.test(htmlSource));
});

test('T13 embedded core and demo fixtures are in sync with the source files', () => {
  assert.equal(htmlSource, buildIndexHtml(), 'run: node tools/flow-pulse-meter/build.mjs');
  const coreSrc = readFileSync(CORE_PATH, 'utf8');
  const embeddedCore = extractScript(htmlSource, 'fpm-core');
  assert.equal(embeddedCore.trim(), stripCoreForBrowser(coreSrc).trim());
  const beforeText = extractScript(htmlSource, 'fpm-demo-before');
  const afterText = extractScript(htmlSource, 'fpm-demo-after');
  assert.deepEqual(JSON.parse(beforeText), rawBefore);
  assert.deepEqual(JSON.parse(afterText), rawAfter);
  assert.ok(!embeddedCore.includes('export '), 'embedded core has no ESM export keywords');
  assert.ok(!/\bimport\s/.test(embeddedCore), 'embedded core has no imports');
  assert.ok(!embeddedCore.includes('process.'), 'embedded core is environment-agnostic');
});

test('T13 embedded core produces byte-identical reports to the Node engine', () => {
  const embeddedCore = extractScript(htmlSource, 'fpm-core');
  const factory = new Function(
    `${embeddedCore}\n;return { buildReport, compareReports, normalizeDataset, analyzePr, percentile };`,
  );
  const browserCore = factory();
  const browserBefore = browserCore.buildReport(rawBefore);
  const browserAfter = browserCore.buildReport(rawAfter);
  assert.deepEqual(browserBefore, beforeReport);
  assert.deepEqual(browserAfter, afterReport);
  const browserCmp = browserCore.compareReports(browserBefore, browserAfter);
  assert.deepEqual(browserCmp, compareReports(beforeReport, afterReport));
  assert.equal(browserCore.percentile([2, 4, 6, 8, 10], 0.9), percentile([2, 4, 6, 8, 10], 0.9));
});

/* --------------- T14/T15 boot the real UI script against a minimal DOM stub */

function makeElement(id) {
  const classes = new Set();
  const listeners = new Map();
  const attrs = new Map();
  const el = {
    id,
    textContent: '',
    innerHTML: '',
    className: '',
    value: '',
    disabled: false,
    hidden: false,
    open: false,
    files: null,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) (classes.has(c) ? classes.delete(c) : classes.add(c));
        else if (force) classes.add(c);
        else classes.delete(c);
      },
      contains: (c) => classes.has(c),
    },
    setAttribute(key, value) { attrs.set(key, String(value)); },
    getAttribute(key) { return attrs.has(key) ? attrs.get(key) : null; },
    removeAttribute(key) { attrs.delete(key); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) fn({ target: el, preventDefault() {}, ...event });
    },
    querySelectorAll() { return []; },
    focus() {},
  };
  return el;
}

function extractScript(html, id) {
  const re = new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`);
  const m = re.exec(html);
  if (!m) throw new Error(`script #${id} not found in index.html`);
  return m[1];
}

function bootUi(html) {
  const coreSrc = extractScript(html, 'fpm-core');
  const uiSrc = extractScript(html, 'fpm-ui');
  const beforeText = extractScript(html, 'fpm-demo-before');
  const afterText = extractScript(html, 'fpm-demo-after');

  const ids = new Set([
    'fpm-core', 'fpm-demo-before', 'fpm-demo-after', 'report-root', 'status', 'theme-toggle',
    'file-input', 'baseline-input', 'paste-snapshot', 'paste-baseline', 'reset-demo', 'target-days',
    'stale-hours', 'pr-filter', 'pr-table', 'shortcuts', 'json-input',
  ]);
  const els = new Map([...ids].map((id) => [id, makeElement(id)]));
  els.get('fpm-demo-before').textContent = beforeText;
  els.get('fpm-demo-after').textContent = afterText;
  els.get('target-days').value = '3';
  els.get('stale-hours').value = '24';

  const tabs = ['before', 'after', 'compare'].map((view) => {
    const tab = makeElement(`tab-${view}`);
    tab.setAttribute('data-view', view);
    return tab;
  });
  const inputPanel = makeElement('input-panel');
  const pasteDetails = makeElement('paste-details');
  const docListeners = new Map();
  const document = {
    documentElement: makeElement('html'),
    getElementById: (id) => els.get(id) || null,
    querySelector: (selector) => {
      if (selector === '.input-panel') return inputPanel;
      if (selector === 'details.paste') return pasteDetails;
      return null;
    },
    querySelectorAll: (selector) => (selector === '[data-view]' ? tabs : []),
    addEventListener: (type, fn) => {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
  };
  const readFiles = [];
  class FakeFileReader {
    readAsText(file) {
      this.result = file.__text;
      readFiles.push(file.name);
      if (typeof this.onload === 'function') this.onload();
    }
  }
  const combined = `${coreSrc}\n${uiSrc}\n;return { buildReport, compareReports, percentile, normalizeDataset, analyzePr };`;
  const api = new Function('document', 'FileReader', combined)(document, FakeFileReader);

  const keydown = (key, target = { tagName: 'BODY' }) => {
    for (const fn of docListeners.get('keydown') || []) {
      fn({ key, target, ctrlKey: false, metaKey: false, altKey: false, preventDefault() {} });
    }
  };
  return { api, document, els, tabs, inputPanel, pasteDetails, keydown, readFiles };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('T14 UI boots on the embedded demo, renders the compare view and switches views', () => {
  const ui = bootUi(htmlSource);
  const root = ui.els.get('report-root');
  const compareHtml = root.innerHTML;
  assert.ok(compareHtml.length > 5000, 'compare view renders substantive content');
  for (const needle of [
    'Before → after bottleneck view',
    'queue_wait',
    'review_cycle',
    'Metric deltas',
    'shifted',
    'Little\'s Law',
    'First-pass yield',
    'Recommendation',
    'Filter by number',
    'before — one shared review gate',
    'after — WIP rope',
  ]) {
    assert.ok(compareHtml.includes(needle), `compare view missing "${needle}"`);
  }
  assert.ok((compareHtml.match(/<svg /g) || []).length >= 2, 'compare view renders inline SVG charts');
  assert.ok(compareHtml.includes('class="chart"'));
  assertClean(compareHtml, 'rendered compare view');
  assert.ok(!PERSON_WORD_RE.test(compareHtml), 'rendered UI must not mention person fields');
  assert.ok(!/NaN|undefined/.test(compareHtml), 'rendered UI must not leak NaN/undefined');

  const active = ui.tabs.filter((t) => t.classList.contains('active'));
  assert.equal(active.length, 1);
  assert.equal(active[0].getAttribute('data-view'), 'compare');
  assert.equal(active[0].getAttribute('aria-pressed'), 'true');
  assert.ok(ui.tabs.every((t) => t.disabled === false));

  ui.keydown('1');
  const beforeHtml = root.innerHTML;
  assert.ok(beforeHtml.includes('before — one shared review gate'));
  assert.ok(beforeHtml.includes('Bottleneck snapshot'));
  assert.ok(beforeHtml.includes('Queue wait distribution'));
  assert.ok(!beforeHtml.includes('Before → after bottleneck view'));
  assert.ok(beforeHtml.includes('45.0h'));
  assertClean(beforeHtml, 'rendered before view');

  ui.keydown('2');
  const afterHtml = root.innerHTML;
  assert.ok(afterHtml.includes('after — WIP rope'));
  assert.ok(afterHtml.includes('4.8h'));
  assert.ok(afterHtml.includes('review_cycle'));
  assert.ok(!afterHtml.includes('45.0h'));
  assertClean(afterHtml, 'rendered after view');

  ui.keydown('3');
  assert.ok(root.innerHTML.includes('Before → after bottleneck view'));

  // tab click navigation matches keyboard navigation
  const beforeTab = ui.tabs.find((t) => t.getAttribute('data-view') === 'before');
  beforeTab.dispatch('click');
  assert.ok(root.innerHTML.includes('before — one shared review gate'));
  assert.ok(beforeTab.classList.contains('active'));
  assert.equal(beforeTab.getAttribute('aria-pressed'), 'true');
});

test('T14 UI theme toggle, keyboard shortcuts and controls react', () => {
  const ui = bootUi(htmlSource);
  const htmlEl = ui.document.documentElement;
  const toggle = ui.els.get('theme-toggle');
  assert.equal(htmlEl.getAttribute('data-theme'), null, 'auto theme leaves data-theme unset');
  assert.equal(toggle.textContent, 'Theme: auto');

  toggle.dispatch('click');
  assert.equal(htmlEl.getAttribute('data-theme'), 'light');
  assert.equal(toggle.textContent, 'Theme: light');
  toggle.dispatch('click');
  assert.equal(htmlEl.getAttribute('data-theme'), 'dark');
  assert.equal(toggle.textContent, 'Theme: dark');
  ui.keydown('t');
  assert.equal(htmlEl.getAttribute('data-theme'), null);
  assert.equal(toggle.textContent, 'Theme: auto');

  // '?' toggles shortcuts panel, '/' opens the paste box
  const shortcuts = ui.els.get('shortcuts');
  assert.equal(shortcuts.open, false);
  ui.keydown('?');
  assert.equal(shortcuts.open, true);
  ui.keydown('?');
  assert.equal(shortcuts.open, false);
  ui.keydown('/');
  assert.equal(ui.pasteDetails.open, true);

  // keyboard shortcuts are ignored while typing in a field
  ui.keydown('1', { tagName: 'INPUT' });
  assert.ok(ui.els.get('report-root').innerHTML.includes('Before → after bottleneck view'));

  // target lead days changes the WIP cap recommendation
  ui.keydown('2');
  const root = ui.els.get('report-root');
  assert.ok(root.innerHTML.includes('WIP cap for 3.0-day target'));
  const target = ui.els.get('target-days');
  target.value = '5';
  target.dispatch('input');
  assert.ok(root.innerHTML.includes('WIP cap for 5.0-day target'));
  assert.ok(root.innerHTML.includes('<strong>5</strong>WIP cap'));
  target.value = '0'; // out of range is ignored
  target.dispatch('input');
  assert.ok(root.innerHTML.includes('WIP cap for 5.0-day target'));

  // stale hours control changes the stale count for the after snapshot
  const stale = ui.els.get('stale-hours');
  stale.value = '1';
  stale.dispatch('input');
  assert.match(root.innerHTML, /2<\/strong> stale ≥1h/);
  stale.value = '24';
  stale.dispatch('input');
  assert.match(root.innerHTML, /0<\/strong> stale ≥24h/);

  // reset demo restores compare view and defaults
  ui.keydown('d');
  assert.ok(root.innerHTML.includes('Before → after bottleneck view'));
  assert.equal(String(target.value), '3');
  assert.equal(String(stale.value), '24');
  assert.ok(ui.els.get('status').textContent.includes('restored'));
});

test('T15 UI paste, upload, validation and privacy behave like the CLI', async () => {
  const ui = bootUi(htmlSource);
  const root = ui.els.get('report-root');
  const status = ui.els.get('status');
  const area = ui.els.get('json-input');

  // invalid JSON keeps the current view intact
  const beforeInvalid = root.innerHTML;
  area.value = '{not json';
  ui.els.get('paste-snapshot').dispatch('click');
  assert.ok(status.className.includes('error'));
  assert.equal(root.innerHTML, beforeInvalid);

  // valid paste with person fields and an email: swapped in, sentinels never rendered
  const pasted = {
    label: 'pasted snapshot',
    pull_requests: [
      {
        number: 9901,
        title: 'Tiny pasted PR with a deliberately long title for display truncation checks',
        state: 'merged',
        queue: 'payments',
        created_at: isoFrom(0),
        ready_for_review_at: isoFrom(1),
        merged_at: isoFrom(9),
        author: 'zoe.sentinel',
        reviewer: 'max.sentinel',
        email: 'qa.sentinel@example.test',
        events: [
          { type: 'review_requested', at: isoFrom(1), queue: 'payments', actor: 'zoe.sentinel' },
          { type: 'review_submitted', at: isoFrom(4), state: 'changes_requested', reviewer: 'max.sentinel' },
          { type: 'review_submitted', at: isoFrom(7), state: 'approved', reviewer: 'rita.sentinel' },
          { type: 'merged', at: isoFrom(9) },
        ],
      },
    ],
  };
  area.value = JSON.stringify(pasted);
  ui.els.get('paste-snapshot').dispatch('click');
  assert.ok(status.className.includes('ok'), `status: ${status.textContent}`);
  assert.ok(status.textContent.includes('pasted snapshot'));
  const afterPaste = root.innerHTML;
  assert.ok(afterPaste.includes('Tiny pasted PR'));
  assert.ok(afterPaste.includes('#9901'));
  assert.ok(afterPaste.includes('payments'));
  assertClean(afterPaste, 'pasted render');
  assert.ok(!PERSON_WORD_RE.test(afterPaste), 'pasted render must not show person fields');

  // pasting into the baseline slot enables compare view with the new pair
  ui.els.get('paste-baseline').dispatch('click');
  assert.ok(status.textContent.includes('baseline'));
  ui.keydown('3');
  assert.ok(root.innerHTML.includes('Before → after bottleneck view'));
  assert.ok(root.innerHTML.includes('pasted snapshot'));

  // all-open dataset renders the graceful empty states
  const allOpen = {
    label: 'all open',
    pull_requests: [
      {
        number: 500,
        title: 'Still waiting',
        state: 'open',
        created_at: isoFrom(0),
        ready_for_review_at: isoFrom(1),
        events: [{ type: 'review_requested', at: isoFrom(1), queue: 'core' }],
      },
    ],
  };
  area.value = JSON.stringify(allOpen);
  ui.els.get('paste-snapshot').dispatch('click');
  ui.keydown('2');
  const afterOpen = root.innerHTML;
  assert.ok(status.className.includes('ok'));
  assert.ok(afterOpen.includes('Still waiting'));
  assert.ok(afterOpen.includes('No merged pull requests'));
  assert.ok(!/NaN/.test(afterOpen));

  // invalid shape is rejected without replacing the current dataset
  const beforeBadShape = root.innerHTML;
  area.value = JSON.stringify({ foo: 'bar' });
  ui.els.get('paste-snapshot').dispatch('click');
  assert.ok(status.className.includes('error'));
  assert.equal(root.innerHTML, beforeBadShape);

  // file upload via the file input works and rejects bad files safely
  const uploadData = {
    label: 'uploaded snapshot',
    pull_requests: [
      {
        number: 8801,
        title: 'Uploaded change',
        state: 'merged',
        created_at: isoFrom(0),
        ready_for_review_at: isoFrom(0),
        merged_at: isoFrom(6),
        events: [
          { type: 'review_requested', at: isoFrom(0), queue: 'core' },
          { type: 'review_submitted', at: isoFrom(2), state: 'approved' },
          { type: 'merged', at: isoFrom(6) },
        ],
      },
    ],
  };
  const fileInput = ui.els.get('file-input');
  fileInput.files = [{ name: 'upload.json', __text: JSON.stringify(uploadData) }];
  fileInput.dispatch('change');
  await tick();
  assert.ok(ui.readFiles.includes('upload.json'));
  assert.ok(ui.els.get('status').textContent.includes('uploaded snapshot'));
  assert.ok(root.innerHTML.includes('Uploaded change'));

  const goodHtml = root.innerHTML;
  fileInput.files = [{ name: 'broken.json', __text: '{oops' }];
  fileInput.dispatch('change');
  await tick();
  assert.ok(ui.els.get('status').className.includes('error'));
  assert.equal(root.innerHTML, goodHtml, 'broken upload must leave the last good snapshot intact');

  // bad baseline upload is also rejected and keeps the pair
  const baselineInput = ui.els.get('baseline-input');
  baselineInput.files = [{ name: 'badshape.json', __text: JSON.stringify({ nope: true }) }];
  baselineInput.dispatch('change');
  await tick();
  assert.ok(ui.els.get('status').className.includes('error'));
  assert.equal(root.innerHTML, goodHtml);

  // reset via button restores the bundled demo
  ui.els.get('reset-demo').dispatch('click');
  assert.ok(root.innerHTML.includes('Before → after bottleneck view'));
  assert.ok(root.innerHTML.includes('after — WIP rope'));
});

/* ------------------------------------------------------------ T16 README */

test('T16 README documents CRT nodes, usage, math, privacy and the test command', () => {
  const readme = readFileSync(README_PATH, 'utf8');
  for (const needle of [
    'flow-pulse-meter',
    'U1',
    'E2',
    'E15',
    'Little\'s Law',
    'queue wait',
    'throughput',
    'first-pass yield',
    '--demo',
    '--json',
    '--help',
    '--baseline',
    'fixtures/before.json',
    'fixtures/after.json',
    'index.html',
    'node --test tools/flow-pulse-meter/test.mjs',
    'node tools/flow-pulse-meter/cli.mjs --demo',
    'WIP = throughput × lead time',
    'No individual',
  ]) {
    assert.ok(readme.includes(needle), `README missing "${needle}"`);
  }
  assert.ok(readme.length > 2500, 'README should be substantive');
  assert.ok(!EMAIL_RE.test(readme), 'README must not contain email addresses');
});
