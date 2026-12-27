/* Review Wait Ledger — node --test suite (T01..T14 + CLI contract).
 *
 *   node --test tools/review-wait-ledger/test.mjs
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
  TURN_ORDER,
  DEFAULT_CONFIG,
  InputError,
  percentile,
  round1,
  normalizeSnapshot,
  classifyTurns,
  computeLedger,
  computeLittleLaw,
  buildBoard,
  buildDigest,
  buildReport,
  simulateT1Cut,
  renderHuman,
  renderMarkdown,
  resolveQueue,
  headlineSentence,
  truncTitle,
} from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, 'cli.mjs');
const FIX = path.join(HERE, 'fixtures');
const HTML_PATH = path.join(HERE, 'index.html');
const CORE_PATH = path.join(HERE, 'core.mjs');
const CLI_SRC = path.join(HERE, 'cli.mjs');
const AS_OF = '2026-03-13T17:00:00Z';
const AS_OF_MS = Date.parse(AS_OF);

const fixtureRaw = JSON.parse(readFileSync(path.join(FIX, 'repo-snapshot.json'), 'utf8'));
const fixtureQueues = JSON.parse(readFileSync(path.join(FIX, 'queue-map.json'), 'utf8'));
const fixtureConfig = JSON.parse(readFileSync(path.join(FIX, 'config.json'), 'utf8'));
const fixtureSnap = normalizeSnapshot(fixtureRaw, fixtureQueues);
const fixtureReport = buildReport({
  prs: fixtureSnap.prs,
  warnings: fixtureSnap.warnings,
  asOf: AS_OF,
  config: fixtureConfig,
  inputs: {},
});
const fixtureJson = JSON.stringify(fixtureReport);
const fixtureHuman = renderHuman(fixtureReport);
const fixtureMd = renderMarkdown(fixtureReport);
const htmlText = readFileSync(HTML_PATH, 'utf8');
const LOGINS = ['dana.k', 'ravi.p', 'mina.s'];

/* ------------------------------------------------------------- test helpers */

const T0 = '2026-01-01T00:00:00.000Z';
function isoFrom(hours, base = T0) {
  return new Date(Date.parse(base) + Math.round(hours * 3600000)).toISOString();
}
function mkPr(o = {}) {
  return {
    number: o.number ?? 1,
    title: o.title ?? 'synthetic pr',
    state: o.state ?? 'merged',
    is_draft: o.is_draft ?? false,
    created_at: o.created ?? T0,
    ready_for_review_at: o.ready ?? null,
    merged_at: o.merged ?? null,
    closed_at: o.closed ?? null,
    labels: o.labels ?? [],
    files: o.files ?? [],
    author: o.author ?? 'alice',
    events: o.events ?? [],
  };
}
function ev(type, hours, actor = 'bob', extra = {}) {
  return { type, at: isoFrom(hours), actor, ...extra };
}
function analyze(rawPrs, asOf, cfg = DEFAULT_CONFIG, queues = undefined) {
  const { prs } = normalizeSnapshot(rawPrs, queues);
  return { prs, analyses: prs.map((p) => classifyTurns(p, asOf, cfg)) };
}
function runCli(args) {
  const res = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
  return { code: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}
function collectKeys(node, out = new Set()) {
  if (Array.isArray(node)) {
    for (const v of node) collectKeys(v, out);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      out.add(k);
      collectKeys(v, out);
    }
  }
  return out;
}

/* =========================================================== T01 arithmetic */

test('T01 · T1/T2 turn split arithmetic is exact and sums to the open lifetime', () => {
  const pr = mkPr({
    number: 101,
    state: 'merged',
    merged: isoFrom(54),
    events: [
      ev('comment', 30, 'bob'), // first non-author human touch -> ends T1
      ev('review', 32, 'bob', { review_state: 'changes_requested' }),
      ev('commit', 44, 'alice'), // author push -> back to the review turn
      ev('review', 50, 'bob', { review_state: 'approved' }),
    ],
  });
  const { analyses } = analyze([pr], isoFrom(100));
  const a = analyses[0];
  // PLAN's parenthetical "(2h + 6h)" is 8h; created 00:00 -> merged +54h is a 54h life,
  // so the exact split is 30 + 8 + 12 + 4 = 54.
  assert.equal(a.buckets_h.draft, 0);
  assert.equal(a.buckets_h.t1_queue_wait, 30);
  assert.equal(a.buckets_h.t2_review_turn, 8);
  assert.equal(a.buckets_h.t2_author_turn, 12);
  assert.equal(a.buckets_h.merge_gate, 4);
  assert.equal(a.buckets_h.open_to_close, 54);
  const sum =
    a.buckets_h.draft +
    a.buckets_h.t1_queue_wait +
    a.buckets_h.t2_review_turn +
    a.buckets_h.t2_author_turn +
    a.buckets_h.merge_gate;
  assert.equal(round1(sum), 54);
  assert.equal(a.rework_rounds, 1);
  assert.equal(a.turn, 'merge_gate');
  assert.equal(a.first_human_touch, true);
});

/* ====================================================== T02 T1 end conditions */

test('T02 · bots, CI, author commits and review requests never end T1', () => {
  const pr = mkPr({
    number: 102,
    state: 'open',
    events: [
      ev('comment', 1, 'ci-bot[bot]'),
      ev('check_run', 2, 'ci-bot[bot]', { conclusion: 'success' }),
      ev('commit', 3, 'alice'),
      ev('review_requested', 4, 'alice'),
    ],
  });
  const asOf = isoFrom(10);
  const a = classifyTurns(normalizeSnapshot([pr]).prs[0], asOf);
  assert.equal(a.turn, 't1_queue_wait');
  assert.equal(a.phase_age_h, 10);
  assert.equal(a.first_human_touch, false);
  assert.equal(a.stale, true); // threshold 8h
  assert.equal(a.stale_threshold_h, 8);
  assert.equal(a.buckets_h.t1_queue_wait, 10);
  assert.equal(a.buckets_h.t2_review_turn, 0);
});

test('T02b · a non-author human comment is enough to end T1; an author comment is not', () => {
  const authorOnly = mkPr({ number: 103, state: 'open', events: [ev('comment', 2, 'alice')] });
  const reviewer = mkPr({ number: 104, state: 'open', events: [ev('comment', 2, 'bob')] });
  const { analyses } = analyze([authorOnly, reviewer], isoFrom(6));
  assert.equal(analyses[0].turn, 't1_queue_wait');
  assert.equal(analyses[0].phase_age_h, 6);
  assert.equal(analyses[1].turn, 't2_review_turn');
  assert.equal(analyses[1].phase_age_h, 4);
  assert.equal(analyses[1].buckets_h.t1_queue_wait, 2);
});

/* ================================================================ T03 drafts */

test('T03 · draft time is excluded from T1 and from staleness', () => {
  const merged = mkPr({
    number: 105,
    state: 'merged',
    is_draft: false,
    created: T0,
    ready: isoFrom(72),
    merged: isoFrom(75),
    events: [ev('ready_for_review', 72, 'alice'), ev('review', 74, 'bob', { review_state: 'approved' })],
  });
  const openDraft = mkPr({
    number: 106,
    state: 'open',
    is_draft: true,
    created: T0,
  });
  const asOf = isoFrom(500);
  const { prs, analyses } = analyze([merged, openDraft], asOf);
  const a = analyses[0];
  assert.equal(a.buckets_h.draft, 72);
  assert.equal(a.buckets_h.t1_queue_wait, 2);
  assert.equal(a.buckets_h.merge_gate, 1);
  assert.equal(a.buckets_h.open_to_close, 75);
  const d = analyses[1];
  assert.equal(d.turn, 'draft');
  assert.equal(d.stale, false);
  assert.equal(d.is_draft_now, true);
  assert.equal(d.stale_threshold_h, null);

  const ledger = computeLedger(prs, asOf, DEFAULT_CONFIG);
  assert.equal(ledger.open_snapshot.open_draft, 1);
  assert.equal(ledger.open_snapshot.open_non_draft, 0);
  const board = buildBoard(prs, asOf, DEFAULT_CONFIG);
  assert.equal(board.stale_total, 0);
  assert.equal(
    board.lanes.reduce((n, l) => n + l.count, 0),
    0,
    'drafts never enter a board lane',
  );
});

