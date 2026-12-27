import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

import {
  SCHEMA_VERSION,
  parseGitLog,
  parseCsv,
  normalizePulls,
  normalizeRequests,
  normalizeHypotheses,
  resolveReceipts,
  classifyEntry,
  resolveChargebacks,
  settleLedger,
  computeHypotheses,
  computeCascades,
  summarizeByPeriod,
  summarizeTotals,
  whatIfReceiptGate,
  renderSummary,
  toCsv,
  buildLedger,
} from './ledger.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const FIXTURE_DIR = path.join(HERE, 'fixtures', 'synthetic-saas');
const CLI = path.join(HERE, 'cli.mjs');
const HTML = path.join(HERE, 'index.html');

function readFixture() {
  return {
    gitLog: fs.readFileSync(path.join(FIXTURE_DIR, 'git-log.txt'), 'utf8'),
    pulls: JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'pulls.json'), 'utf8')),
    requests: JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'requests.json'), 'utf8')),
    hypotheses: JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'hypotheses.json'), 'utf8')),
    outcomes: fs.readFileSync(path.join(FIXTURE_DIR, 'outcomes.csv'), 'utf8'),
    changelog: fs.readFileSync(path.join(FIXTURE_DIR, 'changelog.md'), 'utf8'),
    fixtureName: 'synthetic-saas',
  };
}

function fixtureLedger(options = {}) {
  const inputs = readFixture();
  return buildLedger(inputs, {
    settlementDays: 14,
    asOf: '2026-04-15',
    ...options,
  });
}

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    cwd: options.cwd || REPO_ROOT,
    maxBuffer: 20 * 1024 * 1024,
  });
}

function deepKeys(value, out = []) {
  if (Array.isArray(value)) {
    for (const item of value) deepKeys(item, out);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      deepKeys(v, out);
    }
  }
  return out;
}

function assertNoForbiddenKeys(value) {
  const forbidden = /^(author|authors|user|login|email|reviewer|assignee)$/i;
  const bad = deepKeys(value).filter((k) => forbidden.test(k));
  assert.deepEqual(bad, [], `forbidden individual-level keys found: ${bad.join(', ')}`);
}

const FIXTURE_ENTRY_KEYS = [
  'pr',
  'merged_at',
  'demand_class',
  'subcause',
  'hypothesis',
  'request',
  'traced',
  'traced_via',
  'files',
  'lines_added',
  'lines_removed',
  'lines_total',
  'merge_age_hours',
  'settlement',
  'chargeback_of',
  'linked_via',
  'cascade_depth',
];

/* ------------------------------------------------------------------ */
/* T01 */
/* ------------------------------------------------------------------ */
test('T01 parseGitLog: separators, CRLF, missing trailing 0x1E, multi-value trailers', () => {
  const sha1 = 'a'.repeat(40);
  const sha2 = 'b'.repeat(40);
  const text = [
    `${sha1}\x1f2026-01-08T10:00:00+00:00\x1ffeat: one\x1fSubject line\r\n\r\nHypothesis: hyp-01, hyp-02\r\nCustomer-Request: req-1001\r\n\r\n\x1e`,
    'web/signup/trial.ts',
    'web/signup/state.ts',
    '',
    `${sha2}\x1f2026-01-09T10:00:00+00:00\x1ffix: two\x1f\r\nCustomer-Request: req-1002`,
  ].join('\r\n');

  const records = parseGitLog(text);
  assert.equal(records.length, 2);
  assert.equal(records[0].hash, sha1);
  assert.equal(records[0].sha, sha1);
  assert.equal(records[0].date, '2026-01-08T10:00:00+00:00');
  assert.equal(records[0].subject, 'feat: one');
  assert.ok(records[0].body.includes('Hypothesis: hyp-01, hyp-02'));
  assert.deepEqual(records[0].trailers.Hypothesis, ['hyp-01', 'hyp-02']);
  assert.deepEqual(records[0].trailers['Customer-Request'], ['req-1001']);
  assert.deepEqual(records[0].files, ['web/signup/trial.ts', 'web/signup/state.ts']);

  // Missing trailing 0x1E on the last record must not throw.
  assert.equal(records[1].hash, sha2);
  assert.deepEqual(records[1].trailers['Customer-Request'], ['req-1002']);
  assert.deepEqual(records[1].files, []);

  assert.deepEqual(parseGitLog('   \r\n\r\n'), []);
  assert.throws(() => parseGitLog('not a git log at all'), /unparseable/i);
});

/* ------------------------------------------------------------------ */
/* T02 */
/* ------------------------------------------------------------------ */
test('T02 classification precedence: revert > failure > obligation > value > untraced', () => {
  assert.deepEqual(
    classifyEntry({
      title: 'Revert "feat: x" ( #5 )'.replace(' ( #5 )', ''),
      body: 'Reverts: #112',
    }),
    { demand_class: 'failure', subcause: 'revert' }
  );
  assert.deepEqual(classifyEntry({ labels: ['revert'] }), { demand_class: 'failure', subcause: 'revert' });
  assert.deepEqual(
    classifyEntry({ labels: ['bug'], hypothesis: 'hyp-01', request: 'req-1001', request_source: 'customer' }),
    { demand_class: 'failure', subcause: 'defect' }
  );
  assert.deepEqual(
    classifyEntry({ labels: ['regression'] }),
    { demand_class: 'failure', subcause: 'regression' }
  );
  assert.deepEqual(
    classifyEntry({ title: 'fix(signup): repair thing' }),
    { demand_class: 'failure', subcause: 'defect' }
  );
  assert.deepEqual(
    classifyEntry({ labels: ['dependencies'], hypothesis: 'hyp-01' }),
    { demand_class: 'obligation', subcause: 'obligation' }
  );
  assert.deepEqual(
    classifyEntry({ title: 'chore(deps): refresh lockfile' }),
    { demand_class: 'obligation', subcause: 'obligation' }
  );
  assert.deepEqual(classifyEntry({ hypothesis: 'hyp-01' }), { demand_class: 'value', subcause: 'value' });
  assert.deepEqual(
    classifyEntry({ hypothesis: 'hyp-01', request: 'req-1001', request_source: 'support' }),
    { demand_class: 'value', subcause: 'value' }
  );
  assert.deepEqual(
    classifyEntry({ hypothesis: 'hyp-01', request: 'req-2001', request_source: 'incident' }),
    { demand_class: 'untraced', subcause: 'untraced' }
  );
  assert.deepEqual(classifyEntry({}), { demand_class: 'untraced', subcause: 'untraced' });
});

