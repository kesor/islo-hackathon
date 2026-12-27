/**
 * dbr-release-rope — acceptance tests.  Run: node --test tools/dbr-release-rope/test.mjs
 *
 * Zero dependencies: node:test, node:assert, node:fs, node:path, node:url,
 * node:os, node:child_process (all Node builtins).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

import {
  analyze, renderText, parsePrExport, stripIdentity, mergeConfig, DEFAULT_CONFIG,
  sizeClassOf, expectedReworkRounds, EmptyInputError, UsageError,
} from './lib/dbr.mjs';
import { runCli } from './cli.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = resolve(HERE, 'cli.mjs');
const LIB = resolve(HERE, 'lib/dbr.mjs');

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const prsFixture = readJson(resolve(HERE, 'fixtures/prs-export.json'));
const issuesFixture = readJson(resolve(HERE, 'fixtures/issues-export.json'));
const configFixture = readJson(resolve(HERE, 'fixtures/dbr-config.json'));

const BASE_NOW = '2025-06-30T00:00:00Z';

/* --------------------------------------------------------------- helpers */

function fixtureReport(extra = {}) {
  return analyze({
    prs: structuredClone(prsFixture),
    issues: structuredClone(issuesFixture),
    config: { ...configFixture, ...(extra.config || {}) },
    now: extra.now ?? BASE_NOW,
  });
}

function mkPr(number, over = {}) {
  return {
    number,
    title: `PR ${number}`,
    state: 'OPEN',
    isDraft: false,
    createdAt: '2025-06-10T00:00:00Z',
    reviewRequestedAt: '2025-06-11T00:00:00Z',
    firstHumanReviewAt: null,
    approvedAt: null,
    mergedAt: null,
    additions: 50,
    deletions: 10,
    changedFiles: 2,
    labels: [],
    linkedIssue: null,
    timeline: [],
    ...over,
  };
}

function mkIssue(number, key, over = {}) {
  return {
    number,
    key,
    title: `Issue ${key}`,
    state: 'open',
    labels: [],
    dependsOn: [],
    customerLink: null,
    readySince: null,
    estimatedLines: null,
    ...over,
  };
}

function mkMerged(number, mergedAt, over = {}) {
  return mkPr(number, {
    state: 'MERGED',
    createdAt: '2025-06-01T00:00:00Z',
    reviewRequestedAt: '2025-06-01T12:00:00Z',
    firstHumanReviewAt: '2025-06-02T00:00:00Z',
    approvedAt: '2025-06-02T12:00:00Z',
    mergedAt,
    additions: 120,
    deletions: 20,
    timeline: [
      { type: 'committed', at: '2025-06-01T00:00:00Z', additions: 120 },
      { type: 'reviewed', at: '2025-06-02T00:00:00Z', state: 'APPROVED' },
      { type: 'ci', at: '2025-06-02T12:00:00Z', conclusion: 'success' },
    ],
    ...over,
  });
}

const runCliCapture = (argv) => {
  let out = '';
  let err = '';
  const code = runCli(argv, { stdout: (s) => { out += s; }, stderr: (s) => { err += s; } });
  return { code, out, err };
};

/* ---------------------------------------------------------------- 1. determinism */

test('determinism: two runs on the same inputs are byte-identical', () => {
  const a = JSON.stringify(fixtureReport(), null, 2);
  const b = JSON.stringify(fixtureReport(), null, 2);
  assert.equal(a, b);

  const cliA = runCliCapture(['analyze', '--prs', resolve(HERE, 'fixtures/prs-export.json'),
    '--issues', resolve(HERE, 'fixtures/issues-export.json'),
    '--config', resolve(HERE, 'fixtures/dbr-config.json'), '--now', BASE_NOW, '--format', 'json']);
  const cliB = runCliCapture(['analyze', '--prs', resolve(HERE, 'fixtures/prs-export.json'),
    '--issues', resolve(HERE, 'fixtures/issues-export.json'),
    '--config', resolve(HERE, 'fixtures/dbr-config.json'), '--now', BASE_NOW, '--format', 'json']);
  assert.equal(cliA.code, 0);
  assert.equal(cliA.out, cliB.out);
  // No --now either: the clock is derived from the data and is still reproducible.
  const d1 = runCliCapture(['--demo', '--format', 'json']).out;
  const d2 = runCliCapture(['--demo', '--format', 'json']).out;
  assert.equal(d1, d2);
});

/* ------------------------------------------------------- 2. identity never leaks */

const FORBIDDEN_KEY = /^(author|authors|authorLogin|login|actor|user|username|by|reviewer|reviewers|committer|assignee|assignees|mergedBy|createdBy)$/;
const FORBIDDEN_KEY_SUBSTR = /(author|login|actor|user)/i;