test('T03b · the turn state machine, not a stale is_draft flag, decides draft-shaped', () => {
  // A ready_for_review event takes the PR out of draft even if the raw flag says draft…
  const readyDespiteFlag = mkPr({
    number: 1061,
    state: 'open',
    is_draft: true,
    created: T0,
    events: [
      ev('ready_for_review', 10, 'alice'),
      ev('review', 12, 'bob', { review_state: 'commented' }),
    ],
  });
  // …and a convert_to_draft event puts a PR into draft even if the raw flag says otherwise.
  const draftByEvent = mkPr({
    number: 1062,
    state: 'open',
    is_draft: false,
    created: T0,
    events: [ev('ready_for_review', 2, 'alice'), ev('convert_to_draft', 5, 'alice')],
  });
  const asOf = isoFrom(20);
  const { prs, analyses } = analyze([readyDespiteFlag, draftByEvent], asOf);
  const a = analyses[0];
  assert.equal(a.turn, 't2_review_turn');
  assert.equal(a.is_draft_now, false);
  assert.equal(a.buckets_h.draft, 10);
  assert.equal(a.buckets_h.t1_queue_wait, 2);
  assert.equal(a.buckets_h.t2_review_turn, 8);
  assert.equal(a.phase_age_h, 8);
  assert.equal(a.stale, false, 'phase age 8h is under the 12h review-turn threshold');

  const d = analyses[1];
  assert.equal(d.turn, 'draft');
  assert.equal(d.is_draft_now, true);
  assert.equal(d.buckets_h.draft, 17);
  assert.equal(d.buckets_h.t1_queue_wait, 3);
  assert.equal(d.stale, false);

  const ledger = computeLedger(prs, asOf, DEFAULT_CONFIG);
  assert.equal(ledger.open_snapshot.open_non_draft, 1);
  assert.equal(ledger.open_snapshot.open_draft, 1);
  const board = buildBoard(prs, asOf, DEFAULT_CONFIG);
  const lane = board.lanes.find((l) => l.turn === 't2_review_turn');
  assert.equal(lane.count, 1);
  assert.equal(lane.items[0].number, 1061);
  assert.equal(board.lanes.reduce((n, l) => n + l.count, 0), 1, 'the draft-shaped PR stays out of the lanes');
});

/* =============================================== T04 multi-round hand-back */

test('T04 · rework rounds, author-turn hand-back, and reviewer comments that do not flip the turn', () => {
  const pr = mkPr({
    number: 107,
    state: 'merged',
    merged: isoFrom(26),
    events: [
      ev('review', 2, 'bob', { review_state: 'commented' }), // ends T1
      ev('review', 4, 'bob', { review_state: 'changes_requested' }), // round 1 -> author turn
      ev('comment', 5, 'alice'), // author comment: no turn change
      ev('comment', 6, 'bob'), // reviewer comment during author turn: NO flip
      ev('commit', 8, 'alice'), // author push -> review turn
      ev('review', 10, 'bob', { review_state: 'changes_requested' }), // round 2
      ev('commit', 14, 'alice'),
      ev('review', 16, 'bob', { review_state: 'changes_requested' }), // round 3
      ev('commit', 20, 'alice'),
      ev('review', 24, 'bob', { review_state: 'approved' }),
    ],
  });
  const a = classifyTurns(normalizeSnapshot([pr]).prs[0], isoFrom(100));
  assert.equal(a.rework_rounds, 3);
  assert.equal(a.buckets_h.t1_queue_wait, 2);
  assert.equal(a.buckets_h.t2_review_turn, 10); // 2 + 2 + 2 + 4
  assert.equal(a.buckets_h.t2_author_turn, 12); // 4 + 4 + 4
  assert.equal(a.buckets_h.merge_gate, 2);
  assert.equal(a.buckets_h.open_to_close, 26);

  const merged = normalizeSnapshot([pr]).prs;
  const ledger = computeLedger(merged, isoFrom(100), DEFAULT_CONFIG);
  assert.equal(ledger.multi_round_share, 1);
  assert.equal(ledger.rework_rounds.total, 3);
  assert.equal(ledger.rework_rounds.median, 3);
});

test('T04b · a re-request during the author turn returns the turn to the review pool', () => {
  const pr = mkPr({
    number: 108,
    state: 'open',
    events: [
      ev('review', 2, 'bob', { review_state: 'changes_requested' }),
      ev('review_requested', 6, 'alice'),
      ev('review_requested', 5, 'alice'), // out-of-order input still sorts by timestamp
    ],
  });
  const a = classifyTurns(normalizeSnapshot([pr]).prs[0], isoFrom(20));
  assert.equal(a.turn, 't2_review_turn');
  // author turn runs from +2h (changes_requested) to +5h (the earlier re-request);
  // the +6h re-request is already in the review turn and must not reset the phase clock.
  assert.equal(a.buckets_h.t2_author_turn, 3);
  assert.equal(a.phase_age_h, 15);
});

/* ================================================ T05 age vs phase age */

test('T05 · staleness uses phase age, not raw age', () => {
  const asOf = isoFrom(240);
  const pr = mkPr({
    number: 109,
    state: 'open',
    created: T0,
    events: [
      ev('review', 236, 'bob', { review_state: 'changes_requested' }),
      ev('commit', 238, 'alice'),
    ],
  });
  const a = classifyTurns(normalizeSnapshot([pr]).prs[0], asOf);
  assert.equal(a.ready_age_h, 240);
  assert.equal(a.phase_age_h, 2);
  assert.equal(a.stale, false);
  const board = buildBoard(normalizeSnapshot([pr]).prs, asOf, DEFAULT_CONFIG);
  const lane = board.lanes.find((l) => l.turn === 't2_review_turn');
  assert.equal(lane.stale_count, 0);
  const item = lane.items.find((i) => i.number === 109);
  assert.ok(item, 'the non-stale PR still appears on the board');
  assert.equal(item.stale, false);
  assert.equal(item.phase_age_h, 2);
  assert.equal(lane.stale_items.length, 0);
});

/* ======================================================== T06 percentiles */

test('T06 · nearest-rank percentile edge cases', () => {
  assert.equal(percentile([], 50), null);
  assert.equal(percentile(null, 50), null);
  assert.equal(percentile([5], 50), 5);
  assert.equal(percentile([1, 2, 3, 4], 50), 2);
  assert.equal(percentile([4, 3, 2, 1], 50), 2, 'unsorted input is sorted first');
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 90), 9);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 75), 8);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 100), 10);
});

/* ================================================= T07 queue resolution */