/* ------------------------------------------------------------------ */
/* T03 */
/* ------------------------------------------------------------------ */
test('T03 join by sha and (#N); open PR excluded; unmatched sides warned', () => {
  const inputs = readFixture();
  const ledger = buildLedger(inputs, { settlementDays: 14, asOf: '2026-04-15' });
  assert.equal(ledger.totals.entries, 23);
  assert.equal(ledger.totals.open_pull_requests_excluded, 1);
  assert.ok(!ledger.warnings.some((w) => w.code === 'UNMATCHED_COMMIT' || w.code === 'UNMATCHED_PULL'));

  // Removing one commit: its merged PR still becomes an entry; UNMATCHED_PULL warns.
  const records = parseGitLog(inputs.gitLog);
  const without123 = records.filter((r) => !/\(#123\)\s*$/.test(r.subject));
  const rebuilt = without123
    .map((r) => `${r.hash}\x1f${r.date}\x1f${r.subject}\x1f${r.body}\x1e\n${r.files.join('\n')}\n`)
    .join('\n');
  const noCommit = buildLedger({ ...inputs, gitLog: rebuilt }, { settlementDays: 14, asOf: '2026-04-15' });
  assert.equal(noCommit.totals.entries, 23);
  const warn = noCommit.warnings.find((w) => w.code === 'UNMATCHED_PULL');
  assert.ok(warn);
  assert.deepEqual(warn.items, ['#123']);

  // Extra commit with no PR: git:<sha7> entry plus UNMATCHED_COMMIT warning.
  const orphanSha = 'f'.repeat(40);
  const extraCommit = `${orphanSha}\x1f2026-03-29T10:00:00+00:00\x1ffeat(x): stray commit\x1f\x1e\nlib/stray.ts\n`;
  const withOrphan = buildLedger(
    { ...inputs, gitLog: inputs.gitLog + '\n' + extraCommit },
    { settlementDays: 14, asOf: '2026-04-15' }
  );
  assert.equal(withOrphan.totals.entries, 24);
  const orphan = withOrphan.entries.find((e) => e.pr === 'git:fffffff');
  assert.ok(orphan);
  assert.equal(orphan.demand_class, 'untraced');
  const cw = withOrphan.warnings.find((w) => w.code === 'UNMATCHED_COMMIT');
  assert.ok(cw);
  assert.equal(cw.count, 1);

  // Join by subject suffix ' (#N)' when the SHA does not match.
  const pulls = inputs.pulls.map((p) => (p.number === 101 ? { ...p, merge_commit_sha: '0'.repeat(40) } : p));
  const suffixJoin = buildLedger({ ...inputs, pulls }, { settlementDays: 14, asOf: '2026-04-15' });
  assert.equal(suffixJoin.totals.entries, 23);
  assert.ok(!suffixJoin.warnings.some((w) => w.code === 'UNMATCHED_PULL'));
  const e101 = suffixJoin.entries.find((e) => e.pr === '#101');
  assert.deepEqual(e101.files, ['web/signup/trial.ts']);
  assert.equal(e101.hypothesis, 'hyp-01');
});

/* ------------------------------------------------------------------ */
/* T04 */
/* ------------------------------------------------------------------ */
test('T04 fixture totals at settlement 14 / as_of 2026-04-15', () => {
  const ledger = fixtureLedger();
  const t = ledger.totals;

  assert.deepEqual(t.by_class, { value: 10, failure: 7, obligation: 3, untraced: 3 });
  assert.deepEqual(t.lines_by_class, { value: 1288, failure: 379, obligation: 1040, untraced: 740 });
  assert.deepEqual(t.hours_by_class, { value: 237, failure: 83, obligation: 7, untraced: 50 });
  assert.equal(t.hours_total, 377);
  assert.equal(t.value_demand_share, 0.5);
  assert.equal(t.failure_share_of_demand, 0.4118);
  assert.deepEqual(t.value_settlement, { cleared: 5, bounced: 4, clawed_back: 1, open: 0 });
  assert.equal(t.cleared_value_throughput, 5);
  assert.equal(t.chargebacks, 6);
  assert.equal(t.standalone_defects, 1);
  assert.equal(t.max_cascade_depth, 3);
  assert.equal(t.late_cascades, 0);
  assert.equal(t.failure_per_cleared_value, 1.4);
  assert.equal(t.traced_lines, 1538);
  assert.equal(t.non_obligation_lines, 2407);
  assert.equal(t.receipt_coverage, 0.639);
  assert.equal(t.constraint_burn_share, 0.2202);
  assert.equal(t.cleared_value_per_100_hours, 1.3263);
  assert.equal(t.hypothesis_debt, 1);
  assert.equal(t.measured_late, 3);
  assert.deepEqual(t.outcome, { hit: 1, missed: 2, unmeasured: 1 });
  assert.equal(t.orphan_requests, 1);
  assert.deepEqual(t.anchored_arr_usd, {
    cleared: 140000,
    cleared_validated: 121000,
    at_risk: 34000,
    total: 174000,
  });
  assert.equal(t.changelog.value_entries, 10);
  assert.equal(t.changelog.bounced, 4);
  assert.equal(t.changelog.clawed_back, 1);
  assert.equal(t.changelog.missing, 0);
  assert.equal(t.cascade_degraded, false);
  assert.equal(ledger.as_of, '2026-04-15');
  assert.equal(ledger.settlement_days, 14);
});

/* ------------------------------------------------------------------ */
/* T05 */
/* ------------------------------------------------------------------ */
test('T05 chargeback targeting prefers cascade, then most recent in-window value entry', () => {
  const ledger = fixtureLedger();
  const byPr = new Map(ledger.entries.map((e) => [e.pr, e]));

  assert.equal(byPr.get('#105').chargeback_of, '#102');
  assert.equal(byPr.get('#105').linked_via, null);
  assert.equal(byPr.get('#110').chargeback_of, '#108');
  assert.equal(byPr.get('#111').chargeback_of, '#107');
  assert.equal(byPr.get('#114').chargeback_of, '#107');
  assert.equal(byPr.get('#114').linked_via, '#111');
  assert.equal(byPr.get('#114').cascade_depth, 3);
  assert.equal(byPr.get('#118').chargeback_of, '#116');
  assert.equal(byPr.get('#123').chargeback_of, '#112');
  assert.equal(byPr.get('#119').chargeback_of, null);
  assert.equal(byPr.get('#119').cascade_depth, 0);
  assert.equal(byPr.get('#119').hypothesis, null);
  // Failures inherit the root hypothesis for accounting, without inventing a receipt.
  assert.equal(byPr.get('#110').hypothesis, 'hyp-01');
  assert.equal(byPr.get('#111').hypothesis, 'hyp-02');
  assert.equal(byPr.get('#123').hypothesis, 'hyp-03');
  assert.equal(byPr.get('#110').traced, false);
  assert.equal(byPr.get('#123').traced, true);

  // Reversal after window: #112 is clawed back, not cleared throughput.
  assert.equal(byPr.get('#112').settlement, 'clawed_back');
  assert.equal(byPr.get('#102').settlement, 'bounced');
  assert.equal(byPr.get('#101').settlement, 'cleared');
});

/* ------------------------------------------------------------------ */
/* T06 */
/* ------------------------------------------------------------------ */
test('T06 settlement 10 dissolves out-of-window chargebacks and cascades', () => {
  const ledger = fixtureLedger({ settlementDays: 10 });
  const t = ledger.totals;
  assert.equal(t.value_settlement.cleared, 8);
  assert.equal(t.value_settlement.bounced, 1);
  assert.equal(t.value_settlement.clawed_back, 1);
  assert.equal(t.value_settlement.open, 0);
  assert.equal(t.chargebacks, 2);
  assert.equal(t.standalone_defects, 5);
  assert.equal(t.max_cascade_depth, 2);
  const standalone = ledger.entries
    .filter((e) => e.demand_class === 'failure' && !e.chargeback_of)
    .map((e) => e.pr);
  assert.deepEqual(standalone, ['#105', '#111', '#114', '#118', '#119']);
  assert.deepEqual(
    ledger.entries.filter((e) => e.settlement === 'bounced').map((e) => e.pr),
    ['#108']
  );
  assert.ok(ledger.cascades.some((c) => c.root === '#112' && c.kind === 'reversal'));
  assert.ok(ledger.cascades.some((c) => c.root === '#108'));
});

/* ------------------------------------------------------------------ */
/* T07 */
/* ------------------------------------------------------------------ */
test('T07 settlement 45 turns the late reversal into an in-window bounce', () => {
  const ledger = fixtureLedger({ settlementDays: 45 });
  const t = ledger.totals;
  assert.equal(t.value_settlement.cleared, 5);
  assert.equal(t.value_settlement.bounced, 5);
  assert.equal(t.value_settlement.clawed_back, 0);
  assert.equal(t.value_settlement.open, 0);
  assert.equal(t.chargebacks, 6);
  assert.equal(t.standalone_defects, 1);
  assert.equal(t.max_cascade_depth, 3);
  assert.deepEqual(
    ledger.entries.filter((e) => e.settlement === 'bounced').map((e) => e.pr),
    ['#102', '#107', '#108', '#112', '#116']
  );
  const c = ledger.cascades.find((x) => x.root === '#112');
  assert.equal(c.kind, 'in_window');
  assert.deepEqual(c.chain, ['#112', '#123']);
});

/* ------------------------------------------------------------------ */
/* T08 */
/* ------------------------------------------------------------------ */
test('T08 settlement boundary is inclusive', () => {
  const at13 = fixtureLedger({ settlementDays: 13 });
  assert.equal(at13.totals.value_settlement.cleared, 5);
  assert.equal(at13.totals.value_settlement.bounced, 4);

  const at12 = fixtureLedger({ settlementDays: 12 });
  assert.equal(at12.totals.value_settlement.cleared, 7);
  assert.equal(at12.totals.value_settlement.bounced, 2);
  assert.deepEqual(
    at12.entries.filter((e) => e.settlement === 'bounced').map((e) => e.pr),
    ['#108', '#116']
  );
  assert.equal(at12.totals.value_settlement.clawed_back, 1);
  assert.equal(at12.totals.chargebacks, 3);
  assert.equal(at12.totals.standalone_defects, 4);
  assert.equal(at12.totals.max_cascade_depth, 2);
});

/* ------------------------------------------------------------------ */
/* T09 */
/* ------------------------------------------------------------------ */
test('T09 as-of filter excludes future merges and marks unsettled value open', () => {
  const ledger = fixtureLedger({ asOf: '2026-03-25' });
  assert.equal(ledger.totals.entries, 21);
  assert.ok(!ledger.entries.some((e) => e.pr === '#122' || e.pr === '#123'));
  assert.equal(ledger.totals.value_settlement.cleared, 5);
  assert.equal(ledger.totals.value_settlement.bounced, 4);
  assert.equal(ledger.totals.value_settlement.clawed_back, 0);
  assert.equal(ledger.totals.value_settlement.open, 1);
  assert.equal(ledger.totals.chargebacks, 5);
  assert.equal(ledger.totals.max_cascade_depth, 3);
  assert.deepEqual(
    ledger.entries.filter((e) => e.settlement === 'cleared').map((e) => e.pr),
    ['#101', '#103', '#109', '#112', '#117']
  );
  assert.deepEqual(
    ledger.entries.filter((e) => e.settlement === 'open').map((e) => e.pr),
    ['#120']
  );
});

/* ------------------------------------------------------------------ */
/* T10 */
/* ------------------------------------------------------------------ */
test('T10 per-period rollups match the fixture month by month', () => {
  const ledger = fixtureLedger();
  const byPeriod = new Map(ledger.periods.map((p) => [p.period, p]));
  assert.deepEqual([...byPeriod.keys()], ['2026-01', '2026-02', '2026-03']);

  const jan = byPeriod.get('2026-01');
  assert.equal(jan.entries, 6);
  assert.deepEqual(jan.by_class, { value: 3, failure: 1, obligation: 1, untraced: 1 });
  assert.equal(jan.value_settlement.cleared, 2);
  assert.equal(jan.value_settlement.bounced, 1);
  assert.equal(jan.receipt_coverage, 0.8065);
  assert.equal(jan.cleared_value_per_100_hours, 1.6667);

  const feb = byPeriod.get('2026-02');
  assert.equal(feb.entries, 9);
  assert.deepEqual(feb.by_class, { value: 4, failure: 3, obligation: 1, untraced: 1 });
  assert.equal(feb.value_settlement.cleared, 1);
  assert.equal(feb.value_settlement.bounced, 2);
  assert.equal(feb.value_settlement.clawed_back, 1);
  assert.equal(feb.chargebacks, 3);
  assert.equal(feb.max_cascade_depth, 3);
  assert.equal(feb.receipt_coverage, 0.7529);
  assert.equal(feb.cleared_value_per_100_hours, 0.6803);

  const mar = byPeriod.get('2026-03');
  assert.equal(mar.entries, 8);
  assert.deepEqual(mar.by_class, { value: 3, failure: 3, obligation: 1, untraced: 1 });
  assert.equal(mar.value_settlement.cleared, 2);
  assert.equal(mar.value_settlement.bounced, 1);
  assert.equal(mar.standalone_defects, 1);
  assert.equal(mar.chargebacks, 2);
  assert.equal(mar.receipt_coverage, 0.4742);
  assert.equal(mar.cleared_value_per_100_hours, 1.8182);
});

/* ------------------------------------------------------------------ */
/* T11 */
/* ------------------------------------------------------------------ */
test('T11 hypothesis ledger, outcome reconciliation, debt, orphan requests', () => {
  const ledger = fixtureLedger();
  const byId = new Map(ledger.hypotheses.map((h) => [h.id, h]));

  const h1 = byId.get('hyp-01');
  assert.equal(h1.cleared, 2);
  assert.equal(h1.value_entries, 4);
  assert.equal(h1.chargebacks, 2);
  assert.equal(h1.outcome_status, 'missed');
  assert.equal(h1.measured_late_days, 5);
  assert.equal(h1.anchored_arr_usd, 60000);

  const h2 = byId.get('hyp-02');
  assert.equal(h2.cleared, 0);
  assert.equal(h2.value_entries, 2);
  assert.equal(h2.chargebacks, 3);
  assert.equal(h2.max_cascade_depth, 3);
  assert.equal(h2.outcome_status, 'hit');
  assert.equal(h2.measured_late_days, 9);
  assert.equal(h2.anchored_arr_usd, 0);
  assert.equal(h2.delivery_status, 'bounced');

  const h3 = byId.get('hyp-03');
  assert.equal(h3.cleared, 2);
  assert.equal(h3.value_entries, 3);
  assert.equal(h3.clawed_back, 1);
  assert.equal(h3.chargebacks, 1);
  assert.equal(h3.outcome_status, 'missed');
  assert.equal(h3.measured_late_days, 12);
  assert.equal(h3.anchored_arr_usd, 61000);

  const h4 = byId.get('hyp-04');
  assert.equal(h4.cleared, 1);
  assert.equal(h4.value_entries, 1);
  assert.equal(h4.outcome_status, 'unmeasured');
  assert.equal(h4.hypothesis_debt, true);
  assert.equal(h4.anchored_arr_usd, 19000);

  assert.equal(ledger.totals.hypothesis_debt, 1);
  assert.equal(ledger.totals.measured_late, 3);
  assert.deepEqual(ledger.totals.outcome, { hit: 1, missed: 2, unmeasured: 1 });
  assert.equal(ledger.orphan_requests.length, 1);
  assert.equal(ledger.orphan_requests[0].id, 'req-1006');
  assert.equal(ledger.orphan_requests[0].arr_usd, 8000);

  const codes = new Set(ledger.warnings.map((w) => w.code));
  for (const code of [
    'UNTRACED_CHANGE',
    'HYPOTHESIS_DEBT',
    'MEASURED_LATE',
    'OUTCOME_MISSED',
    'OUTCOME_HIT_DELIVERY_BOUNCED',
    'ORPHAN_CUSTOMER_REQUEST',
  ]) {
    assert.ok(codes.has(code), `expected warning ${code}`);
  }
  assert.ok(!codes.has('EMPTY_DATASET'));
  assert.ok(!codes.has('FILES_ABSENT'));
  assert.ok(!codes.has('CHANGELOG_ABSENT'));
});

/* ------------------------------------------------------------------ */
/* T12 */
/* ------------------------------------------------------------------ */
test('T12 no individual-level data retained or emitted; deterministic output', () => {
  const inputs = readFixture();
  const pulls = normalizePulls(inputs.pulls);
  for (const p of pulls) {
    for (const key of Object.keys(p)) {
      assert.ok(!/^(author|authors|user|login|email|reviewer|assignee)$/i.test(key), key);
    }
  }
  assert.equal(pulls[0].merge_age_hours, 30);
  assert.equal(normalizePulls([{ number: 1, labels: [{ name: 'bug' }], created_at: '2026-01-01T00:00:00Z', merged_at: '2026-01-01T05:00:00Z' }])[0].merge_age_hours, 5);

  const ledger = fixtureLedger();
  assertNoForbiddenKeys(ledger);

  const requests = normalizeRequests(inputs.requests);
  const hypotheses = normalizeHypotheses(inputs.hypotheses);
  assert.equal(requests.length, 7);
  assert.equal(hypotheses.length, 4);

  const a = runCli(['--fixture', 'synthetic-saas', '--json']);
  const b = runCli(['--fixture', 'synthetic-saas', '--json']);
  assert.equal(a.status, 0);
  assert.equal(a.stdout, b.stdout);
  assertNoForbiddenKeys(JSON.parse(a.stdout));

  // Library stays pure: no wall clock, no fs, no process access.
  const source = fs.readFileSync(path.join(HERE, 'ledger.mjs'), 'utf8');
  assert.ok(!/\bDate\.now\b/.test(source));
  assert.ok(!/from ['"]node:fs['"]/.test(source));
  assert.ok(!/\bprocess\./.test(source));
});

/* ------------------------------------------------------------------ */
/* T13 */
/* ------------------------------------------------------------------ */
test('T13 empty dataset yields zeros, not NaN, exit 0', () => {
  const ledger = buildLedger({ pulls: [] }, {});
  assert.equal(ledger.totals.entries, 0);
  assert.equal(ledger.totals.hours_total, 0);
  assert.equal(ledger.totals.value_demand_share, 0);
  assert.equal(ledger.totals.failure_share_of_demand, 0);
  assert.equal(ledger.totals.receipt_coverage, 0);
  assert.equal(ledger.totals.constraint_burn_share, 0);
  assert.equal(ledger.totals.cleared_value_per_100_hours, 0);
  assert.equal(ledger.totals.failure_per_cleared_value, 0);
  assert.deepEqual(ledger.totals.value_settlement, { cleared: 0, bounced: 0, clawed_back: 0, open: 0 });
  assert.ok(ledger.warnings.some((w) => w.code === 'EMPTY_DATASET'));
  const json = JSON.stringify(ledger);
  assert.ok(!/NaN|Infinity/.test(json));
  const summary = renderSummary(ledger);
  assert.ok(summary.includes('VALUE DEMAND LEDGER'));
  assert.ok(summary.includes('DEMAND SPLIT'));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vdl-empty-'));
  const empty = path.join(dir, 'pulls.json');
  fs.writeFileSync(empty, '[]\n');
  const res = runCli(['--pulls', empty]);
  assert.equal(res.status, 0);
  assert.ok(res.stdout.includes('VALUE DEMAND LEDGER'));
  assert.ok(res.stdout.includes('EMPTY_DATASET'));
  assert.ok(!/NaN|Infinity/.test(res.stdout));
  fs.rmSync(dir, { recursive: true, force: true });
});

/* ------------------------------------------------------------------ */
/* T14 */
/* ------------------------------------------------------------------ */
test('T14 degraded / absent optional inputs warn and degrade', () => {
  const inputs = readFixture();
  const pullsNoFiles = [
    {
      number: 1,
      title: 'feat: value thing',
      body: 'Hypothesis: hyp-01\nCustomer-Request: req-1001',
      labels: [],
      created_at: '2026-01-01T00:00:00Z',
      merged_at: '2026-01-02T00:00:00Z',
      merge_commit_sha: null,
      additions: 10,
      deletions: 5,
      changed_files: [],
    },
    {
      number: 2,
      title: 'fix: defect thing',
      body: '',
      labels: [{ name: 'bug' }],
      created_at: '2026-01-03T00:00:00Z',
      merged_at: '2026-01-04T00:00:00Z',
      merge_commit_sha: null,
      additions: 2,
      deletions: 1,
      changed_files: [],
    },
  ];
  const ledger = buildLedger(
    {
      pulls: pullsNoFiles,
      requests: inputs.requests,
      hypotheses: inputs.hypotheses,
      gitLog: null,
      outcomes: null,
      changelog: null,
    },
    { settlementDays: 14, asOf: '2026-04-15' }
  );
  assert.equal(ledger.totals.cascade_degraded, true);
  assert.equal(ledger.totals.chargebacks, 0);
  assert.equal(ledger.totals.standalone_defects, 1);
  assert.equal(ledger.totals.changelog, null);
  assert.equal(ledger.totals.hypothesis_debt, 4);
  const codes = new Set(ledger.warnings.map((w) => w.code));
  assert.ok(codes.has('FILES_ABSENT'));
  assert.ok(codes.has('CHANGELOG_ABSENT'));
  assert.ok(codes.has('HYPOTHESIS_DEBT'));

  // Outcomes absent on the full fixture also reports 4 debts.
  const noOutcomes = buildLedger(
    { ...inputs, outcomes: null },
    { settlementDays: 14, asOf: '2026-04-15' }
  );
  assert.equal(noOutcomes.totals.hypothesis_debt, 4);
  assert.equal(noOutcomes.totals.outcome.unmeasured, 4);
});

/* ------------------------------------------------------------------ */
/* T15 */
/* ------------------------------------------------------------------ */
test('T15 CLI contract: formats and exit codes', () => {
  const jsonRes = runCli(['--fixture', 'synthetic-saas', '--format', 'json']);
  assert.equal(jsonRes.status, 0);
  assert.equal(jsonRes.stderr, '');
  const ledger = JSON.parse(jsonRes.stdout);
  assert.equal(ledger.schema, SCHEMA_VERSION);
  assert.deepEqual(Object.keys(ledger), [
    'schema',
    'source',
    'as_of',
    'settlement_days',
    'window',
    'totals',
    'periods',
    'hypotheses',
    'cascades',
    'orphan_requests',
    'warnings',
    'entries',
  ]);
  assert.deepEqual(Object.keys(ledger.totals), [
    'entries',
    'open_pull_requests_excluded',
    'by_class',
    'lines_by_class',
    'hours_by_class',
    'hours_total',
    'value_demand_share',
    'failure_share_of_demand',
    'value_settlement',
    'cleared_value_throughput',
    'chargebacks',
    'standalone_defects',
    'max_cascade_depth',
    'late_cascades',
    'failure_per_cleared_value',
    'traced_lines',
    'non_obligation_lines',
    'receipt_coverage',
    'constraint_burn_share',
    'cleared_value_per_100_hours',
    'hypothesis_debt',
    'measured_late',
    'outcome',
    'orphan_requests',
    'anchored_arr_usd',
    'changelog',
    'cascade_degraded',
  ]);
  for (const e of ledger.entries) {
    for (const key of FIXTURE_ENTRY_KEYS) {
      assert.ok(Object.prototype.hasOwnProperty.call(e, key), `entry missing ${key}`);
    }
  }
  for (const key of ['period', 'entries', 'by_class', 'lines_by_class', 'hours_by_class', 'hours_total', 'value_settlement', 'cleared_value_throughput', 'receipt_coverage', 'cleared_value_per_100_hours']) {
    assert.ok(Object.prototype.hasOwnProperty.call(ledger.periods[0], key), `period missing ${key}`);
  }

  const summaryRes = runCli(['--fixture', 'synthetic-saas']);
  assert.equal(summaryRes.status, 0);
  for (const label of [
    'VALUE DEMAND LEDGER',
    'DEMAND SPLIT',
    'VALUE DEMAND SHARE',
    'FAILURE SHARE',
    'CLEARED VALUE',
    'CHARGEBACKS',
    'RECEIPT COVERAGE',
    'CONSTRAINT BURN',
    'CLEARED PER 100H',
    'HYPOTHESIS DEBT',
    'ANCHORED ARR',
    'BY PERIOD',
    'HYPOTHESES',
    'WARNINGS',
  ]) {
    assert.ok(summaryRes.stdout.includes(label), `summary missing ${label}`);
  }

  const csvRes = runCli(['--fixture', 'synthetic-saas', '--format', 'csv']);
  assert.equal(csvRes.status, 0);
  const csvLines = csvRes.stdout.trim().split('\n');
  assert.equal(csvLines[0], 'period,pr,merged_at,demand_class,subcause,hypothesis,request,traced,lines_added,lines_removed,lines_total,merge_age_hours,settlement,chargeback_of,linked_via,cascade_depth');
  assert.equal(csvLines[0].split(',').length, 16);
  assert.equal(csvLines.length, 24);
  const dates = csvLines.slice(1).map((l) => l.split(',')[2]);
  assert.deepEqual(dates, dates.slice().sort());

  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes('USAGE'));
  assert.equal(help.stderr, '');

  const unknown = runCli(['--bogus']);
  assert.equal(unknown.status, 2);
  assert.equal(unknown.stdout, '');
  assert.ok(unknown.stderr.includes('USAGE'));

  const missingValue = runCli(['--format']);
  assert.equal(missingValue.status, 2);
  assert.equal(missingValue.stdout, '');

  const badNumber = runCli(['--demo', '--settlement-days', '2']);
  assert.equal(badNumber.status, 2);
  const badDate = runCli(['--demo', '--as-of', '2026-02-30']);
  assert.equal(badDate.status, 2);
  const badFormat = runCli(['--demo', '--format', 'xml']);
  assert.equal(badFormat.status, 2);
  const noSource = runCli([]);
  assert.equal(noSource.status, 2);
  assert.equal(noSource.stdout, '');

  const missingFile = runCli(['--pulls', '/definitely/not/here.json']);
  assert.equal(missingFile.status, 3);
  assert.equal(missingFile.stdout, '');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vdl-cli-'));
  try {
    const badJson = path.join(dir, 'bad.json');
    fs.writeFileSync(badJson, '{not json');
    const badJsonRes = runCli(['--pulls', badJson]);
    assert.equal(badJsonRes.status, 3);
    assert.equal(badJsonRes.stdout, '');

    const badGit = path.join(dir, 'bad-git.txt');
    fs.writeFileSync(badGit, 'this is not a git log\n');
    const badGitRes = runCli(['--git-log', badGit]);
    assert.equal(badGitRes.status, 3);

    const badCsv = path.join(dir, 'bad.csv');
    fs.writeFileSync(badCsv, 'a,b\n"unterminated,1\n');
    const badCsvRes = runCli(['--fixture', 'synthetic-saas', '--outcomes', badCsv]);
    assert.equal(badCsvRes.status, 3);

    const outFile = path.join(dir, 'ledger.json');
    const outRes = runCli(['--fixture', 'synthetic-saas', '--json', '--out', outFile]);
    assert.equal(outRes.status, 0);
    assert.equal(outRes.stdout, '');
    const written = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    assert.equal(written.schema, SCHEMA_VERSION);

    const jsonAlias = runCli(['--demo', '--json']);
    assert.equal(jsonAlias.status, 0);
    assert.equal(JSON.parse(jsonAlias.stdout).schema, SCHEMA_VERSION);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ */
/* T16 */
/* ------------------------------------------------------------------ */
test('T16 summary numbers and rounding stable, no ANSI when piped or --no-color', () => {
  const res = runCli(['--fixture', 'synthetic-saas']);
  assert.equal(res.status, 0);
  for (const expected of [
    'VALUE DEMAND SHARE  50.0%',
    'FAILURE SHARE       41.2%',
    'CLEARED VALUE       5  [cleared=5 bounced=4 clawed_back=1 open=0]',
    'RECEIPT COVERAGE    63.9%  (C19; traced_lines=1538 of 2407 non-obligation lines)',
    'CONSTRAINT BURN     83.0h of 377.0h merge-age on failure demand (22.0%)',
    'CLEARED PER 100H    1.33',
  ]) {
    assert.ok(res.stdout.includes(expected), `missing exact summary text: ${expected}`);
  }
  assert.equal(res.stdout.includes('\x1b'), false);

  const noColor = runCli(['--fixture', 'synthetic-saas', '--no-color']);
  assert.equal(noColor.status, 0);
  assert.equal(noColor.stdout.includes('\x1b'), false);
  assert.equal(noColor.stdout, res.stdout);
});

/* ------------------------------------------------------------------ */
/* T17 */
/* ------------------------------------------------------------------ */
test('T17 index.html self-contained, accessible, embeds the same fixture', () => {
  const html = fs.readFileSync(HTML, 'utf8');
  assert.ok(!/https?:\/\//i.test(html), 'index.html must not contain http(s) URLs');
  assert.ok(!/<script\s+src/i.test(html));
  assert.ok(!/<link\s+href/i.test(html));
  assert.ok(!/\bfetch\s*\(/.test(html));
  assert.ok(!/XMLHttpRequest/.test(html));
  assert.ok(!/document\.write/.test(html));
  assert.ok(!/innerHTML\s*=/.test(html));
  assert.ok(!/\.innerHTML\b/.test(html));

  const m = /<script id="fixture" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, 'embedded fixture script not found');
  const fixture = JSON.parse(m[1]);
  assert.equal(fixture.as_of, '2026-04-15');
  assert.equal(fixture.entries.length, 23);
  assert.equal(fixture.hypotheses.length, 4);
  assert.equal(fixture.requests.length, 7);
  assert.equal(fixture.outcomes.length, 3);

  for (const id of [
    'kpi-value-share',
    'kpi-cvt',
    'kpi-chargeback',
    'kpi-coverage',
    'kpi-burn',
    'kpi-debt',
    'settlement',
    'filter-value',
    'filter-failure',
    'filter-obligation',
    'filter-untraced',
    'period-prev',
    'period-next',
    'gate-toggle',
    'ledger-table',
    'entries-table',
    'hypothesis-table',
    'cascade-svg',
    'whatif-panel',
    'status-live',
    'help-dialog',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `missing id="${id}"`);
  }
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('aria-pressed'));
  assert.ok(html.includes('prefers-color-scheme'));
  assert.ok(html.includes('prefers-reduced-motion'));
  assert.ok(html.includes(':focus-visible'));
  assert.ok(html.includes('Measures releases, hypotheses, queues and shared customer outcomes — never individuals.'));
  for (const token of ["'1'", "'2'", "'3'", "'4'", "'g'", "'r'", "'e'", "'?'", "'Escape'", "'['", "']'", "'ArrowLeft'", "'ArrowRight'"]) {
    assert.ok(html.includes(token), `keydown handler missing ${token}`);
  }
  assert.ok(html.includes('addEventListener(\'keydown\''));
  assert.ok(/id="help-dialog"[^>]*role="dialog"/.test(html));
  assert.ok(html.includes('rework repayment: value entry charged back'));
});

/* ------------------------------------------------------------------ */
/* T18 */
/* ------------------------------------------------------------------ */
test('T18 fixture internal consistency (anti-rot)', () => {
  const inputs = readFixture();
  const ledger = fixtureLedger();
  const requestIds = new Set(inputs.requests.map((r) => r.id));
  const hypIds = new Set(inputs.hypotheses.map((h) => h.id));

  for (const h of inputs.hypotheses) {
    for (const rid of h.request_ids) assert.ok(requestIds.has(rid), `unknown request ${rid}`);
  }

  const gitRecords = parseGitLog(inputs.gitLog);
  assert.equal(gitRecords.length, 23);
  const gitBySha = new Map(gitRecords.map((r) => [r.sha, r]));
  const mergedPulls = inputs.pulls.filter((p) => p.merged_at);
  assert.equal(mergedPulls.length, 23);
  for (const p of mergedPulls) {
    const rec = gitBySha.get(String(p.merge_commit_sha).toLowerCase());
    assert.ok(rec, `pull #${p.number} has no matching git-log sha`);
    assert.ok(rec.subject.endsWith(`(#${p.number})`), `subject suffix mismatch for #${p.number}`);
  }
  const open = inputs.pulls.filter((p) => p.merged_at === null);
  assert.equal(open.length, 1);
  assert.equal(open[0].number, 124);
  assert.equal(open[0].merged_at, null);

  for (const e of ledger.entries) {
    if (e.demand_class === 'value') {
      assert.ok(hypIds.has(e.hypothesis), `value entry ${e.pr} references unknown hypothesis ${e.hypothesis}`);
      assert.ok(requestIds.has(e.request), `value entry ${e.pr} references unknown request ${e.request}`);
    }
  }

  // Every changelog anchor references an existing request or hypothesis.
  const changelog = inputs.changelog;
  const anchors = [...changelog.matchAll(/\[((?:req|hyp)-[A-Za-z0-9-]+)\]/g)].map((m) => m[1]);
  assert.ok(anchors.length > 0);
  for (const anchor of anchors) {
    assert.ok(requestIds.has(anchor) || hypIds.has(anchor), `changelog anchor ${anchor} does not exist`);
  }

  // Totals of lines and merge-age hours are anti-rot invariants.
  const totalLines = ledger.entries.reduce((s, e) => s + e.lines_total, 0);
  const totalHours = ledger.entries.reduce((s, e) => s + e.merge_age_hours, 0);
  assert.equal(totalLines, 3447);
  assert.equal(totalHours, 377);

  // Outcome CSV has 3 rows and 4 hypotheses are registered.
  assert.equal(parseCsv(inputs.outcomes).length, 3);
  assert.equal(inputs.hypotheses.length, 4);
  assert.equal(ledger.totals.entries, 23);
});

/* ------------------------------------------------------------------ */
/* T19 */
/* ------------------------------------------------------------------ */
test('T19 whatIfReceiptGate math', () => {
  const ledger = fixtureLedger();
  const w = whatIfReceiptGate(ledger);
  assert.equal(w.untraced_blocked, 3);
  assert.equal(w.untraced_lines, 740);
  assert.equal(w.untraced_hours, 50);
  assert.equal(w.hours_total, 377);
  assert.equal(w.hours_after, 327);
  assert.equal(w.value_share_before, 0.5);
  assert.equal(w.value_share_after, 0.5882);
  assert.equal(w.cleared_per_100h_before, 1.3263);
  assert.equal(w.cleared_per_100h_after, 1.5291);
  assert.equal(w.median_value_hours, 22);
  assert.equal(w.freed_slots, 2.27);
});

/* ------------------------------------------------------------------ */
/* Library exports and edge behavior */
/* ------------------------------------------------------------------ */
test('library exports match the documented surface', () => {
  for (const fn of [
    parseGitLog,
    parseCsv,
    normalizePulls,
    normalizeRequests,
    normalizeHypotheses,
    resolveReceipts,
    classifyEntry,
    resolveChargebacks,
    settleLedger,
    computeHypotheses,
    computeCascades,
    summarizeByPeriod,
    summarizeTotals,
    whatIfReceiptGate,
    renderSummary,
    toCsv,
    buildLedger,
  ]) {
    assert.equal(typeof fn, 'function');
  }
  assert.equal(SCHEMA_VERSION, 'value-demand-ledger/v1');
});

test('parseCsv handles RFC4180 quoting, CRLF and malformed input', () => {
  const rows = parseCsv('a,b\r\n"x, y","he said ""hi"""\r\n1,2\r\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { a: 'x, y', b: 'he said "hi"' });
  assert.deepEqual(rows[1], { a: '1', b: '2' });
  assert.deepEqual(parseCsv(''), []);
  assert.throws(() => parseCsv('a,b\n"oops,1'), /unterminated/i);
});

test('git-log-only mode and since/until window filters', () => {
  const inputs = readFixture();
  const gitOnly = buildLedger(
    { gitLog: inputs.gitLog, requests: inputs.requests, hypotheses: inputs.hypotheses, outcomes: inputs.outcomes },
    { settlementDays: 14, asOf: '2026-04-15' }
  );
  assert.equal(gitOnly.totals.entries, 23);
  // git-log alone has no PR bodies; value trailers still classify value entries.
  assert.equal(gitOnly.totals.by_class.value, 10);

  const febOnly = fixtureLedger({ since: '2026-02-01', until: '2026-02-29' });
  assert.deepEqual(febOnly.entries.map((e) => e.pr), ['#107', '#108', '#109', '#110', '#111', '#112', '#113', '#114', '#115']);
  assert.deepEqual(febOnly.window, { since: '2026-02-01', until: '2026-02-29' });
});

test('resolution helpers are pure and clone their inputs', () => {
  const inputs = readFixture();
  const ledger = fixtureLedger();
  const entries = ledger.entries.map((e) => ({ ...e }));
  const before = JSON.stringify(entries);
  const charged = resolveChargebacks(entries, { settlementDays: 14 });
  const settled = settleLedger(charged, { settlementDays: 14, asOf: '2026-04-15' });
  assert.equal(JSON.stringify(entries), before);
  assert.equal(settled.length, entries.length);
  const cascades = computeCascades(settled, { settlementDays: 14 });
  assert.equal(cascades.length, 5);
  assert.equal(cascades[0].chain_label, '#107>#111>#114');
  assert.equal(cascades[0].file, 'import/csv.ts');
  assert.equal(cascades[0].depth, 3);
  const hyps = computeHypotheses(settled, normalizeHypotheses(inputs.hypotheses), parseCsv(inputs.outcomes), normalizeRequests(inputs.requests), { asOf: '2026-04-15' });
  assert.equal(hyps.length, 4);
  const periods = summarizeByPeriod(settled);
  assert.equal(periods.length, 3);
  const totals = summarizeTotals(settled, { openPullRequestsExcluded: 1 });
  assert.equal(totals.entries, 23);
  assert.equal(totals.open_pull_requests_excluded, 1);
  const csv = toCsv(ledger);
  assert.equal(csv.trim().split('\n').length, 24);
});