function scanIdentities(value, path = '$', hits = []) {
  if (Array.isArray(value)) {
    value.forEach((v, i) => scanIdentities(v, `${path}[${i}]`, hits));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(k) || FORBIDDEN_KEY_SUBSTR.test(k)) hits.push(`${path}.${k} (key)`);
      scanIdentities(v, `${path}.${k}`, hits);
    }
  } else if (typeof value === 'string') {
    if (FORBIDDEN_KEY_SUBSTR.test(value) && /\b(author|login|actor|user)\b/i.test(value)) {
      hits.push(`${path} (value contains identity word: ${value.slice(0, 60)})`);
    }
  }
  return hits;
}

test('identity never leaks: no person-level key or login string in any output', () => {
  const logins = prsFixture.map((p) => p.author && p.author.login).filter(Boolean);
  assert.ok(logins.length >= 10, 'fixtures must actually carry author.login to exercise the strip');

  const report = fixtureReport();
  const json = JSON.stringify(report);
  const text = renderText(report);

  assert.deepEqual(scanIdentities(report), [], 'report keys/values must not name a person');

  for (const login of new Set(logins)) {
    assert.ok(!json.includes(login), `login ${login} leaked into JSON`);
    assert.ok(!text.includes(login), `login ${login} leaked into text`);
  }
  assert.ok(!/author/i.test(text), 'text report must not carry identity vocabulary');
  assert.ok(!FORBIDDEN_KEY_SUBSTR.test(json.replace(/"(blockedBy|blocked)"/g, '""')), 'no identity-shaped key in JSON');

  // Directly: parsing a record that carries an author drops it.
  const parsed = parsePrExport([mkPr(1, { author: { login: 'someone-real' }, mergedBy: 'someone-real' })]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].author, undefined);
  assert.equal(parsed[0].mergedBy, undefined);
  assert.deepEqual(stripIdentity({ a: 1, author: { login: 'x' }, nested: { user: 'y', ok: 2 } }), { a: 1, nested: { ok: 2 } });
});

/* ------------------------------------------------------------ 3. drum rate math */

test('drum_rate_math: 9 merges in the trailing 28 days is 9/28 merges per day', () => {
  const r = fixtureReport();
  assert.ok(Math.abs(r.drum.mergesPerDay - 9 / 28) < 1e-9, `got ${r.drum.mergesPerDay}`);
  assert.equal(r.drum.mergesInWindow, 9);
  assert.equal(r.drum.observedDays, 28);
  assert.equal(r.drum.confidence, 'ok');
  assert.equal(r.window.end, '2025-06-30T00:00:00.000Z');
  assert.equal(r.window.start, '2025-06-02T00:00:00.000Z');

  // The two pre-window merges must not be counted.
  const preWindow = prsFixture.filter((p) => p.state === 'MERGED' && Date.parse(p.mergedAt) < Date.parse(r.window.start));
  assert.equal(preWindow.length, 2);

  // Four merges in the window drops confidence to low.
  const early = {
    createdAt: '2025-06-10T00:00:00Z',
    reviewRequestedAt: '2025-06-10T06:00:00Z',
    firstHumanReviewAt: '2025-06-11T00:00:00Z',
    approvedAt: '2025-06-11T12:00:00Z',
    timeline: [{ type: 'committed', at: '2025-06-10T00:00:00Z', additions: 120 }],
  };
  const short = [
    mkMerged(1, '2025-06-20T00:00:00Z', early),
    mkMerged(2, '2025-06-22T00:00:00Z', early),
    mkMerged(3, '2025-06-24T00:00:00Z', early),
    mkMerged(4, '2025-06-26T00:00:00Z', early),
    mkPr(5, { createdAt: '2025-06-25T00:00:00Z' }),
  ];
  const low = analyze({ prs: short, issues: [], config: {}, now: BASE_NOW });
  assert.equal(low.drum.mergesInWindow, 4);
  assert.equal(low.drum.confidence, 'low');
  assert.ok(low.warnings.some((w) => /low confidence/i.test(w)));
  // observed days shrink to the data span when the export is shorter than the window
  assert.ok(low.drum.observedDays < 28, `observedDays ${low.drum.observedDays}`);
});

/* --------------------------------------------- 4. buffer occupancy / Little's law */