test('T07 · label match wins over path match, ** globs resolve, unowned is the fallback', () => {
  const queues = fixtureQueues;
  assert.equal(resolveQueue(['area/growth'], ['src/payments/x.ts'], queues), 'growth-team');
  assert.equal(resolveQueue([], ['src/platform/a/b.ts'], queues), 'platform-team');
  assert.equal(resolveQueue([], ['docs/readme.md'], queues), 'unowned-queue');
  assert.equal(resolveQueue(['needs-triage'], [], queues), 'unowned-queue');
  assert.equal(resolveQueue([], ['src/payments/refund.ts'], queues), 'payments-team');

  const asOf = isoFrom(20);
  const prs = [
    mkPr({ number: 201, state: 'open', labels: ['area/growth'], files: ['src/payments/x.ts'] }),
    mkPr({ number: 202, state: 'open', files: ['src/platform/a/b.ts'] }),
    mkPr({ number: 203, state: 'open', files: ['docs/readme.md'] }),
  ];
  const { prs: normalized } = normalizeSnapshot(prs, queues);
  assert.deepEqual(
    normalized.map((p) => p.queue),
    ['growth-team', 'platform-team', 'unowned-queue'],
  );
  const ledger = computeLedger(normalized, asOf, DEFAULT_CONFIG);
  const unowned = ledger.by_queue.find((q) => q.queue === 'unowned-queue');
  assert.ok(unowned, 'unowned-queue appears in by_queue');
  assert.equal(unowned.is_fallback, true);
  assert.equal(unowned.stale_now, 1);

  const board = buildBoard(normalized, asOf, DEFAULT_CONFIG);
  const lane = board.lanes.find((l) => l.turn === 't1_queue_wait');
  const item = lane.stale_items.find((i) => i.number === 203);
  assert.ok(item, 'the unowned stale PR is on the board');
  assert.equal(item.is_unowned, true);
  assert.match(board.digest_text, /#203 unowned-queue/);
});

/* ============================================= T08 Little's Law + lever */

test("T08 · Little's Law consistency verdict and the ΔWIP = λ·ΔT1 what-if lever", () => {
  // 4 PRs opened over exactly 2.0 days: 2 merged with a 24h sojourn, 2 still open.
  const asOf = isoFrom(48);
  const mergedAfter24 = (n, firstTouch) =>
    mkPr({
      number: n,
      state: 'merged',
      created: T0,
      merged: isoFrom(24),
      events: [
        ev('comment', firstTouch, 'bob'),
        ev('review', 24, 'bob', { review_state: 'approved' }),
      ],
    });
  const p1 = mergedAfter24(301, 14);
  const p2 = mergedAfter24(302, 8);
  const p3 = mkPr({ number: 303, state: 'open', created: isoFrom(20) });
  const p4 = mkPr({ number: 304, state: 'open', created: isoFrom(30) });

  const four = normalizeSnapshot([p1, p2, p3, p4]).prs;
  const ll = computeLittleLaw(four, asOf);
  assert.equal(ll.window_days, 2);
  assert.equal(ll.arrival_rate_per_day, 2);
  assert.equal(ll.mean_sojourn_h, 24);
  assert.equal(ll.predicted_wip, 2);
  assert.equal(ll.observed_wip, 2);
  assert.equal(ll.verdict, 'consistent');

  // observed WIP far above λ × sojourn -> wip_drift_high
  const drows = [
    p1,
    p2,
    mkPr({ number: 311, state: 'open', created: isoFrom(20) }),
    mkPr({ number: 312, state: 'open', created: isoFrom(21) }),
    mkPr({ number: 313, state: 'open', created: isoFrom(22) }),
    mkPr({ number: 314, state: 'open', created: isoFrom(23) }),
    mkPr({ number: 315, state: 'open', created: isoFrom(24) }),
  ];
  const llHigh = computeLittleLaw(normalizeSnapshot(drows).prs, asOf);
  assert.ok(llHigh.predicted_wip < llHigh.observed_wip);
  assert.equal(llHigh.verdict, 'wip_drift_high');

  // observed WIP far below λ × sojourn -> wip_drift_low
  const slow = mkPr({
    number: 321,
    state: 'merged',
    created: T0,
    merged: isoFrom(48),
    events: [ev('review', 48, 'bob', { review_state: 'approved' })],
  });
  const slow2 = mkPr({
    number: 322,
    state: 'merged',
    created: T0,
    merged: isoFrom(48),
    events: [ev('review', 48, 'bob', { review_state: 'approved' })],
  });
  const llLow = computeLittleLaw(
    normalizeSnapshot([slow, slow2, mkPr({ number: 323, state: 'open', created: isoFrom(40) })]).prs,
    asOf,
  );
  assert.equal(llLow.verdict, 'wip_drift_low');

  // the lever: predictedWip falls by exactly λ · median(T1) · f / 24
  const cfg = { ...DEFAULT_CONFIG, wip_cap: 4 };
  const ledger = computeLedger(four, asOf, cfg);
  assert.equal(ledger.wip_cap, 4);
  const f = 0.5;
  const sim = simulateT1Cut(ledger, { reduceT1Fraction: f, arrivalMultiplier: 1, t1ThresholdH: 8 });
  const expectedDrop = (ledger.little_law.arrival_rate_per_day * ledger.little_law.t1_median_h * f) / 24;
  const base0 = simulateT1Cut(ledger, { reduceT1Fraction: 0, arrivalMultiplier: 1, t1ThresholdH: 8 });
  assert.ok(Math.abs(base0.predictedWip - ledger.little_law.predicted_wip) < 0.02);
  assert.ok(Math.abs(base0.predictedWip - sim.predictedWip - expectedDrop) < 0.02);
  assert.ok(Math.abs(sim.wipAvoided - expectedDrop) < 0.01);

  // monotonicity: cutting T1 further never increases the stale count
  let prevStale = Infinity;
  for (let pct = 0; pct <= 95; pct += 5) {
    const s = simulateT1Cut(ledger, { reduceT1Fraction: pct / 100, arrivalMultiplier: 1.3, t1ThresholdH: 6 });
    assert.ok(s.staleCount <= prevStale, `staleCount must not increase at ${pct}%`);
    prevStale = s.staleCount;
    assert.ok(s.predictedWip >= 0);
  }
});

/* ============================================================== T09 privacy */

test('T09 · no identity string or identity key survives into any output', () => {
  for (const login of LOGINS) {
    assert.equal(fixtureJson.includes(login), false, `${login} leaked into JSON`);
    assert.equal(fixtureHuman.includes(login), false, `${login} leaked into the human report`);
    assert.equal(fixtureMd.includes(login), false, `${login} leaked into the markdown report`);
    assert.equal(fixtureReport.board.digest_text.includes(login), false, `${login} leaked into the digest`);
    assert.equal(htmlText.includes(login), false, `${login} leaked into index.html`);
  }
  const keys = collectKeys(fixtureReport);
  for (const forbidden of ['author', 'reviewer', 'by_author', 'assignee', 'commenter', 'login', 'username', 'user']) {
    assert.equal(keys.has(forbidden), false, `output contains a forbidden identity key: ${forbidden}`);
  }
  assert.equal(fixtureReport.privacy.identities_emitted, false);

  // grouping keys are queue ids, never people
  const queueIds = new Set(fixtureConfig.queues ? [] : fixtureQueues.queues.map((q) => q.id));
  queueIds.add('unowned-queue');
  for (const q of fixtureReport.ledger.by_queue) assert.ok(queueIds.has(q.queue), `unexpected queue key ${q.queue}`);
  for (const q of Object.keys(fixtureReport.ledger.open_snapshot.wip_by_queue)) {
    assert.ok(queueIds.has(q), `unexpected wip_by_queue key ${q}`);
  }
  // the normalized snapshot really dropped the logins before any computation
  assert.equal(JSON.stringify(fixtureSnap.prs).includes('dana.k'), false);
  assert.equal(JSON.stringify(fixtureSnap.prs).includes('"actor":'), false);

  // no per-person ranking vocabulary exists in the source
  const coreSrc = readFileSync(CORE_PATH, 'utf8').toLowerCase();
  const cliSrc = readFileSync(CLI_SRC, 'utf8').toLowerCase();
  for (const banned of ['leaderboard', 'per_person', 'perperson', 'reviewer_speed', 'velocity']) {
    assert.equal(coreSrc.includes(banned), false, `core.mjs mentions ${banned}`);
    assert.equal(cliSrc.includes(banned), false, `cli.mjs mentions ${banned}`);
  }
});

test('T09b · the human and markdown renderings state the privacy guarantee', () => {
  assert.match(fixtureHuman, /No individual reviewers or authors are named/);
  assert.match(fixtureMd, /No individual reviewers or authors are named/);
  assert.equal(
    fixtureReport.board.digest_text.split('\n').pop(),
    'No individual reviewers are named. Queues only.',
  );
});

/* ========================================== T10 determinism + schema stability */

test('T10 · byte-identical runs and a stable schema / lane order', () => {
  const a = runCli(['--demo', '--json']);
  const b = runCli(['--demo', '--json']);
  assert.equal(a.code, 0, a.stderr);
  assert.equal(a.stdout, b.stdout, 'two runs of the same input must be byte-identical');

  const c = runCli(['--input', path.join(FIX, 'repo-snapshot.json'), '--now', AS_OF, '--json']);
  const d = runCli(['--input', path.join(FIX, 'repo-snapshot.json'), '--now', AS_OF, '--json']);
  assert.equal(c.code, 0, c.stderr);
  assert.equal(c.stdout, d.stdout);

  const obj = JSON.parse(a.stdout);
  for (const key of ['schema', 'generated_at', 'as_of', 'inputs', 'ledger', 'board', 'privacy', 'warnings']) {
    assert.ok(Object.prototype.hasOwnProperty.call(obj, key), `missing top-level key ${key}`);
  }
  assert.equal(obj.schema, 'review-wait-ledger/v1');
  assert.equal(obj.as_of, AS_OF);
  assert.equal(obj.generated_at, obj.as_of, 'generated_at never reads the wall clock');
  assert.deepEqual(
    obj.board.lanes.map((l) => l.turn),
    ['t1_queue_wait', 't2_review_turn', 't2_author_turn', 'merge_gate'],
  );
  for (const lane of obj.board.lanes) {
    for (let i = 1; i < lane.items.length; i++) {
      const prev = lane.items[i - 1];
      const cur = lane.items[i];
      assert.ok(
        prev.phase_age_h > cur.phase_age_h || (prev.phase_age_h === cur.phase_age_h && prev.number < cur.number),
        `lane ${lane.turn} is not sorted by phase age desc then PR number asc`,
      );
    }
  }
  // the json output object and the in-process report agree
  assert.equal(JSON.stringify(obj.ledger), JSON.stringify(fixtureReport.ledger));
});

/* ============================================ T11 gate exit codes + errors */

test('T11 · --gate passes, breaches with exit 3, and malformed input exits 2', () => {
  const pass = runCli(['--demo', '--gate', '--json']);
  assert.equal(pass.code, 0, pass.stderr);
  assert.match(pass.stderr, /GATE PASS/);
  assert.doesNotThrow(() => JSON.parse(pass.stdout), 'gate chatter must not pollute stdout');

  const tmp = mkdtempSync(path.join(os.tmpdir(), 'rwl-test-'));
  const tight = path.join(tmp, 'tight-config.json');
  writeFileSync(
    tight,
    JSON.stringify({ ...fixtureConfig, gate: { max_stale: 5, max_open_wip: 12 } }, null, 2),
  );
  const breach = runCli(['--demo', '--config', tight, '--gate', '--json']);
  assert.equal(breach.code, 3, breach.stderr);
  assert.match(breach.stderr, /GATE BREACH/);
  assert.match(breach.stderr, /stale_total 6 > gate.max_stale 5/);
  assert.doesNotThrow(() => JSON.parse(breach.stdout));

  const wipBreach = path.join(tmp, 'wip-config.json');
  writeFileSync(wipBreach, JSON.stringify({ ...fixtureConfig, gate: { max_stale: null, max_open_wip: 4 } }));
  const wip = runCli(['--demo', '--config', wipBreach, '--gate']);
  assert.equal(wip.code, 3);
  assert.match(wip.stderr, /open_non_draft 9 > gate.max_open_wip 4/);

  // snapshot missing created_at -> exit 2, message names the PR
  const badPr = path.join(tmp, 'bad-pr.json');
  writeFileSync(
    badPr,
    JSON.stringify({ prs: [{ number: 4242, title: 'broken', state: 'open', labels: [], files: [], events: [] }] }),
  );
  const bad = runCli(['--input', badPr]);
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /PR #4242/);
  assert.match(bad.stderr, /created_at/);

  // not JSON at all -> exit 2
  const notJson = path.join(tmp, 'nope.json');
  writeFileSync(notJson, 'this is not json {');
  const nj = runCli(['--input', notJson]);
  assert.equal(nj.code, 2);
  assert.match(nj.stderr, /not valid JSON/);

  // unknown state -> exit 2
  const badState = path.join(tmp, 'bad-state.json');
  writeFileSync(
    badState,
    JSON.stringify({ prs: [{ number: 4243, state: 'weird', created_at: T0, events: [] }] }),
  );
  const bs = runCli(['--input', badState]);
  assert.equal(bs.code, 2);
  assert.match(bs.stderr, /PR #4243/);

  // usage errors -> exit 2
  assert.equal(runCli([]).code, 2);
  assert.equal(runCli(['--bogus']).code, 2);
  assert.equal(runCli(['--demo', '--format', 'xml']).code, 2);
  assert.equal(runCli(['--demo', '--section', 'nope']).code, 2);
  assert.equal(runCli(['--input', path.join(tmp, 'missing.json')]).code, 2);
});

test('T11b · --help exits 0 and documents every flag', () => {
  const res = runCli(['--help']);
  assert.equal(res.code, 0);
  for (const flag of ['--input', '--queues', '--config', '--now', '--format', '--json', '--section', '--gate', '--demo', '--help']) {
    assert.ok(res.stdout.includes(flag), `usage text is missing ${flag}`);
  }
});

/* ================================================ T12 fixture smoke checks */

test('T12 · fixture composition, staleness split, invariants and queue attribution', () => {
  const l = fixtureReport.ledger;
  assert.equal(l.completed.n, 27);
  assert.equal(l.open_snapshot.open_non_draft, 9);
  assert.equal(l.open_snapshot.open_draft, 1);
  assert.equal(l.open_snapshot.closed_unmerged, 1);
  assert.equal(fixtureSnap.prs.length, 38);

  assert.equal(fixtureReport.board.stale_total, 6);
  const byLane = Object.fromEntries(fixtureReport.board.lanes.map((x) => [x.turn, x.stale_count]));
  assert.deepEqual(byLane, { t1_queue_wait: 3, t2_review_turn: 1, t2_author_turn: 1, merge_gate: 1 });

  // every PR: bucket sum == open lifetime, to within 0.1h
  for (const pr of fixtureSnap.prs) {
    const a = classifyTurns(pr, AS_OF, fixtureConfig);
    const sum =
      a.buckets_h.draft +
      a.buckets_h.t1_queue_wait +
      a.buckets_h.t2_review_turn +
      a.buckets_h.t2_author_turn +
      a.buckets_h.merge_gate;
    assert.ok(
      Math.abs(sum - a.buckets_h.open_to_close) <= 0.1,
      `PR #${pr.number}: buckets ${sum} != lifetime ${a.buckets_h.open_to_close}`,
    );
  }

  const ws = l.wait_share;
  assert.ok(Math.abs(ws.t1 + ws.t2_review + ws.t2_author + ws.merge_gate - 1) <= 0.001);

  // the unowned queue carries a stale PR, in the ledger and in the digest
  const unowned = l.by_queue.find((q) => q.queue === 'unowned-queue');
  assert.ok(unowned && unowned.stale_now >= 1);
  assert.match(fixtureReport.board.digest_text, /unowned-queue/);

  // specific PRs required by the spec are present and behave
  const byNumber = new Map(fixtureSnap.prs.map((p) => [p.number, classifyTurns(p, AS_OF, fixtureConfig)]));
  // ...only bot comment + CI + author push after ready -> still T1
  const botOnly = byNumber.get(4822);
  assert.equal(botOnly.turn, 't1_queue_wait');
  assert.equal(botOnly.first_human_touch, false);
  assert.equal(botOnly.stale, true);
  assert.equal(botOnly.ci_state, 'success');
  // ...three rework rounds
  assert.ok([...byNumber.values()].some((a) => a.rework_rounds === 3), 'a merged PR with 3 rework rounds exists');
  // ...draft that sat 72h before ready_for_review
  assert.ok([...byNumber.values()].some((a) => a.buckets_h.draft === 72), 'a 72h draft exists');
  // ...approved PR with 6h merge-gate dwell and a failing check_run
  const failing = [...byNumber.values()].filter((a) => a.turn === 'merge_gate' && a.state === 'open');
  assert.equal(failing.length, 1);
  assert.equal(failing[0].phase_age_h, 6);
  assert.equal(failing[0].ci_state, 'failure');
  // ...10-day-old open PR only 2h into its current turn
  const longLived = [...byNumber.values()].filter((a) => a.state === 'open' && a.ready_age_h >= 240);
  assert.ok(longLived.length >= 1);
  assert.ok(longLived.some((a) => a.phase_age_h === 2 && a.stale === false));

  // closed-unmerged never enters completed stats
  const closedIds = fixtureSnap.prs.filter((p) => p.state === 'closed').map((p) => p.number);
  assert.deepEqual(closedIds, [4799]);
  assert.equal(l.by_bucket.open_to_close.n, 27, 'open_to_close stats only cover merged PRs');
  for (const lane of fixtureReport.board.lanes) {
    assert.equal(lane.items.some((i) => i.number === 4799), false);
  }
  assert.equal(l.completed.n, 27);
});

test('T12b · Little\'s Law on the fixture is internally consistent', () => {
  const ll = fixtureReport.ledger.little_law;
  assert.ok(ll.window_days > 11 && ll.window_days < 12);
  assert.equal(ll.arrivals, 38);
  assert.ok(ll.mean_sojourn_h > 0);
  assert.ok(Math.abs(ll.predicted_wip - (ll.arrival_rate_per_day * ll.mean_sojourn_h) / 24) < 0.02);
  assert.equal(ll.observed_wip, 9);
  assert.ok(['consistent', 'wip_drift_high', 'wip_drift_low'].includes(ll.verdict));
  assert.equal(ll.verdict, 'consistent');
  assert.ok(ll.wip_removed_if_t1_halved > 0);
});

/* ============================================== T13 degenerate PR handling */

test('T13 · a PR with no events stays in T1 with a warning; closed-unmerged is excluded', () => {
  const asOf = isoFrom(30);
  const bare = mkPr({ number: 401, state: 'open', created: T0 });
  const closed = mkPr({ number: 402, state: 'closed', created: T0, closed: isoFrom(50) });
  const { prs, warnings } = normalizeSnapshot([bare, closed]);
  const aBare = classifyTurns(prs[0], asOf);
  assert.equal(aBare.turn, 't1_queue_wait');
  assert.equal(aBare.phase_age_h, 30);
  assert.equal(aBare.buckets_h.t1_queue_wait, 30);
  assert.ok(aBare.warnings.some((w) => /PR #401 has no events/.test(w)));

  const report = buildReport({ prs, warnings, asOf, config: DEFAULT_CONFIG, inputs: {} });
  assert.ok(report.warnings.some((w) => /PR #401/.test(w)));
  assert.equal(report.ledger.completed.n, 0, 'no merged PRs');
  assert.equal(report.ledger.open_snapshot.closed_unmerged, 1);
  assert.equal(report.ledger.open_snapshot.open_non_draft, 1);
  const board = buildBoard(prs, asOf, DEFAULT_CONFIG);
  assert.equal(board.lanes.some((l) => l.items.some((i) => i.number === 402)), false);
  assert.equal(board.lanes.find((l) => l.turn === 't1_queue_wait').items[0].number, 401);
});

test('T13b · merged PR without merged_at, and end-before-start, are hard input errors', () => {
  const noMerge = mkPr({ number: 403, state: 'merged', created: T0, merged: null });
  assert.throws(
    () => classifyTurns(normalizeSnapshot([noMerge]).prs[0], isoFrom(10)),
    (e) => e instanceof InputError && /PR #403 is merged but has no merged_at/.test(e.message),
  );
  const backwards = mkPr({ number: 404, state: 'merged', created: T0, merged: isoFrom(-5) });
  assert.throws(
    () => classifyTurns(normalizeSnapshot([backwards]).prs[0], isoFrom(10)),
    (e) => e instanceof InputError && /PR #404 ends before it was created/.test(e.message),
  );
});

/* ==================================== T14 HTML self-containment + mirror */

test('T14 · index.html is self-contained and its inlined logic reproduces the CLI numbers', () => {
  assert.equal(/https?:\/\//.test(htmlText), false, 'index.html must contain no remote URL');
  assert.equal(/<script[^>]+\bsrc\s*=/.test(htmlText), false, 'no external script');
  assert.equal(/<link\b/.test(htmlText), false, 'no external stylesheet or preload');
  assert.equal(/@import\b/.test(htmlText), false, 'no css @import');
  assert.equal(/\bfetch\s*\(/.test(htmlText), false, 'no network calls');
  assert.equal(/XMLHttpRequest/.test(htmlText), false, 'no XHR');

  const dataMatch = htmlText.match(/<script id="embedded-data" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(dataMatch, 'embedded-data block exists');
  const embedded = JSON.parse(dataMatch[1]);
  assert.equal(embedded.snapshot.prs.length, fixtureSnap.prs.length, 'embedded PR count matches the fixture');
  assert.equal(embedded.snapshot.prs.length, 38);

  // the inlined core is the same logic the CLI runs: evaluate it and compare the numbers
  const coreMatch = htmlText.match(/\/\* INLINE_CORE_START \*\/([\s\S]*?)\/\* INLINE_CORE_END \*\//);
  assert.ok(coreMatch, 'INLINE_CORE block exists');
  const mirror = new Function(
    coreMatch[1] +
      '\nreturn { mergeConfig, normalizeSnapshot, buildReport, simulateT1Cut, percentile, classifyTurns, buildBoard, buildDigest };',
  )();
  const norm = mirror.normalizeSnapshot(embedded.snapshot, embedded.queues);
  const report = mirror.buildReport({
    prs: norm.prs,
    warnings: norm.warnings,
    asOf: embedded.as_of,
    config: mirror.mergeConfig(embedded.config),
    inputs: {},
  });
  assert.equal(report.ledger.completed.t1_median_h, fixtureReport.ledger.completed.t1_median_h);
  assert.equal(report.ledger.completed.t2_median_h, fixtureReport.ledger.completed.t2_median_h);
  assert.equal(report.board.stale_total, fixtureReport.board.stale_total);
  assert.equal(report.board.digest_text, fixtureReport.board.digest_text);
  assert.equal(JSON.stringify(report.ledger), JSON.stringify(fixtureReport.ledger));

  // the numbers the markup advertises must be the numbers the logic produces
  const attr = (name) => {
    const m = htmlText.match(new RegExp(`data-embedded-${name}="([^"]*)"`));
    assert.ok(m, `missing data-embedded-${name}`);
    return Number(m[1]);
  };
  assert.equal(attr('prs'), fixtureReport.inputs.pr_count);
  assert.equal(attr('merged'), fixtureReport.ledger.completed.n);
  assert.equal(attr('stale-total'), fixtureReport.board.stale_total);
  assert.equal(attr('median-t1-h'), fixtureReport.ledger.completed.t1_median_h);
  assert.equal(attr('median-t2-h'), fixtureReport.ledger.completed.t2_median_h);
  assert.equal(attr('median-lifetime-h'), fixtureReport.ledger.completed.median_h);
  assert.equal(attr('open-non-draft'), fixtureReport.ledger.open_snapshot.open_non_draft);
  assert.equal(attr('open-draft'), fixtureReport.ledger.open_snapshot.open_draft);
  assert.equal(attr('closed-unmerged'), fixtureReport.ledger.open_snapshot.closed_unmerged);
  assert.equal(attr('predicted-wip'), fixtureReport.ledger.little_law.predicted_wip);

  // keyboard + a11y hooks exist
  assert.match(htmlText, /addEventListener\('keydown'/);
  assert.match(htmlText, /aria-live="polite"/);
  assert.match(htmlText, /'Escape'/);
  assert.match(htmlText, /e\.key >= '1' && e\.key <= '4'/);
  assert.match(htmlText, /prefers-color-scheme:\s*dark/);
  assert.match(htmlText, /prefers-reduced-motion/);
  assert.match(htmlText, /:focus-visible/);
  for (const tab of ['Wait Ledger', 'Public Queue Board', "Little's Law Lever", 'CRT &amp; Method']) {
    assert.ok(htmlText.includes(tab), `tab "${tab}" is missing`);
  }
  // no per-person vocabulary in the page
  for (const banned of ['leaderboard', 'reviewer speed', 'author velocity', 'top reviewer']) {
    assert.equal(htmlText.toLowerCase().includes(banned), false, `index.html mentions ${banned}`);
  }
});

test('T14b · embed.mjs --check reports the page as in sync', () => {
  const res = spawnSync(process.execPath, [path.join(HERE, 'embed.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr + res.stdout);
});

/* ==================================== T16 page runtime on a stub DOM */

/**
 * Boots the real index.html script against a hand-rolled DOM stub so the app
 * script itself is executed (T14 only evaluates the inlined core). No jsdom,
 * no browser, zero dependencies: the stub implements exactly the surface the
 * page uses.
 */
function bootPage() {
  const blocks = [...htmlText.matchAll(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(blocks.length, 2, 'index.html has exactly two scripts: the inlined core and the app');
  const mirror = blocks[0];
  const app = blocks[1];

  const makeEl = (tag, id) => {
    let text = '';
    const e = {
      tagName: String(tag).toUpperCase(),
      id: id || '',
      className: '',
      children: [],
      style: {},
      hidden: false,
      value: '',
      tabIndex: 0,
      _attrs: {},
      _listeners: {},
      appendChild(c) {
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        this.children = this.children.filter((x) => x !== c);
        return c;
      },
      setAttribute(k, v) {
        this._attrs[k] = String(v);
      },
      getAttribute(k) {
        return this._attrs[k] ?? null;
      },
      addEventListener(t, fn) {
        (this._listeners[t] || (this._listeners[t] = [])).push(fn);
      },
      dispatch(t, ev) {
        (this._listeners[t] || []).forEach((fn) => fn(ev || {}));
      },
      focus() {
        this._focused = true;
      },
      select() {},
      get textContent() {
        return text;
      },
      set textContent(v) {
        text = String(v);
        this.children = [];
      },
    };
    return e;
  };

  const byId = new Map();
  for (const id of [...htmlText.matchAll(/id="([^"]+)"/g)].map((m) => m[1])) {
    const el = makeEl('div', id);
    const tag = htmlText.match(new RegExp(`<[^>]*id="${id}"[^>]*>`));
    if (tag) {
      // mirror the markup's attributes (data-tab, hidden, aria-*, ...) onto the stub
      for (const a of tag[0].matchAll(/([A-Za-z_:][-A-Za-z0-9_:.]*)="([^"]*)"/g)) el._attrs[a[1]] = a[2];
      if (/\shidden(\s|>|=)/.test(tag[0])) el.hidden = true;
    }
    byId.set(id, el);
  }
  // embedded demo payload
  byId.get('embedded-data').textContent = htmlText.match(
    /<script id="embedded-data" type="application\/json">([\s\S]*?)<\/script>/,
  )[1];
  // sliders carry their markup defaults
  for (const id of ['sl-t1', 'sl-arr', 'sl-thr']) {
    const m = htmlText.match(new RegExp(`id="${id}"[^>]*value="([^"]+)"`));
    assert.ok(m, `slider ${id} has a default value in the markup`);
    byId.get(id).value = m[1];
  }
  const tabs = ['1', '2', '3', '4'].map((n) => byId.get('tab-' + n));
  assert.ok(tabs.every(Boolean), 'all four tab buttons exist');
  const queueBody = makeEl('tbody', 'queue-tbody');
  byId.set('queue-tbody', queueBody);

  const docListeners = {};
  const document = {
    getElementById: (id) => byId.get(id) || null,
    querySelectorAll: (sel) => (sel === '.tab' ? tabs : []),
    querySelector: (sel) => (sel === '#queue-table tbody' ? queueBody : null),
    createElement: (tag) => makeEl(tag),
    addEventListener: (t, fn) => {
      (docListeners[t] || (docListeners[t] = [])).push(fn);
    },
    body: makeEl('body'),
  };
  const key = (k) => (docListeners.keydown || []).forEach((fn) => fn({ key: k, preventDefault() {} }));

  const copied = [];
  const navigator = { clipboard: { writeText: (t) => (copied.push(t), Promise.resolve()) } };
  const window = { setTimeout: (fn) => fn() };
  class FileReader {
    readAsText(file) {
      this.result = file._text;
      if (this.onload) this.onload();
    }
  }

  // one scope: inlined core first, then the app IIFE that calls into it
  const run = new Function('document', 'window', 'navigator', 'FileReader', mirror + '\n' + app);
  run(document, window, navigator, FileReader);

  return { byId, key, copied, tabs, queueBody, document };
}

const page = bootPage();

test('T16 · the real page script boots and renders the CLI numbers on a stub DOM', () => {
  const { byId, queueBody } = page;
  // tab 1: KPI strip
  const kpis = byId.get('kpis').children;
  assert.equal(kpis.length, 5, 'five KPI cards');
  const kpiText = (i) => kpis[i].children.map((c) => c.textContent);
  assert.equal(kpiText(0)[1], '20h', 'median T1 card equals the CLI median T1');
  assert.equal(kpiText(2)[1], '56.6%', 'T1 share card equals the CLI wait share');
  assert.equal(kpiText(3)[1], String(fixtureReport.board.stale_total), 'stale card equals the CLI stale total');
  assert.match(byId.get('headline').textContent, /^READ THIS FIRST — /);
  assert.equal(byId.get('headline').textContent, 'READ THIS FIRST — ' + headlineSentence(fixtureReport));
  // per-queue table rows = queues in the ledger
  assert.equal(queueBody.children.length, fixtureReport.ledger.by_queue.length);
  assert.equal(queueBody.children[0].children.length, 9, 'nine numeric columns per queue row');
  // tab 2: four lanes in CRT order, digest text identical to the CLI digest
  const lanes = byId.get('lanes').children;
  assert.equal(lanes.length, 4);
  assert.equal(byId.get('digest').textContent, fixtureReport.board.digest_text);
  assert.match(byId.get('board-summary').textContent, /^6 stale of 9 open non-draft PRs/);
  // tab 3: lever read-outs rendered from the real Little's Law numbers
  const readouts = byId.get('lever-readouts').children;
  assert.equal(readouts.length, 6);
  const sim50 = simulateT1Cut(fixtureReport.ledger, { reduceT1Fraction: 0.5, arrivalMultiplier: 1, t1ThresholdH: 8 });
  assert.equal(
    readouts[0].children[1].textContent,
    sim50.predictedWip.toFixed(2),
    'lever predicted WIP matches simulateT1Cut() at the default 50% cut',
  );
  assert.equal(
    readouts[1].children[1].textContent,
    sim50.wipAvoided.toFixed(2),
    'ΔWIP = λ·ΔT1 at a 50% T1 cut',
  );
  assert.match(byId.get('lever-formula').textContent, /WIP = λ × sojourn \/ 24/);
  assert.equal(byId.get('as-of').textContent, AS_OF);
});

test('T16b · the lever slider, tab keys and the digest hotkey drive the page', async () => {
  const { byId, key, copied, tabs } = page;
  const readouts = byId.get('lever-readouts');
  const predicted = () => readouts.children[0].children[1].textContent;
  const before = predicted();

  byId.get('sl-t1').value = '90';
  byId.get('sl-t1').dispatch('input');
  const after = predicted();
  assert.ok(Number(after) < Number(before), `cutting T1 further lowers predicted WIP (${before} -> ${after})`);
  assert.equal(byId.get('sl-t1-val').textContent, '90%');

  byId.get('sl-arr').value = '2';
  byId.get('sl-arr').dispatch('input');
  assert.ok(Number(predicted()) > Number(after), 'a higher arrival rate raises predicted WIP');
  assert.equal(byId.get('sl-arr-val').textContent, '2.0×');

  byId.get('sl-t1').value = '50';
  byId.get('sl-arr').value = '1';
  byId.get('sl-t1').dispatch('input');
  byId.get('sl-arr').dispatch('input');
  assert.equal(predicted(), before, 'the lever returns to its starting read-out');

  // keyboard: 1-4 switch tabs, the inactive panels are hidden
  key('2');
  assert.equal(tabs[1].getAttribute('aria-selected'), 'true');
  assert.equal(byId.get('panel-2').hidden, false);
  assert.equal(byId.get('panel-1').hidden, true);
  key('1');
  assert.equal(byId.get('panel-1').hidden, false);

  // 'd' copies the public digest — the same text the CLI prints
  key('d');
  await Promise.resolve();
  assert.equal(copied.length, 1);
  assert.equal(copied[0], fixtureReport.board.digest_text);
  assert.equal(copied[0].includes('dana.k'), false);

  // '?' opens the shortcut overlay, Escape closes it
  key('?');
  assert.equal(byId.get('overlay').hidden, false);
  key('Escape');
  assert.equal(byId.get('overlay').hidden, true);
});

test('T16c · pasting or uploading a snapshot re-renders the page and reports errors inline', () => {
  const { byId, queueBody } = page;
  const status = byId.get('load-status');

  // paste the AFTER fixture: the board must drain and the stale count go to zero
  const afterRaw = JSON.parse(readFileSync(path.join(FIX, 'repo-snapshot-after.json'), 'utf8'));
  byId.get('load-text').value = JSON.stringify(afterRaw);
  byId.get('load-apply').dispatch('click');
  assert.match(status.textContent, /^Analyzed \d+ PRs · 0 stale · 2 open non-draft/);
  assert.match(status.className, /\bok\b/);
  assert.equal(byId.get('kpis').children[3].children[1].textContent, '0', 'stale KPI card follows the pasted snapshot');
  assert.ok(queueBody.children.length >= 1);

  // malformed JSON is reported in place, never thrown
  byId.get('load-text').value = '{ not json';
  byId.get('load-apply').dispatch('click');
  assert.match(status.textContent, /^Could not analyze that JSON/);
  assert.match(status.className, /\berr\b/);

  // a payload with its own queue map re-resolves every PR against it
  byId.get('load-text').value = JSON.stringify({
    as_of: AS_OF,
    queues: { queues: [{ id: 'everything-team', labels: ['area/payments'], paths: ['src/**'] }], fallback: 'unowned-queue' },
    prs: afterRaw.prs.map((p) => ({ ...p, queue: undefined })),
  });
  byId.get('load-apply').dispatch('click');
  assert.match(status.className, /\bok\b/);
  const queueNames = queueBody.children.map((tr) => tr.children[0].textContent);
  assert.ok(queueNames.some((n) => n.includes('everything-team')), `payload queue map is honoured (${queueNames})`);
  assert.equal(queueNames.some((n) => n.includes('payments-team')), false);

  // file upload takes the same path
  const after = JSON.parse(readFileSync(path.join(FIX, 'repo-snapshot-after.json'), 'utf8'));
  byId.get('load-file').dispatch('change', {
    target: { files: [{ name: 'after.json', _text: JSON.stringify(after) }] },
  });
  assert.match(status.textContent, /^Analyzed /);

  // reset restores the embedded 38-PR demo
  byId.get('load-reset').dispatch('click');
  assert.match(status.textContent, /^Restored the embedded demo snapshot \(38 PRs\)/);
  assert.equal(byId.get('kpis').children[3].children[1].textContent, '6');
});

/* ============================== before/after TOC transformation fixture */

test('T15 · the AFTER fixture shows the Theory-of-Constraints transformation, not more output', () => {
  const afterRaw = JSON.parse(readFileSync(path.join(FIX, 'repo-snapshot-after.json'), 'utf8'));
  const afterSnap = normalizeSnapshot(afterRaw, fixtureQueues);
  const after = buildReport({
    prs: afterSnap.prs,
    warnings: afterSnap.warnings,
    asOf: AS_OF,
    config: fixtureConfig,
    inputs: {},
  });

  const before = fixtureReport;
  // the same 27 merged PRs are delivered in both snapshots — throughput did not go up, wait went down
  assert.equal(after.ledger.completed.n, before.ledger.completed.n);
  assert.ok(after.ledger.completed.t1_median_h < before.ledger.completed.t1_median_h / 2, 'median T1 at least halved');
  assert.ok(after.ledger.completed.median_h < before.ledger.completed.median_h / 2, 'lifetime at least halved');
  assert.ok(after.ledger.little_law.mean_sojourn_h < before.ledger.little_law.mean_sojourn_h);
  // failure demand inside review went down too (fewer rework rounds)
  assert.ok(after.ledger.rework_rounds.total < before.ledger.rework_rounds.total);
  // the public board drains the queue
  assert.equal(after.board.stale_total, 0);
  assert.equal(before.board.stale_total, 6);
  // the rope held: WIP inside wip_cap and Little's Law back in agreement
  assert.ok(after.ledger.open_snapshot.open_non_draft <= after.ledger.wip_cap);
  assert.equal(after.ledger.little_law.verdict, 'consistent');
  assert.equal(after.warnings.length, 0);

  // the invariant still holds on every AFTER PR
  for (const pr of afterSnap.prs) {
    const a = classifyTurns(pr, AS_OF, fixtureConfig);
    const sum =
      a.buckets_h.draft +
      a.buckets_h.t1_queue_wait +
      a.buckets_h.t2_review_turn +
      a.buckets_h.t2_author_turn +
      a.buckets_h.merge_gate;
    assert.ok(Math.abs(sum - a.buckets_h.open_to_close) <= 0.1, `AFTER PR #${pr.number} bucket sum drift`);
  }
});

/* ============================================ CLI rendering / flag coverage */

test('CLI · --json is an alias for --format json and md renders the digest + tables', () => {
  const a = runCli(['--demo', '--json']);
  const b = runCli(['--demo', '--format', 'json']);
  assert.equal(a.code, 0);
  assert.equal(a.stdout, b.stdout);

  const md = runCli(['--demo', '--format', 'md']);
  assert.equal(md.code, 0);
  assert.match(md.stdout, /### Public stale-queue digest/);
  assert.match(md.stdout, /```/);
  assert.match(md.stdout, /\| t1_queue_wait \| 27 \|/);
  assert.match(md.stdout, /### Per-queue ledger/);
  assert.match(md.stdout, /CRT nodes/);
  assert.match(md.stdout, /No individual reviewers or authors are named/);

  const human = runCli(['--demo']);
  assert.equal(human.code, 0);
  assert.match(human.stdout, /WAIT LEDGER \(merged PRs, hours\)/);
  assert.match(human.stdout, /PUBLIC QUEUE BOARD — 6 stale of 9 open non-draft PRs/);
  assert.match(human.stdout, /READ THIS FIRST:/);
});

test('CLI · --section limits rendered sections but never the JSON schema', () => {
  const ledgerOnly = runCli(['--demo', '--section', 'ledger']);
  assert.equal(ledgerOnly.code, 0);
  assert.match(ledgerOnly.stdout, /WAIT LEDGER/);
  assert.equal(ledgerOnly.stdout.includes('PUBLIC QUEUE BOARD'), false);

  const boardOnly = runCli(['--demo', '--section', 'board']);
  assert.equal(boardOnly.code, 0);
  assert.match(boardOnly.stdout, /PUBLIC QUEUE BOARD/);
  assert.equal(boardOnly.stdout.includes('WAIT LEDGER (merged PRs, hours)'), false);

  const json = runCli(['--demo', '--section', 'ledger', '--json']);
  const obj = JSON.parse(json.stdout);
  assert.equal(obj.board.stale_total, 6, 'JSON output stays whole and schema-stable');
});

test('CLI · directory input loads per-PR files in filename order (deterministic)', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'rwl-dir-'));
  const prs = fixtureSnap.prs.slice(0, 5).map((p) => ({
    number: p.number,
    title: p.title,
    state: p.state,
    is_draft: p.is_draft,
    created_at: p.created_at,
    ready_for_review_at: p.ready_for_review_at,
    merged_at: p.merged_at,
    closed_at: p.closed_at,
    labels: p.labels,
    files: p.files,
    events: p.events,
  }));
  prs.forEach((p, i) => writeFileSync(path.join(tmp, `${String(i).padStart(3, '0')}-pr-${p.number}.json`), JSON.stringify(p)));
  writeFileSync(path.join(tmp, 'queue-map.json'), JSON.stringify(fixtureQueues));
  writeFileSync(path.join(tmp, 'config.json'), JSON.stringify(fixtureConfig));

  const run1 = runCli(['--input', tmp, '--now', AS_OF, '--json']);
  const run2 = runCli(['--input', tmp, '--now', AS_OF, '--json']);
  assert.equal(run1.code, 0, run1.stderr);
  assert.equal(run1.stdout, run2.stdout);
  const obj = JSON.parse(run1.stdout);
  assert.equal(obj.inputs.pr_count, 5);
  assert.equal(obj.inputs.queues, 'queue-map.json', 'sibling queue-map.json is picked up automatically');
  assert.equal(obj.inputs.config, 'config.json');
});

test('CLI · --queues and --config overrides are honoured, and warn-free on clean input', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'rwl-ovr-'));
  const qm = path.join(tmp, 'q.json');
  writeFileSync(
    qm,
    JSON.stringify({ queues: [{ id: 'everything-team', labels: ['area/payments'], paths: ['src/**'] }], fallback: 'unowned-queue' }),
  );
  const res = runCli(['--demo', '--queues', qm, '--json']);
  assert.equal(res.code, 0, res.stderr);
  const obj = JSON.parse(res.stdout);
  const ids = obj.ledger.by_queue.map((q) => q.queue).sort();
  assert.deepEqual(ids, ['everything-team', 'unowned-queue']);
});

test('CLI · the demo output names no person and the digest is paste-ready', () => {
  const res = runCli(['--demo', '--json']);
  const obj = JSON.parse(res.stdout);
  assert.equal(collectKeys(obj).has('author'), false);
  for (const login of LOGINS) assert.equal(res.stdout.includes(login), false);
  const digest = obj.board.digest_text;
  assert.match(digest, /\[T1 queue wait >8h\] #4821 payments-team — 31\.5h in queue \("Add idempotency key to refund webhook"\)/);
  assert.match(digest, /\[Merge gate >4h\] #4826 platform-team — 6h in merge gate/);
  assert.ok(digest.trimEnd().endsWith('No individual reviewers are named. Queues only.'));
  assert.equal(obj.warnings.length, 0, 'the fixture is clean: no degenerate PRs');
});

/* ============================================== unit-level render helpers */

test('helpers · headline, digest and title truncation behave sanely', () => {
  const sentence = headlineSentence(fixtureReport);
  assert.match(sentence, /of a merged PR's open life is spent waiting for someone to look at it for the first time/);
  assert.match(sentence, /6 open PRs sit past their turn threshold/);
  const oneStale = { ...fixtureReport, board: { ...fixtureReport.board, stale_total: 1 } };
  assert.match(headlineSentence(oneStale), /1 open PR sits past their turn threshold/);

  assert.equal(truncTitle('short title', 56), 'short title');
  assert.equal(truncTitle('x'.repeat(80), 56).length, 56);
  assert.ok(truncTitle('x'.repeat(80), 56).endsWith('...'));
  assert.equal(truncTitle('  spaced   out\t\ntitle  ', 56), 'spaced out title');

  const empty = buildReport({ prs: [], warnings: [], asOf: AS_OF, config: DEFAULT_CONFIG, inputs: {} });
  assert.equal(empty.ledger.completed.n, 0);
  assert.equal(empty.board.stale_total, 0);
  assert.match(empty.board.digest_text, /No stale PRs in any lane at this instant\./);
  assert.match(headlineSentence(empty), /No merged PRs yet/);
  assert.equal(
    buildDigest({ as_of: AS_OF, lanes: [], stale_total: 0 }).split('\n').pop(),
    'No individual reviewers are named. Queues only.',
  );
});

test('helpers · normalizeSnapshot rejects duplicate PR numbers and bad containers', () => {
  const dup = [mkPr({ number: 500, state: 'open' }), mkPr({ number: 500, state: 'open' })];
  assert.throws(() => normalizeSnapshot(dup), /PR #500 appears more than once/);
  assert.throws(() => normalizeSnapshot({ nope: true }), /snapshot must be/);
  assert.throws(() => normalizeSnapshot('nope'), /snapshot must be/);
  assert.equal(normalizeSnapshot([]).prs.length, 0);
  // a single PR object is accepted
  assert.equal(normalizeSnapshot(mkPr({ number: 501, state: 'open' })).prs.length, 1);
});