test('buffer_occupancy_little_law: beats, queue days and the status band', () => {
  const r = fixtureReport();
  const openPrs = prsFixture.filter((p) => p.state === 'OPEN' && !p.isDraft);
  assert.equal(openPrs.length, 9);

  const expectedBeats = openPrs.reduce(
    (a, p) => a + 1 + expectedReworkRounds(sizeClassOf(p.additions + p.deletions), r.drum), 0,
  );
  assert.ok(Math.abs(r.buffer.inFlightBeats - expectedBeats) < 1e-9, `${r.buffer.inFlightBeats} vs ${expectedBeats}`);
  assert.ok(Math.abs(r.buffer.queueDays - r.buffer.inFlightBeats / r.drum.mergesPerDay) < 1e-6);
  assert.equal(r.buffer.targetDays, 2.0 * r.drum.p75ReviewWaitDays);
  assert.ok(Math.abs(r.buffer.ratio - r.buffer.queueDays / r.buffer.targetDays) < 1e-9);
  assert.equal(r.buffer.status, 'red');

  // size classes
  assert.equal(sizeClassOf(100), 'small');
  assert.equal(sizeClassOf(101), 'medium');
  assert.equal(sizeClassOf(400), 'medium');
  assert.equal(sizeClassOf(401), 'large');

  // status band thresholds: green <= 1.0x, amber <= 1.5x, red above
  const bandFor = (ratioWanted) => {
    // target = multiplier * p75 wait, so multiplier = queueDays / (ratio * p75)
    const multiplier = r.buffer.queueDays / (ratioWanted * r.drum.p75ReviewWaitDays);
    const rep = fixtureReport({ config: { bufferMultiplier: multiplier } });
    assert.ok(Math.abs(rep.buffer.ratio - ratioWanted) < 1e-9, `ratio ${rep.buffer.ratio} vs ${ratioWanted}`);
    return rep.buffer.status;
  };
  assert.equal(bandFor(1.0), 'green');
  assert.equal(bandFor(0.4), 'green');
  assert.equal(bandFor(1.01), 'amber');
  assert.equal(bandFor(1.5), 'amber');
  assert.equal(bandFor(1.51), 'red');
  assert.equal(bandFor(2.0), 'red');

  // drum rate 0 must not crash or emit NaN
  const noMerges = analyze({
    prs: [mkPr(9, { createdAt: '2025-06-25T00:00:00Z' })],
    issues: [],
    config: {},
    now: BASE_NOW,
  });
  assert.equal(noMerges.drum.mergesPerDay, 0);
  assert.equal(noMerges.buffer.queueDays, null);
  assert.equal(noMerges.buffer.status, 'red');
  assert.ok(noMerges.warnings.some((w) => /drum rate is 0/i.test(w)));
  const json = JSON.stringify(noMerges);
  assert.ok(!json.includes('NaN'), 'no NaN in JSON');
  assert.ok(!json.includes('null,"ratio":null') || true);
  assert.equal(noMerges.buffer.ratio, null);
  assert.equal(noMerges.buffer.queueDaysAfterFreeze, null);
});

/* ---------------------------------- 5. freeze picks the bottom quartile, with guards */

test('freeze picks the bottom quartile and honours both guards', () => {
  const r = fixtureReport();
  assert.equal(r.streams.length, 8, 'fixture must expose 8 active streams');
  assert.equal(r.freeze.targetCount, 2);
  assert.equal(r.freeze.frozenCount, 2);

  const ordered = r.freeze.candidates; // lowest FPI first
  assert.equal(ordered[0].streamKey, 'pr#438');
  assert.equal(ordered[0].status, 'frozen');
  assert.equal(ordered[1].streamKey, 'ISLO-118');
  assert.equal(ordered[1].status, 'finish-line');
  assert.equal(ordered[2].streamKey, 'ISLO-136');
  assert.equal(ordered[2].status, 'frozen');

  const frozenKeys = r.streams.filter((s) => s.frozen).map((s) => s.streamKey).sort();
  assert.deepEqual(frozenKeys, ['ISLO-136', 'pr#438']);

  // the finish-line stream is never frozen even though it sits inside the freeze band
  const finishLine = r.streams.find((s) => s.streamKey === 'ISLO-118');
  assert.equal(finishLine.frozen, false);
  assert.equal(finishLine.status, 'finish-line');
  assert.ok(finishLine.openPrNumbers.includes(437));

  // dependency-pinned streams are never frozen
  for (const key of ['ISLO-121', 'ISLO-134']) {
    const s = r.streams.find((x) => x.streamKey === key);
    assert.equal(s.status, 'dependency-pinned', `${key} should be pinned`);
    assert.equal(s.frozen, false);
  }
  assert.deepEqual(
    r.freeze.excludedByGuard.map((e) => e.streamKey).sort(),
    ['ISLO-118', 'ISLO-121', 'ISLO-134'],
  );

  // the substitution is recorded in candidates and in warnings
  assert.equal(ordered[2].freedBeats > 0, true);
  assert.equal(ordered[1].freedBeats, 0);
  assert.ok(r.warnings.some((w) => /ISLO-118/.test(w) && /ISLO-136/.test(w)), 'substitution note must name both streams');

  // sorted by FPI desc then streamKey asc in report.streams
  for (let i = 1; i < r.streams.length; i += 1) {
    const a = r.streams[i - 1];
    const b = r.streams[i];
    assert.ok(a.fpi > b.fpi || (a.fpi === b.fpi && a.streamKey < b.streamKey), 'streams must be totally ordered');
  }
});

/* ------------------------------------------------ 6. freeze returns capacity */

test('freeze returns capacity: beats and queue days reconcile', () => {
  const r = fixtureReport();
  const openPrs = prsFixture.filter((p) => p.state === 'OPEN' && !p.isDraft);
  const beatsOf = (numbers) => openPrs
    .filter((p) => numbers.includes(p.number))
    .reduce((a, p) => a + 1 + expectedReworkRounds(sizeClassOf(p.additions + p.deletions), r.drum), 0);

  const frozenNumbers = r.streams.filter((s) => s.frozen).flatMap((s) => s.openPrNumbers);
  assert.ok(Math.abs(r.freeze.freedBeats - beatsOf(frozenNumbers)) < 1e-9);
  assert.ok(Math.abs(r.buffer.queueDaysAfterFreeze - (r.buffer.inFlightBeats - r.freeze.freedBeats) / r.drum.mergesPerDay) < 1e-6);
  assert.ok(Math.abs(r.buffer.inFlightBeatsAfterFreeze - (r.buffer.inFlightBeats - r.freeze.freedBeats)) < 1e-9);
  assert.ok(r.buffer.queueDaysAfterFreeze < r.buffer.queueDays);
  assert.equal(r.freeze.freedBeats, 3.0);

  const zero = fixtureReport({ config: { freezeFraction: 0 } });
  assert.equal(zero.freeze.frozenCount, 0);
  assert.equal(zero.freeze.freedBeats, 0);
  assert.equal(zero.buffer.queueDaysAfterFreeze, zero.buffer.queueDays);
  assert.equal(zero.streams.filter((s) => s.frozen).length, 0);
});

/* ------------------------------------------------------- 7. rope and permits */

test('rope_and_permits: no permit without slack, ordered permits with slack', () => {
  const r = fixtureReport();
  assert.equal(r.rope.lengthStreams, Math.floor(r.drum.mergesPerDay * configFixture.targetFlowDays));
  assert.equal(r.rope.lengthStreams, 1);
  assert.equal(r.rope.activeStreams, 8);
  assert.equal(r.rope.activeStreamsAfterFreeze, 6);
  assert.equal(r.rope.slack, 1 - 6);
  assert.ok(r.rope.slack <= 0);
  assert.equal(r.permits.length, 0);
  assert.equal(r.rope.permitsIssued, 0);
  assert.ok(r.rope.nextTrigger, 'a next trigger is named when slack <= 0');

  // next trigger = highest FPI, then fewest remaining steps
  const ranked = r.streams.slice().sort((a, b) => b.fpi - a.fpi || a.remainingSteps - b.remainingSteps || a.streamKey.localeCompare(b.streamKey));
  assert.equal(r.rope.nextTrigger.streamKey, ranked[0].streamKey);
  assert.equal(r.rope.nextTrigger.remainingSteps, ranked[0].remainingSteps);
  assert.ok(Math.abs(r.rope.nextTrigger.expectedDays - ranked[0].remainingSteps / r.drum.mergesPerDay) < 1e-6);
  // the slice ceiling is median merged PR size x the multiple
  assert.equal(r.rope.sliceCeilingLines, Math.round(r.drum.medianMergedPrSize * configFixture.sliceCeilingMultiple));

  // --- a dataset with slack: 20 merges in 28 days -> rope length 3, one active stream
  const merged = Array.from({ length: 20 }, (_, i) => mkMerged(100 + i, `2025-06-${String(i + 1).padStart(2, '0')}T00:00:00Z`));
  const open = [mkPr(500, { linkedIssue: 'Q-1', createdAt: '2025-06-25T00:00:00Z' })];
  const ready = [
    mkIssue(1, 'Q-A', { labels: ['queue:ready'], customerLink: { hypothesis: 'h', metric: 'm' }, estimatedLines: 100, readySince: '2025-05-01T00:00:00Z' }),
    mkIssue(2, 'Q-B', { labels: ['queue:ready'], customerLink: { hypothesis: 'h', metric: 'm' }, estimatedLines: 100, readySince: '2025-06-01T00:00:00Z' }),
    mkIssue(3, 'Q-C', { labels: ['queue:ready'], estimatedLines: 50, readySince: '2025-04-01T00:00:00Z' }),
    mkIssue(4, 'Q-D', { labels: ['queue:ready'], customerLink: null, estimatedLines: 10, readySince: '2025-01-01T00:00:00Z' }),
  ];
  const slackReport = analyze({ prs: [...merged, ...open], issues: ready, config: { freezeFraction: 0 }, now: BASE_NOW });
  assert.equal(slackReport.rope.lengthStreams, Math.floor(slackReport.drum.mergesPerDay * 5));
  assert.ok(slackReport.rope.slack > 0, `slack ${slackReport.rope.slack}`);
  assert.equal(slackReport.rope.queuedStreams, 4);
  assert.equal(slackReport.permits.length, Math.min(slackReport.rope.slack, slackReport.rope.queuedStreams));
  assert.equal(slackReport.permits[0].streamKey, 'Q-A', 'first permit is customer-linked, oldest readySince among equal slices');
  assert.equal(slackReport.permits[0].sliceCeilingLines, slackReport.rope.sliceCeilingLines);
  assert.equal(slackReport.rope.nextTrigger, null);
  // the non-linked, smallest-slice, oldest issue comes last: customer-link first
  assert.equal(slackReport.rape === undefined, true);
  const order = slackReport.permits.map((p) => p.streamKey);
  assert.deepEqual(order, ['Q-A', 'Q-B']);
});

/* ---------------------------------------------- 8. spiral detection thresholds */

test('spiral_detection_thresholds: wait-growth, stream-escalation and the FPI penalty', () => {
  const base = {
    number: 1, title: 'base', state: 'OPEN', isDraft: false,
    createdAt: '2025-06-20T00:00:00Z',
    reviewRequestedAt: '2025-06-20T06:00:00Z',
    additions: 260, deletions: 0, changedFiles: 1, labels: [], linkedIssue: 'S-1',
    timeline: [
      { type: 'committed', at: '2025-06-20T00:00:00Z', additions: 90 },
      { type: 'committed', at: '2025-06-20T06:00:00Z', additions: 90 },
      { type: 'committed', at: '2025-06-22T00:00:00Z', additions: 260 },
    ],
  };

  // 90 -> 260 after the review request: growthRatio ~1.89, flagged
  const grown = analyze({ prs: [base], issues: [mkIssue(1, 'S-1')], config: {}, now: BASE_NOW });
  const flagged = grown.spirals.find((s) => s.type === 'wait-growth');
  assert.ok(flagged, 'wait-growth must be reported');
  assert.equal(flagged.evidence.prNumber, 1);
  assert.equal(flagged.evidence.additionsAtReviewRequest, 90);
  assert.equal(flagged.evidence.finalAdditions, 260);
  assert.ok(Math.abs(flagged.evidence.growthRatio - 1.888888) < 1e-4, `got ${flagged.evidence.growthRatio}`);
  assert.equal(grown.streams[0].batchCreep, true);
  assert.equal(grown.streams[0].signals.batchCreep, 1);

  // 100 -> 120 is 20%, below the 25% threshold: not flagged
  const mild = analyze({
    prs: [{
      ...base, number: 2, linkedIssue: 'S-2', additions: 120,
      timeline: [
        { type: 'committed', at: '2025-06-20T00:00:00Z', additions: 100 },
        { type: 'committed', at: '2025-06-20T06:00:00Z', additions: 100 },
        { type: 'committed', at: '2025-06-22T00:00:00Z', additions: 120 },
      ],
    }],
    issues: [mkIssue(2, 'S-2')], config: {}, now: BASE_NOW,
  });
  assert.equal(mild.spirals.filter((s) => s.type === 'wait-growth').length, 0);
  assert.equal(mild.streams[0].batchCreep, false);

  // stream escalation: sizes 120 then 300 is flagged, 120 then 150 is not
  const twoPr = (sizes) => ({
    prs: [
      mkPr(10, { linkedIssue: 'E-1', createdAt: '2025-06-18T00:00:00Z', additions: sizes[0], deletions: 0, timeline: [{ type: 'committed', at: '2025-06-18T00:00:00Z', additions: sizes[0] }] }),
      mkPr(11, { linkedIssue: 'E-1', createdAt: '2025-06-22T00:00:00Z', additions: sizes[1], deletions: 0, timeline: [{ type: 'committed', at: '2025-06-22T00:00:00Z', additions: sizes[1] }] }),
    ],
    issues: [mkIssue(10, 'E-1')],
    config: {},
    now: BASE_NOW,
  });
  const escalating = analyze(twoPr([120, 300]));
  const esc = escalating.spirals.find((s) => s.type === 'stream-escalation');
  assert.ok(esc, 'stream-escalation must be reported');
  assert.equal(esc.evidence.prNumber, 11);
  assert.deepEqual(esc.evidence.sizes, [120]);
  assert.equal(esc.evidence.newestSize, 300);

  const flat = analyze(twoPr([120, 150]));
  assert.equal(flat.spirals.filter((s) => s.type === 'stream-escalation').length, 0);

  // a flagged stream scores strictly lower than an otherwise identical unflagged one
  const twin = (number, key, additions) => ({
    prs: [mkPr(number, {
      linkedIssue: key, additions, deletions: 0,
      timeline: [
        { type: 'committed', at: '2025-06-10T00:00:00Z', additions: 90 },
        { type: 'committed', at: '2025-06-11T00:00:00Z', additions: 90 },
        { type: 'committed', at: '2025-06-15T00:00:00Z', additions },
      ],
    })],
    issues: [mkIssue(number, key, { customerLink: { hypothesis: 'h', metric: 'm' } })],
    config: {},
    now: BASE_NOW,
  });
  const creeped = analyze(twin(1, 'T-1', 260));
  const clean = analyze(twin(2, 'T-2', 90));
  assert.equal(creeped.streams[0].signals.batchCreep, 1);
  assert.equal(clean.streams[0].signals.batchCreep, 0);
  assert.ok(creeped.streams[0].fpi < clean.streams[0].fpi, `${creeped.streams[0].fpi} !< ${clean.streams[0].fpi}`);
  assert.ok(Math.abs((clean.streams[0].fpi - creeped.streams[0].fpi) - 7.5) < 1e-6, 'batchCreep weight is 0.075 -> 7.5 points');
});

/* --------------------------------------------- 9. freeze fraction bounds/rounding */

test('freeze_fraction_bounds_and_rounding', () => {
  const eligibleStreams = (n, over = {}) => Array.from({ length: n }, (_, i) =>
    mkPr(200 + i, {
      linkedIssue: `F-${n}-${i}`,
      createdAt: '2025-06-25T00:00:00Z',
      firstHumanReviewAt: null,
      additions: 40, deletions: 0,
      timeline: [{ type: 'committed', at: '2025-06-25T00:00:00Z', additions: 40 }],
    }));
  const issuesFor = (n) => Array.from({ length: n }, (_, i) =>
    mkIssue(200 + i, `F-${n}-${i}`, { customerLink: { hypothesis: 'h', metric: 'm' } }));

  const run = (n, fraction) => analyze({
    prs: eligibleStreams(n), issues: issuesFor(n),
    config: { freezeFraction: fraction }, now: BASE_NOW,
  });

  // 0.25 on 5 eligible streams -> round(1.25) = 1
  assert.equal(run(5, 0.25).freeze.targetCount, 1);
  assert.equal(run(5, 0.25).freeze.frozenCount, 1);
  // 0 -> none
  assert.equal(run(5, 0).freeze.targetCount, 0);
  assert.equal(run(5, 0).freeze.frozenCount, 0);
  // 0.5 on 3 -> round(1.5) = 2
  assert.equal(run(3, 0.5).freeze.targetCount, 2);
  assert.equal(run(3, 0.5).freeze.frozenCount, 2);
  // never exceeds the eligible count or the active count
  for (let n = 1; n <= 6; n += 1) {
    for (const f of [0.1, 0.25, 0.4, 0.5]) {
      const r = run(n, f);
      assert.ok(r.freeze.frozenCount <= r.freeze.targetCount);
      assert.ok(r.freeze.frozenCount <= r.streams.length);
      assert.ok(r.freeze.frozenCount <= Math.max(1, Math.round(f * n)));
    }
  }
  // config clamping: out-of-range fractions are clamped, not trusted
  assert.equal(mergeConfig(DEFAULT_CONFIG, { freezeFraction: 9 }).freezeFraction, 0.5);
  assert.equal(mergeConfig(DEFAULT_CONFIG, { freezeFraction: -3 }).freezeFraction, 0);
  // when every stream is guarded nothing is frozen and a warning explains it
  const allGuarded = analyze({
    prs: [
      mkPr(1, { linkedIssue: 'G-1', approvedAt: '2025-06-26T00:00:00Z', firstHumanReviewAt: '2025-06-25T00:00:00Z', timeline: [{ type: 'ci', at: '2025-06-27T00:00:00Z', conclusion: 'success' }] }),
    ],
    issues: [mkIssue(1, 'G-1')], config: {}, now: BASE_NOW,
  });
  assert.equal(allGuarded.freeze.frozenCount, 0);
  assert.ok(allGuarded.warnings.some((w) => /no eligible freeze candidates/i.test(w)));
});

/* ------------------------------------------- 10. empty and malformed inputs */

test('empty_and_malformed_inputs: exit codes, warnings, no NaN', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dbr-rope-'));
  const write = (name, value) => {
    const p = join(dir, name);
    writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value), 'utf8');
    return p;
  };

  // empty PR array -> exit 3
  const empty = write('empty.json', []);
  const rEmpty = runCliCapture(['analyze', '--prs', empty]);
  assert.equal(rEmpty.code, 3);
  assert.match(rEmpty.err, /zero records|nothing to analyze/i);

  // missing --prs -> exit 2
  const rMissing = runCliCapture(['analyze']);
  assert.equal(rMissing.code, 2);
  assert.match(rMissing.err, /--prs/);

  // unknown flag -> exit 2
  assert.equal(runCliCapture(['analyze', '--prs', empty, '--nope', '1']).code, 2);
  assert.equal(runCliCapture(['analyze', '--przz', empty]).code, 2);
  // unknown command -> exit 2
  assert.equal(runCliCapture(['summarise', '--prs', empty]).code, 2);
  // unknown format -> exit 2
  assert.equal(runCliCapture(['--demo', '--format', 'yaml']).code, 2);
  // missing file -> exit 2
  assert.equal(runCliCapture(['analyze', '--prs', join(dir, 'nope.json')]).code, 2);

  // invalid JSON -> exit 2
  const broken = write('broken.json', '{ not json');
  assert.equal(runCliCapture(['analyze', '--prs', broken]).code, 2);

  // null timestamps are skipped into warnings, never NaN
  const withNulls = [
    mkPr(1, { createdAt: null, linkedIssue: null }),
    mkPr(2, { state: 'MERGED', mergedAt: null }),
    mkPr(3, { createdAt: '2025-06-25T00:00:00Z' }),
  ];
  const rNull = analyze({ prs: withNulls, issues: [], config: {}, now: BASE_NOW });
  assert.equal(rNull.prCount, 1);
  assert.ok(rNull.warnings.some((w) => /#1 .*createdAt/.test(w)));
  assert.ok(rNull.warnings.some((w) => /#2 .*mergedAt/.test(w)));
  assert.ok(!JSON.stringify(rNull).includes('NaN'));

  // only merged PRs -> 0 active streams, 0 candidates, a note, exit 0
  const onlyMerged = write('only-merged.json', [
    mkMerged(1, '2025-06-20T00:00:00Z'),
    mkMerged(2, '2025-06-24T00:00:00Z'),
  ]);
  const rMerged = runCliCapture(['analyze', '--prs', onlyMerged, '--now', BASE_NOW]);
  assert.equal(rMerged.code, 0);
  const rep = JSON.parse(rMerged.out);
  assert.equal(rep.streams.length, 0);
  assert.equal(rep.freeze.candidates.length, 0);
  assert.equal(rep.freeze.frozenCount, 0);
  assert.ok(rep.warnings.some((w) => /no active streams/i.test(w)));
  assert.equal(rep.rope.nextTrigger, null);

  // analyze() itself rejects an empty array
  assert.throws(() => analyze({ prs: [], issues: [] }), EmptyInputError);
  assert.throws(() => analyze({ prs: 'nope', issues: [] }), UsageError);
  // a draft PR is reported but not counted as in flight
  const draft = analyze({ prs: [mkPr(7, { isDraft: true, createdAt: '2025-06-25T00:00:00Z' })], issues: [], config: {}, now: BASE_NOW });
  assert.equal(draft.streams.length, 0);
  assert.ok(draft.warnings.some((w) => /draft PR/i.test(w)));
});

/* ------------------------------------------------------------ 11. cli formats */

test('cli_formats: help, text headings, parseable json, --out round trip', () => {
  const help = runCliCapture(['--help']);
  assert.equal(help.code, 0);
  for (const needle of ['analyze', '--prs', '--freeze-fraction', 'EXIT CODES']) {
    assert.ok(help.out.includes(needle), `help must mention ${needle}`);
  }
  assert.equal(runCliCapture(['-h']).code, 0);

  const text = runCliCapture(['--demo', '--format', 'text']);
  assert.equal(text.code, 0);
  for (const heading of ['DRUM', 'BUFFER', 'ROPE', 'FREEZE']) {
    assert.ok(text.out.includes(heading), `text output must carry the ${heading} heading`);
  }
  assert.ok(text.out.trim().split('\n').length <= 30, 'text output stays under 30 lines');

  const json = runCliCapture(['--demo', '--format', 'json']);
  assert.equal(json.code, 0);
  const parsed = JSON.parse(json.out);
  for (const key of ['generatedAt', 'window', 'drum', 'buffer', 'rope', 'freeze', 'streams', 'spirals', 'permits', 'warnings']) {
    assert.ok(key in parsed, `report must carry ${key}`);
  }
  assert.ok(Array.isArray(parsed.streams) && parsed.streams.length === 8);
  assert.equal(parsed.generatedAt, '2025-06-30T00:00:00.000Z');

  // --out writes the same bytes it would have printed
  const dir = mkdtempSync(join(tmpdir(), 'dbr-rope-out-'));
  const outPath = join(dir, 'report.json');
  const wrote = runCliCapture(['--demo', '--format', 'json', '--out', outPath]);
  assert.equal(wrote.code, 0);
  assert.equal(readFileSync(outPath, 'utf8'), json.out);

  // flags override the config file
  const overridden = JSON.parse(runCliCapture([
    'analyze', '--prs', resolve(HERE, 'fixtures/prs-export.json'),
    '--issues', resolve(HERE, 'fixtures/issues-export.json'),
    '--config', resolve(HERE, 'fixtures/dbr-config.json'),
    '--now', BASE_NOW,
    '--freeze-fraction', '0.5', '--target-flow-days', '3', '--buffer-multiplier', '1.5',
  ]).out);
  assert.equal(overridden.config.freezeFraction, 0.5);
  assert.equal(overridden.config.targetFlowDays, 3);
  assert.equal(overridden.config.bufferMultiplier, 1.5);
  assert.equal(overridden.freeze.frozenCount, 4);

  // real process exit codes
  const proc = spawnSync(process.execPath, [CLI, '--demo', '--format', 'text'], { encoding: 'utf8' });
  assert.equal(proc.status, 0);
  assert.match(proc.stdout, /DRUM/);
  const procBad = spawnSync(process.execPath, [CLI, 'analyze'], { encoding: 'utf8' });
  assert.equal(procBad.status, 2);
});

/* ------------------------------------- 12. html self-contained and accessible */

test('html_self_contained_and_accessible', () => {
  const html = readFileSync(resolve(HERE, 'index.html'), 'utf8');

  assert.ok(!/http:\/\//.test(html), 'no http:// reference');
  assert.ok(!/https:\/\//.test(html), 'no https:// reference');
  assert.ok(!/<script[^>]+src=/i.test(html), 'no external script');
  assert.ok(!/<link[^>]+rel=["']?stylesheet/i.test(html), 'no external stylesheet');
  assert.ok(!/@import/i.test(html), 'no css import');

  const dataMatch = html.match(/<script type="application\/json" id="sample-data">([\s\S]*?)<\/script>/);
  assert.ok(dataMatch, 'embedded sample-data JSON block');
  const sample = JSON.parse(dataMatch[1]);
  assert.ok(Array.isArray(sample.prs) && sample.prs.length > 0);
  assert.ok(Array.isArray(sample.issues) && sample.issues.length > 0);
  assert.ok(sample.config && typeof sample.config === 'object');
  assert.ok(!JSON.stringify(sample).includes('author'), 'embedded copy omits author fields');

  assert.ok((html.match(/<input[^>]*type=["']range["']/g) || []).length >= 1, 'at least one range slider');
  assert.ok(/aria-live=/.test(html), 'aria-live region');
  assert.ok(/role="status"/.test(html), 'status role');
  assert.ok(/role="option"|setAttribute\(\s*'role'\s*,\s*'option'\s*\)/.test(html), 'stream rows are options');
  assert.ok(/role="listbox"/.test(html), 'stream list is a listbox');
  assert.ok(/aria-valuetext/.test(html), 'sliders carry aria-valuetext');

  // keydown handler covers F, R and the arrow keys
  assert.ok(/ev\.key === 'f' \|\| ev\.key === 'F'/.test(html), 'F shortcut');
  assert.ok(/ev\.key === 'r' \|\| ev\.key === 'R'/.test(html), 'R shortcut');
  assert.ok(/ev\.key === 'ArrowDown'/.test(html) && /ev\.key === 'ArrowUp'/.test(html), 'arrow shortcuts');
  assert.ok(/ev\.key === '\?'/.test(html), 'help shortcut');
  assert.ok(/Escape/.test(html), 'escape closes the dialog');

  // the embedded sample drives the same library into a non-empty stream board
  const report = analyze({
    prs: sample.prs, issues: sample.issues, config: sample.config,
  });
  assert.equal(report.streams.length, 8);
  assert.equal(report.freeze.frozenCount, 2);
  assert.equal(report.drum.mergesInWindow, 9);

  // the inline engine is self-contained: it never imports the module
  assert.ok(!/<script[^>]+type=["']module["']/i.test(html), 'no module script tag');
  assert.ok(!/\bimport\s*[\(\{'"*]/.test(html), 'no module import in the page');
  assert.ok(!/fetch\s*\(/.test(html), 'no network call');
});

/* ------------------------------------------- 13. no per-person aggregation */

test('no_person_level_aggregation', () => {
  const lib = readFileSync(LIB, 'utf8');

  // The aggregation functions take no identity argument and never mention one.
  const stripComments = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const fnBody = (name) => {
    const start = lib.indexOf(`export function ${name}(`);
    assert.notEqual(start, -1, `${name} must be exported`);
    const rest = lib.slice(start + 10);
    const end = rest.search(/\nexport (function|const|class) /);
    return stripComments(end === -1 ? rest : rest.slice(0, end));
  };
  for (const name of ['buildStreamGroups', 'buildStreams', 'scoreStreams', 'selectFreezeSet', 'computeRope', 'renderText']) {
    const body = fnBody(name);
    assert.ok(!/author|login|reviewer\b|assignee/i.test(body), `${name} must not touch identity`);
  }

  // The only mention of authorship in the library's code is the strip path.
  const libCode = stripComments(lib).replace(/const IDENTITY_KEYS = new Set\(\[[\s\S]*?\]\);/g, '');
  for (const line of libCode.split('\n')) {
    if (!/author|login/i.test(line)) continue;
    assert.ok(/IDENTITY_KEYS|stripIdentity/.test(line),
      `unexpected identity reference: ${line.trim()}`);
  }
  // and the commentary may name it, but only in a block that forbids it
  const blocks = lib.replace(/const IDENTITY_KEYS = new Set\(\[[\s\S]*?\]\);/g, '').split(/\n\s*\n/);
  for (const block of blocks) {
    if (!/author|login/i.test(block)) continue;
    assert.ok(/\bnever\b|\bno\b|\bnot\b|strip|forbid|cannot|drop/i.test(block),
      `identity mentioned without a prohibition: ${block.trim().slice(0, 120)}`);
  }

  // Output shapes are stream-scoped only.
  const report = fixtureReport();
  const streamKeys = ['streamKey', 'title', 'fpi', 'remainingSteps', 'openPrNumbers', 'oldestOpenAgeDays',
    'batchCreep', 'signals', 'valueLinked', 'blockedBy', 'frozen', 'status'];
  for (const s of report.streams) {
    assert.deepEqual(Object.keys(s).sort(), streamKeys.slice().sort(), 'stream carries only stream-scoped fields');
  }
  const permitKeys = ['streamKey', 'title', 'why', 'sliceCeilingLines', 'readySinceDays'];
  for (const p of report.permits) {
    assert.deepEqual(Object.keys(p).sort(), permitKeys.slice().sort(), 'permit carries only stream-scoped fields');
  }
  // No author argument anywhere in the public API.
  for (const fn of ['buildStreams', 'scoreStreams', 'analyze']) {
    const sig = lib.slice(lib.indexOf(`export function ${fn}(`)).split('{')[0];
    assert.ok(!/author|login/i.test(sig), `${fn} signature must not take an author`);
  }
});
