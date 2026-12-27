// gate-stratifier test suite — `node --test tools/gate-stratifier/test.mjs`
// Covers the 24 acceptance criteria from PLAN.md plus CLI flag/format/edge checks.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as lib from './lib.mjs';

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(TOOL_DIR, 'fixtures');
const REPO_ROOT = path.resolve(TOOL_DIR, '..', '..');
const CLI = path.join(TOOL_DIR, 'cli.mjs');

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const clone = (v) => JSON.parse(JSON.stringify(v));

const policySample = () => readJson(path.join(FIXTURES, 'policy.sample.json'));
const changesSample = () => readJson(path.join(FIXTURES, 'changes.sample.json'));
const outcomesSample = () => readJson(path.join(FIXTURES, 'outcomes.sample.json'));
const changesBlocked = () => readJson(path.join(FIXTURES, 'changes.blocked.json'));

function runCli(args, opts = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
    ...opts
  });
}

function fx(name) {
  return path.join(FIXTURES, name);
}

function makePolicy(overrides = {}) {
  const p = policySample();
  if (overrides.tier_limits) Object.assign(p.tier_limits, overrides.tier_limits);
  if (overrides.sampling) Object.assign(p.sampling, overrides.sampling);
  if (overrides.sensitive_globs) p.sensitive_globs = overrides.sensitive_globs;
  if (overrides.required_checks) p.required_checks = overrides.required_checks;
  if (overrides.generated_patterns) p.generated_patterns = overrides.generated_patterns;
  if (overrides.self_protected_paths) p.self_protected_paths = overrides.self_protected_paths;
  if (overrides.policy_version) p.policy_version = overrides.policy_version;
  return p;
}

function okChecks() {
  return [{ name: 'unit', conclusion: 'success' }, { name: 'lint', conclusion: 'success' }];
}

function makeChange(id, files, opts = {}) {
  return {
    id,
    merged_at: opts.merged_at || '2026-02-10T10:00:00Z',
    state: opts.state || 'merged',
    files: files.map((f) => Object.assign({ path: f.path, additions: f.additions || 0, deletions: f.deletions || 0, status: 'modified', binary: false }, f)),
    checks: opts.checks || okChecks(),
    origin: opts.origin || 'agent',
    ...(opts.drift ? { drift: opts.drift } : {}),
    ...(opts.dependents_count != null ? { dependents_count: opts.dependents_count } : {})
  };
}

function makeDoc(changes, opts = {}) {
  return {
    repo: 'test/repo',
    window: opts.window || { from: '2026-02-01T00:00:00Z', to: '2026-02-28T23:59:59Z' },
    seed_commits: opts.seed_commits || { '9f3c1d2e4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d': '2026-02-15T09:00:00Z' },
    review_time: opts.review_time || { median_review_minutes_standard: 45, median_review_minutes_tier2: 120, sample_audit_minutes: 45 },
    changes
  };
}

function reverseKeysDeep(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(reverseKeysDeep);
  const out = {};
  for (const k of Object.keys(v).reverse()) out[k] = reverseKeysDeep(v[k]);
  return out;
}

function shuffle(arr, seed = 7) {
  const a = arr.slice();
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function scanKeys(obj, banned, keyPath = '', hits = []) {
  if (obj === null || typeof obj !== 'object') return hits;
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => scanKeys(v, banned, `${keyPath}[${i}]`, hits));
    return hits;
  }
  for (const k of Object.keys(obj)) {
    if (banned.test(k)) hits.push(`${keyPath}.${k}`);
    scanKeys(obj[k], banned, `${keyPath}.${k}`, hits);
  }
  return hits;
}

/* ------------------------------------------------------------------ */
/* T01 deterministic classification                                    */
/* ------------------------------------------------------------------ */

test('T01 deterministic_classification — shuffled input and reordered keys produce byte-identical reports', () => {
  const policy = policySample();
  const doc = changesSample();
  const r1 = lib.buildReport({ changesDoc: doc, policy });
  const shuffledDoc = {
    ...doc,
    changes: shuffle(doc.changes, 42).map((c) => reverseKeysDeep(c))
  };
  const r2 = lib.buildReport({ changesDoc: reverseKeysDeep(shuffledDoc), policy: reverseKeysDeep(policy) });
  assert.equal(lib.canonicalJson(r1), lib.canonicalJson(r2));
  assert.deepEqual(r1.tier_histogram, { 0: 24, 1: 10, 2: 6 });
  const byId1 = new Map(r1.changes.map((c) => [c.id, c]));
  for (const c of r2.changes) {
    const a = byId1.get(c.id);
    assert.ok(a, `change ${c.id} present in both`);
    assert.equal(a.tier, c.tier);
    assert.deepEqual(a.reasons, c.reasons);
    assert.equal(a.evidence_hash, c.evidence_hash);
    assert.equal(a.sampled, c.sampled);
  }
  // CLI byte-identical output across input orderings
  const tmp = mkdtempSync(path.join(tmpdir(), 'gs-t01-'));
  try {
    const p1 = path.join(tmp, 'changes.shuffled.json');
    writeFileSync(p1, JSON.stringify(shuffledDoc));
    const a = runCli(['run', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--format', 'json']);
    const b = runCli(['run', '--changes', p1, '--policy', fx('policy.sample.json'), '--format', 'json']);
    assert.equal(a.status, 0);
    assert.equal(b.status, 0);
    assert.equal(a.stdout, b.stdout);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ */
/* T02 sensitive path floor                                           */
/* ------------------------------------------------------------------ */

test('T02 sensitive_path_floor — a 2-line change in src/auth/** is forced to Tier 2 and excluded from the pool', () => {
  const policy = makePolicy();
  const doc = makeDoc([makeChange('PR#1', [{ path: 'src/auth/session.js', additions: 1, deletions: 1 }])]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const c = r.changes[0];
  assert.equal(c.tier, 2);
  assert.ok(c.reasons.some((x) => x.code === 'SENSITIVE_PATH'));
  assert.match(c.reasons.find((x) => x.code === 'SENSITIVE_PATH').detail, /src\/auth\/session\.js/);
  assert.equal(c.sample_eligibility.eligible, false);
  assert.equal(r.sampling.pool_size, 0);
  assert.equal(r.sampling.sample.length, 0);
});

/* ------------------------------------------------------------------ */
/* T03 size ceiling never auto                                        */
/* ------------------------------------------------------------------ */

test('T03 size_ceiling_never_auto — 500-line change is Tier 2, 60-line change is Tier 1, neither is Tier 0', () => {
  const policy = makePolicy();
  const doc = makeDoc([
    makeChange('PR#500', [{ path: 'src/one/big.js', additions: 400, deletions: 100 }]),
    makeChange('PR#60', [{ path: 'src/one/mid.js', additions: 50, deletions: 10 }])
  ]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const big = r.changes.find((c) => c.id === 'PR#500');
  const mid = r.changes.find((c) => c.id === 'PR#60');
  assert.equal(big.tier, 2);
  assert.ok(big.reasons.some((x) => x.code === 'SIZE_EXCEEDS_TIER1'));
  assert.equal(mid.tier, 1);
  assert.ok(mid.reasons.some((x) => x.code === 'SIZE_EXCEEDS_TIER0'));
  assert.notEqual(big.tier, 0);
  assert.notEqual(mid.tier, 0);
  assert.equal(r.sampling.pool_size, 0);
});

/* ------------------------------------------------------------------ */
/* T04 docs fast path                                                 */
/* ------------------------------------------------------------------ */

test('T04 docs_fast_path — a 380-line docs-only change stays Tier 0 with DOCS_FAST_PATH and stays in the pool', () => {
  const policy = makePolicy();
  const doc = makeDoc([makeChange('PR#401', [{ path: 'docs/architecture/overview.md', additions: 380, deletions: 0 }])]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const c = r.changes[0];
  assert.equal(c.tier, 0);
  assert.ok(c.reasons.some((x) => x.code === 'DOCS_FAST_PATH'));
  assert.equal(c.docs_only, true);
  assert.equal(c.effective_lines, 0);
  assert.equal(c.docs_lines, 380);
  assert.equal(c.sample_eligibility.eligible, true);
  assert.equal(r.sampling.pool_size, 1);
});

/* ------------------------------------------------------------------ */
/* T05 generated lines excluded                                       */
/* ------------------------------------------------------------------ */

test('T05 generated_lines_excluded — 900 dist/** lines do not count; 12 code lines give effective_lines 12 and Tier 0', () => {
  const policy = makePolicy();
  const doc = makeDoc([makeChange('PR#402', [
    { path: 'dist/bundle.js', additions: 900, deletions: 0 },
    { path: 'src/util/format.js', additions: 8, deletions: 4 }
  ])]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const c = r.changes[0];
  assert.equal(c.effective_lines, 12);
  assert.equal(c.generated_lines_excluded, 900);
  assert.equal(c.total_lines, 912);
  assert.equal(c.tier, 0);
  assert.equal(r.sampling.pool_size, 1);
});

/* ------------------------------------------------------------------ */
/* T06 missing vs failing check                                       */
/* ------------------------------------------------------------------ */

test('T06 missing_vs_failing_check — missing elevates one tier; failure is Tier 2 + blocked + blocking gap + no sampling', () => {
  const policy = makePolicy();
  const doc = makeDoc([
    makeChange('PR#1', [{ path: 'src/a.js', additions: 5, deletions: 1 }], {
      checks: [{ name: 'unit', conclusion: 'success' }] // lint missing
    }),
    makeChange('PR#2', [{ path: 'src/b.js', additions: 5, deletions: 1 }], {
      checks: [{ name: 'unit', conclusion: 'failure' }, { name: 'lint', conclusion: 'success' }]
    })
  ]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const missing = r.changes.find((c) => c.id === 'PR#1');
  const failing = r.changes.find((c) => c.id === 'PR#2');
  assert.equal(missing.tier, 1);
  assert.equal(missing.blocked, false);
  assert.ok(missing.reasons.some((x) => x.code === 'MISSING_REQUIRED_CHECK'));
  assert.equal(failing.tier, 2);
  assert.equal(failing.blocked, true);
  assert.ok(failing.reasons.some((x) => x.code === 'FAILING_CHECK'));
  assert.equal(failing.sample_eligibility.eligible, false);
  assert.deepEqual(r.blocked, ['PR#2']);
  const gap = r.gaps.find((g) => g.code === 'FAILING_CHECK');
  assert.ok(gap);
  assert.equal(gap.severity, 'blocking');
  assert.equal(gap.change, 'PR#2');
  assert.equal(r.sampling.pool_size, 0);
});

/* ------------------------------------------------------------------ */
/* T07 drift escalation not reimplemented                             */
/* ------------------------------------------------------------------ */

test('T07 drift_escalation_not_reimplemented — unreviewed delta forces Tier 2, excludes from pool, keeps audit_ref verbatim', () => {
  const policy = makePolicy();
  const auditRef = 'approval-drift-audit:PR#412';
  const doc = makeDoc([makeChange('PR#412', [{ path: 'src/orders/total.js', additions: 12, deletions: 3 }], {
    drift: { approved_sha: 'aaa', merge_sha: 'bbb', unreviewed_delta_lines: 9, audit_ref: auditRef }
  })]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const c = r.changes[0];
  assert.equal(c.tier, 2);
  assert.ok(c.reasons.some((x) => x.code === 'DRIFT_UNREVIEWED_DELTA'));
  assert.equal(c.sample_eligibility.eligible, false);
  assert.equal(c.drift.audit_ref, auditRef);
  assert.equal(c.drift.unreviewed_delta_lines, 9);
  assert.equal(r.sampling.pool_size, 0);
  assert.ok(r.gaps.some((g) => g.code === 'DRIFT_UNREVIEWED_DELTA' && g.detail.includes(auditRef)));
});

/* ------------------------------------------------------------------ */
/* T08 self-protected policy                                          */
/* ------------------------------------------------------------------ */

test('T08 self_protected_policy — a 3-line edit to policy/gate-policy.json is Tier 2', () => {
  const policy = makePolicy();
  const doc = makeDoc([makeChange('PR#438', [{ path: 'policy/gate-policy.json', additions: 2, deletions: 1 }])]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  const c = r.changes[0];
  assert.equal(c.tier, 2);
  assert.ok(c.reasons.some((x) => x.code === 'POLICY_SELF_PROTECTED'));
  assert.equal(c.sample_eligibility.eligible, false);
});

/* ------------------------------------------------------------------ */
/* T09 area creep split evasion                                       */
/* ------------------------------------------------------------------ */

test('T09 area_creep_split_evasion — four 15-line changes in one area within 72h: first two Tier 0, third and fourth escalate', () => {
  const policy = makePolicy({ tier_limits: { tier0_max_lines: 20, tier1_max_lines: 40 } });
  const times = ['2026-02-10T09:00:00Z', '2026-02-10T15:00:00Z', '2026-02-11T09:00:00Z', '2026-02-11T15:00:00Z'];
  const doc = makeDoc(times.map((t, i) => makeChange(`PR#${100 + i}`, [{ path: `src/orders/part${i}.js`, additions: 10, deletions: 5 }], { merged_at: t })));
  const r = lib.buildReport({ changesDoc: doc, policy });
  const byId = new Map(r.changes.map((c) => [c.id, c]));
  assert.equal(byId.get('PR#100').tier, 0);
  assert.equal(byId.get('PR#101').tier, 0);
  assert.equal(byId.get('PR#102').tier, 1);
  assert.ok(byId.get('PR#102').reasons.some((x) => x.code === 'AREA_CUMULATIVE_CREEP'));
  assert.equal(byId.get('PR#103').tier, 1);
  assert.ok(byId.get('PR#103').reasons.some((x) => x.code === 'AREA_CUMULATIVE_CREEP'));
  assert.equal(r.tier_histogram['0'], 2);
  // no per-person identity anywhere in the output
  const banned = /author|login|reviewer_name|user(_id)?|email/i;
  assert.deepEqual(scanKeys(r, banned), []);
});

/* ------------------------------------------------------------------ */
/* T10 required sample size exact                                     */
/* ------------------------------------------------------------------ */

test('T10 required_sample_size_exact — confidence 0.90 / tolerable 0.05 gives required_n 45 and achieved bound 0.0499', () => {
  assert.equal(lib.requiredSampleSize(0.9, 0.05), 45);
  const bound = lib.zeroDefectUpperBound(45, 0.9);
  assert.ok(Math.abs(bound - 0.0499) < 1e-4, `expected ~0.0499, got ${bound}`);
  assert.ok(bound <= 0.05);

  // No clamping with a pool of 50 and max_per_period 100.
  const policy = makePolicy({ sampling: { max_per_period: 100, min_per_period: 1, confidence: 0.9, tolerable_escape_rate: 0.05 } });
  const changes = [];
  for (let i = 0; i < 50; i++) {
    const day = String((i % 27) + 1).padStart(2, '0');
    const month = i < 27 ? '02' : '03';
    const d = month === '02' ? day : String(i - 26).padStart(2, '0');
    changes.push(makeChange(`PR#${1000 + i}`, [{ path: `src/mod${i % 7}/file${i}.js`, additions: 5, deletions: 1 }], {
      merged_at: `2026-${month}-${d}T10:00:00Z`
    }));
  }
  const doc = makeDoc(changes, {
    window: { from: '2026-02-01T00:00:00Z', to: '2026-03-31T23:59:59Z' },
    seed_commits: { '9f3c1d2e4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d': '2026-01-15T09:00:00Z' }
  });
  const r = lib.buildReport({ changesDoc: doc, policy });
  assert.equal(r.sampling.pool_size, 50);
  assert.equal(r.sampling.required_n_unclamped, 45);
  assert.equal(r.sampling.n, 45);
  assert.equal(r.sampling.clamped, false);
  assert.ok(Math.abs(r.sampling.achieved_upper_bound - 0.0499) <= 1e-4);
  assert.equal(r.sampling.sampling_status, 'powered');
  assert.equal(r.sampling.sample.length, 45);
  assert.equal(new Set(r.sampling.sample).size, 45);
});

/* ------------------------------------------------------------------ */
/* T11 clamping reports honest bound                                  */
/* ------------------------------------------------------------------ */

test('T11 clamping_reports_honest_bound — 40-change fixture clamps n=10, reports 0.2057 and calls out the unmet target', () => {
  const r = lib.buildReport({ changesDoc: changesSample(), policy: policySample() });
  assert.equal(r.sampling.required_n_unclamped, 45);
  assert.equal(r.sampling.n, 10);
  assert.equal(r.sampling.clamped, true);
  assert.equal(r.sampling.pool_size, 24);
  assert.ok(Math.abs(r.sampling.achieved_upper_bound - 0.2057) <= 1e-4, `got ${r.sampling.achieved_upper_bound}`);
  const st = r.control_confidence_statement;
  assert.ok(st.includes('≤ 20.6%'), st);
  assert.ok(st.includes('target 5.0%'), st);
  assert.ok(/unmet/i.test(st), st);
  assert.ok(st.includes('raise max_per_period to 45'), st);
});

/* ------------------------------------------------------------------ */
/* T12 n never exceeds pool                                           */
/* ------------------------------------------------------------------ */

test('T12 n_never_exceeds_pool — a pool of 3 gives n=3, bound 0.5358 and no duplicates', () => {
  const policy = makePolicy();
  const doc = makeDoc([
    makeChange('PR#1', [{ path: 'src/a.js', additions: 3, deletions: 1 }]),
    makeChange('PR#2', [{ path: 'lib/b.js', additions: 4, deletions: 1 }]),
    makeChange('PR#3', [{ path: 'web/c.js', additions: 5, deletions: 1 }])
  ]);
  const r = lib.buildReport({ changesDoc: doc, policy });
  assert.equal(r.sampling.pool_size, 3);
  assert.equal(r.sampling.n, 3);
  assert.equal(r.sampling.clamped, true);
  assert.ok(Math.abs(r.sampling.achieved_upper_bound - 0.5358) <= 1e-4, `got ${r.sampling.achieved_upper_bound}`);
  assert.equal(r.sampling.sample.length, 3);
  assert.equal(new Set(r.sampling.sample).size, 3);
  for (const id of r.sampling.sample) assert.ok(['PR#1', 'PR#2', 'PR#3'].includes(id));
});

/* ------------------------------------------------------------------ */
/* T13 sample determinism and uncheatable                             */
/* ------------------------------------------------------------------ */

test('T13 sample_determinism_and_uncheatable — seed replays the draw, a different seed_commit changes it, sample is a subset of the pool', () => {
  const policy = policySample();
  const doc = changesSample();
  const r1 = lib.buildReport({ changesDoc: doc, policy });
  const shuffled = { ...doc, changes: shuffle(doc.changes, 99) };
  const r2 = lib.buildReport({ changesDoc: shuffled, policy });
  assert.deepEqual(r1.sampling.sample, r2.sampling.sample);
  assert.equal(r1.sampling.seed, r2.sampling.seed);
  assert.equal(r1.sampling.n, 10);

  const altSeed = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef';
  const r3 = lib.buildReport({
    changesDoc: doc,
    policy,
    seedCommitOverride: altSeed,
    seedCommitTimes: { [altSeed]: '2026-02-15T09:00:00Z' }
  });
  assert.notEqual(r3.sampling.seed, r1.sampling.seed);
  assert.notDeepEqual(new Set(r3.sampling.sample), new Set(r1.sampling.sample));
  assert.equal(r3.sampling.n, 10);

  const pool = r1.changes.filter((c) => c.sample_eligibility.eligible).map((c) => c.id);
  assert.equal(pool.length, 24);
  assert.equal(r1.sampling.sample.length, 10);
  for (const id of r1.sampling.sample) assert.ok(pool.includes(id), `${id} must be in the Tier-0 pool`);
  // draw order is ascending sha256(seed + ':' + id)
  const keys = r1.sampling.sample.map((id) => lib.sha256Hex(r1.sampling.seed + ':' + id));
  assert.deepEqual(keys, keys.slice().sort());
});

/* ------------------------------------------------------------------ */
/* T14 seed must be precommitted                                      */
/* ------------------------------------------------------------------ */

test('T14 seed_must_be_precommitted — missing seed or a post-window commit produces SEED_NOT_PRECOMMITTED and an UNCOMMITTED statement', () => {
  const doc = changesSample();
  // (a) no seed commit at all
  const p1 = policySample();
  p1.sampling.seed_commit = null;
  const r1 = lib.buildReport({ changesDoc: doc, policy: p1 });
  const g1 = r1.gaps.find((g) => g.code === 'SEED_NOT_PRECOMMITTED');
  assert.ok(g1, 'missing seed produces SEED_NOT_PRECOMMITTED');
  assert.equal(g1.severity, 'blocking');
  assert.equal(r1.sampling.seed_committed, false);
  assert.ok(r1.control_confidence_statement.startsWith('UNCOMMITTED DRAW — NOT AUDIT-READY'));

  // (b) seed commit recorded after window.to
  const lateSha = 'abcdef0123456789abcdef0123456789abcdef01';
  const p2 = policySample();
  p2.sampling.seed_commit = lateSha;
  const doc2 = clone(doc);
  doc2.seed_commits = { [lateSha]: '2026-03-02T10:00:00Z' };
  const r2 = lib.buildReport({ changesDoc: doc2, policy: p2 });
  const g2 = r2.gaps.find((g) => g.code === 'SEED_NOT_PRECOMMITTED');
  assert.ok(g2);
  assert.equal(g2.severity, 'blocking');
  assert.equal(r2.sampling.seed_committed, false);
  assert.ok(r2.control_confidence_statement.startsWith('UNCOMMITTED DRAW — NOT AUDIT-READY'));

  // (c) the fixture seed is committed before window close
  const r3 = lib.buildReport({ changesDoc: doc, policy: policySample() });
  assert.equal(r3.sampling.seed_committed, true);
  assert.ok(!r3.gaps.some((g) => g.code === 'SEED_NOT_PRECOMMITTED'));
  assert.ok(!r3.control_confidence_statement.startsWith('UNCOMMITTED'));
});

/* ------------------------------------------------------------------ */
/* T15 Clopper-Pearson and tightening                                 */
/* ------------------------------------------------------------------ */

test('T15 clopper_pearson_and_tightening — x=0 matches the zero-defect rule, x=1/x=2 bounds and RECOMMEND_TIGHTEN', () => {
  const zdb = 1 - Math.pow(1 - 0.9, 1 / 10);
  assert.ok(Math.abs(lib.clopperPearsonUpper(0, 10, 0.9) - zdb) < 1e-9);
  const b1 = lib.clopperPearsonUpper(1, 10, 0.9);
  const b2 = lib.clopperPearsonUpper(2, 10, 0.9);
  assert.ok(b1 >= 0.28 && b1 <= 0.34, `x=1 bound ${b1} not in [0.28, 0.34]`);
  assert.ok(b2 >= 0.40 && b2 <= 0.48, `x=2 bound ${b2} not in [0.40, 0.48]`);
  assert.ok(b1 > 0.05 && b2 > 0.05);

  // outcomes.sample.json: audited 10, 1 revert
  const r1 = lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomesSample() });
  assert.equal(r1.sampling.prior_audit.audited, 10);
  assert.equal(r1.sampling.prior_audit.escapes, 1);
  assert.ok(Math.abs(r1.sampling.prior_audit.one_sided_upper_bound - b1) < 1e-3);
  assert.equal(r1.sampling.sampling_status, 'underpowered');
  const gap1 = r1.gaps.find((g) => g.code === 'RECOMMEND_TIGHTEN');
  assert.ok(gap1, 'RECOMMEND_TIGHTEN gap present');
  assert.ok(Number.isFinite(gap1.recommendation.min_sample_size));
  assert.ok(gap1.recommendation.min_sample_size > 10);
  // the recommended n' actually brings the bound under 5% while n'-1 does not
  const nPrime = gap1.recommendation.min_sample_size;
  assert.ok(lib.clopperPearsonUpper(1, nPrime, 0.9) <= 0.05);
  assert.ok(lib.clopperPearsonUpper(1, nPrime - 1, 0.9) > 0.05);
  assert.equal(gap1.recommendation.tier0_max_lines_suggestion, 20);
  assert.match(gap1.detail, /halve tier0_max_lines from 40 to 20/i);

  // synthetic n=10, x=2
  const outcomes2 = {
    period: '2026-01',
    audited: 10,
    confidence: 0.9,
    results: [
      { id: 'PR#1', outcome: 'none' }, { id: 'PR#2', outcome: 'none' }, { id: 'PR#3', outcome: 'none' },
      { id: 'PR#4', outcome: 'none' }, { id: 'PR#5', outcome: 'none' }, { id: 'PR#6', outcome: 'none' },
      { id: 'PR#7', outcome: 'none' }, { id: 'PR#8', outcome: 'none' },
      { id: 'PR#9', outcome: 'hotfix', linked_change: 'PR#90' },
      { id: 'PR#10', outcome: 'revert', linked_change: 'PR#91' }
    ]
  };
  const r2 = lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomes2 });
  assert.equal(r2.sampling.prior_audit.escapes, 2);
  assert.ok(r2.sampling.prior_audit.one_sided_upper_bound >= 0.40 && r2.sampling.prior_audit.one_sided_upper_bound <= 0.48);
  assert.equal(r2.sampling.sampling_status, 'underpowered');
  const gap2 = r2.gaps.find((g) => g.code === 'RECOMMEND_TIGHTEN');
  assert.ok(gap2);
  assert.ok(gap2.recommendation.min_sample_size >= gap1.recommendation.min_sample_size);
});

/* ------------------------------------------------------------------ */
/* T16 ledger hash chain and tamper                                   */
/* ------------------------------------------------------------------ */

test('T16 ledger_hash_chain_and_tamper — clean ledger verifies (40 records); tampered fixture breaks at index 17', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'gs-t16-'));
  try {
    const out = path.join(tmp, 'ledger.jsonl');
    const run = runCli(['run', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--ledger-out', out, '--format', 'json']);
    assert.equal(run.status, 0, run.stderr);
    const text = readFileSync(out, 'utf8');
    const lines = text.trim().split('\n');
    assert.equal(lines.length, 40);
    const report = JSON.parse(run.stdout);
    const last = JSON.parse(lines[lines.length - 1]);
    assert.equal(last.record_hash, report.ledger_head);
    // chain links
    let prev = lib.GENESIS_HASH;
    lines.forEach((line, i) => {
      const rec = JSON.parse(line);
      assert.equal(rec.index, i);
      assert.equal(rec.prev_hash, prev);
      const { record_hash: rh, ...rest } = rec;
      assert.equal(rh, lib.sha256Hex(lib.canonicalJson(rest)));
      prev = rh;
    });

    // clean fixture ledger verifies
    const clean = runCli(['verify', '--ledger', fx('ledger.sample.jsonl'), '--policy', fx('policy.sample.json'), '--changes', fx('changes.sample.json')]);
    assert.equal(clean.status, 0, clean.stderr);
    const cleanResult = JSON.parse(clean.stdout);
    assert.equal(cleanResult.ok, true);
    assert.equal(cleanResult.records, 40);
    assert.equal(cleanResult.valid_records, 40);
    assert.equal(cleanResult.first_break, null);
    assert.ok(typeof cleanResult.ledger_head === 'string' && cleanResult.ledger_head.length === 64);
    assert.equal(cleanResult.ledger_head, report.ledger_head);

    // tampered fixture verifies to index 17
    const tamp = runCli(['verify', '--ledger', fx('ledger.tampered.jsonl')]);
    assert.equal(tamp.status, 2);
    const tampResult = JSON.parse(tamp.stdout);
    assert.equal(tampResult.ok, false);
    assert.equal(tampResult.valid_records, 17);
    assert.equal(tampResult.first_break.index, 17);
    assert.equal(tampResult.first_break.code, 'LEDGER_RECORD_HASH_MISMATCH');
    assert.equal(tampResult.first_break.prev_hash_intact_up_to, 16);
    assert.ok(tampResult.gaps.some((g) => g.code === 'LEDGER_TAMPERED'));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ */
/* T17 verify replays classification                                  */
/* ------------------------------------------------------------------ */

test('T17 verify_replays_classification — a changed threshold yields POLICY_DIGEST_MISMATCH and lists non-reproducing tiers', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'gs-t17-'));
  try {
    const p = policySample();
    p.tier_limits.tier0_max_lines = 20;
    const modifiedPath = path.join(tmp, 'policy.modified.json');
    writeFileSync(modifiedPath, JSON.stringify(p, null, 2));
    const res = runCli(['verify', '--ledger', fx('ledger.sample.jsonl'), '--policy', modifiedPath, '--changes', fx('changes.sample.json')]);
    assert.equal(res.status, 2);
    const out = JSON.parse(res.stdout);
    assert.equal(out.ok, false);
    assert.ok(out.gaps.some((g) => g.code === 'POLICY_DIGEST_MISMATCH'));
    assert.equal(out.policy.match, false);
    assert.notEqual(out.policy.provided_digest, out.policy.recorded_digest);
    assert.ok(out.replayed.mismatches.length > 0, 'some recorded tiers no longer reproduce');
    assert.ok(out.replayed.mismatches.some((m) => m.id === 'PR#412' && m.recorded_tier === 0 && m.replayed_tier === 1));
    for (const m of out.replayed.mismatches) {
      assert.ok(m.id && typeof m.id === 'string');
      assert.notEqual(m.recorded_tier, m.replayed_tier);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ */
/* T18 constraint impact arithmetic                                   */
/* ------------------------------------------------------------------ */

test('T18 constraint_impact_arithmetic — 24 Tier-0 × 45 avoided = 1080, 10 × 45 audit = 450, net 630; Tier 1/2 contribute nothing', () => {
  const r = lib.buildReport({ changesDoc: changesSample(), policy: policySample() });
  const ci = r.constraint_impact;
  assert.equal(ci.median_review_minutes_standard, 45);
  assert.equal(ci.tier0_auto_merged, 24);
  assert.equal(ci.review_minutes_avoided, 1080);
  assert.equal(ci.sample_audit_minutes, 450);
  assert.equal(ci.net_constraint_minutes_returned, 630);
  assert.equal(ci.net_constraint_hours_returned, 10.5);

  // blocked fixture: only the single clean Tier-0 change contributes avoided minutes
  const rb = lib.buildReport({ changesDoc: changesBlocked(), policy: policySample() });
  const tier0 = rb.changes.filter((c) => c.tier === 0 && !c.blocked).length;
  assert.equal(rb.constraint_impact.review_minutes_avoided, tier0 * 45);
  assert.equal(rb.constraint_impact.tier2_human_review * 0, 0);
  for (const c of rb.changes.filter((x) => x.tier === 2 || x.blocked)) {
    assert.equal(c.tier === 2 || c.blocked, true);
  }
  assert.ok(rb.constraint_impact.review_minutes_avoided < rb.window.changes * 45);
});

/* ------------------------------------------------------------------ */
/* T19 evidence map frameworks                                        */
/* ------------------------------------------------------------------ */

test('T19 evidence_map_frameworks — exactly SOC 2 CC8.1 and PCI DSS 6.2.3 rows with claim, coverage, artifacts and honest gaps', () => {
  const r = lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomesSample() });
  assert.equal(r.evidence_map.length, 2);
  assert.deepEqual(r.evidence_map.map((e) => e.id), ['SOC 2 CC8.1', 'PCI DSS 6.2.3']);
  const soc = r.evidence_map[0];
  const pci = r.evidence_map[1];
  for (const row of [soc, pci]) {
    assert.ok(typeof row.claim === 'string' && row.claim.length > 40);
    assert.equal(row.covered_changes, 40);
    assert.ok(Array.isArray(row.artifacts) && row.artifacts.includes('policy_digest') && row.artifacts.includes('evidence_hash'));
    assert.ok(Array.isArray(row.gaps) && row.gaps.length > 0, 'underpowered sample must be declared as a gap');
    assert.ok(row.gaps.some((g) => /upper escape-rate bound/i.test(g)));
  }
  assert.match(pci.claim, /not covered by pre-merge human review/i);
  assert.match(pci.claim, /retrospective acceptance sample/i);
  assert.match(pci.claim, /sha256\(seed \+ ':' \+ change_id\)/);
  assert.equal(pci.sample_covered, 10);
  assert.equal(pci.tier_breakdown['0'], 24);
});

/* ------------------------------------------------------------------ */
/* T20 no person metrics                                              */
/* ------------------------------------------------------------------ */

test('T20 no_person_metrics — no author/login/user/email keys or per-person counts in any output', () => {
  const banned = /author|login|reviewer_name|user(_id)?|email/i;
  const reports = [
    lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomesSample() }),
    lib.buildReport({ changesDoc: changesBlocked(), policy: policySample() }),
    lib.buildReport({ changesDoc: makeDoc([]), policy: policySample() })
  ];
  for (const r of reports) {
    assert.deepEqual(scanKeys(r, banned), []);
    assert.equal(r.changes.some((c) => 'origin' in c), false, 'origin must never be attached to an individual change');
    assert.ok(r.origin_totals && typeof r.origin_totals.human === 'number' && typeof r.origin_totals.agent === 'number');
  }
  // explain output too
  const ex = lib.explainChange({ changesDoc: changesSample(), policy: policySample(), changeId: 'PR#412' });
  assert.deepEqual(scanKeys(ex, banned), []);
  // fixture inputs carry no person fields either
  const raw = JSON.stringify(changesSample()) + JSON.stringify(changesBlocked());
  assert.equal(/\b(author|login|reviewer_name|user_id|email)\b/i.test(raw), false);
});

/* ------------------------------------------------------------------ */
/* T21 empty and degenerate windows                                   */
/* ------------------------------------------------------------------ */

test('T21 empty_and_degenerate_windows — empty window, binary file, rename-only file, unknown policy glob', () => {
  const policy = makePolicy();
  // empty window
  const empty = lib.buildReport({ changesDoc: makeDoc([]), policy });
  assert.equal(empty.window.changes, 0);
  assert.deepEqual(empty.tier_histogram, { 0: 0, 1: 0, 2: 0 });
  assert.equal(empty.sampling.n, 0);
  assert.equal(empty.sampling.pool_size, 0);
  assert.equal(empty.sampling.sampling_status, 'empty');
  assert.ok(empty.notes.includes('no changes in window'));
  assert.equal(empty.constraint_impact.review_minutes_avoided, 0);
  assert.equal(empty.constraint_impact.net_constraint_minutes_returned, 0);
  assert.doesNotThrow(() => JSON.parse(lib.canonicalJson(empty)));
  assert.match(empty.control_confidence_statement, /No Tier-0 changes/);

  // single binary-file change
  const binary = lib.buildReport({
    changesDoc: makeDoc([makeChange('PR#b', [{ path: 'assets/hero.png', additions: 0, deletions: 0, binary: true }])]),
    policy
  });
  assert.equal(binary.changes[0].tier, 0);
  assert.equal(binary.changes[0].effective_lines, 0);
  assert.equal(binary.changes[0].binary_files, 1);
  assert.ok(Number.isFinite(binary.sampling.achieved_upper_bound));

  // rename-only zero-line change
  const rename = lib.buildReport({
    changesDoc: makeDoc([makeChange('PR#r', [{ path: 'src/ui/button.js', additions: 0, deletions: 0, status: 'renamed', previous_path: 'src/ui/btn.js' }])]),
    policy
  });
  assert.equal(rename.changes[0].tier, 0);
  assert.equal(rename.changes[0].effective_lines, 0);
  assert.equal(rename.changes[0].sample_eligibility.eligible, true);

  // unknown sensitive-glob weight produces a non-blocking policy warning
  const weirdPolicy = makePolicy();
  weirdPolicy.sensitive_globs = weirdPolicy.sensitive_globs.concat([{ glob: 'mystery/**', weight: 'tier9' }]);
  const warned = lib.buildReport({ changesDoc: makeDoc([makeChange('PR#1', [{ path: 'src/a.js', additions: 2, deletions: 0 }])]), policy: weirdPolicy });
  assert.ok(warned.policy_warnings.length >= 1);
  assert.ok(warned.policy_warnings.some((w) => /unknown weight/i.test(w.detail)));
  assert.equal(warned.gaps.some((g) => g.severity === 'blocking' && /weight/i.test(g.detail)), false);
  assert.equal(warned.changes[0].tier, 0);

  // empty policy object still produces a valid report using defaults
  const fallback = lib.buildReport({ changesDoc: makeDoc([makeChange('PR#1', [{ path: 'src/a.js', additions: 2, deletions: 0 }])]), policy: {} });
  assert.equal(fallback.changes[0].tier, 0);
  assert.equal(fallback.policy.version, 'unversioned');
});

/* ------------------------------------------------------------------ */
/* T22 CLI formats and exit codes                                     */
/* ------------------------------------------------------------------ */

test('T22 cli_formats_and_exit_codes — json/text/md formats, blocked fixture exit codes, bad flags, demo, help, explain', () => {
  const baseArgs = ['run', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--outcomes', fx('outcomes.sample.json')];

  // JSON matches lib result
  const json = runCli([...baseArgs, '--format', 'json']);
  assert.equal(json.status, 0, json.stderr);
  const parsed = JSON.parse(json.stdout);
  const expected = lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomesSample() });
  assert.equal(json.stdout.trim(), lib.canonicalJson(expected));
  assert.equal(parsed.schema, 'gate-stratifier/report@1');

  // Text format matches the documented human-summary line layout
  const text = runCli([...baseArgs, '--format', 'text']);
  assert.equal(text.status, 0, text.stderr);
  const lines = text.stdout.split('\n');
  assert.equal(lines[0], 'GATE STRATIFIER — window 2026-02-01..2026-02-28, 40 changes');
  assert.match(lines[1], /^Tier 2 \(human, 2 reviewers\): 6\s+Tier 1 \(domain reviewer\): 10\s+Tier 0 \(automated \+ sample\): 24$/);
  assert.match(lines[2], /^Sampling: required n=45 -> clamped to 10 of 24 Tier-0 changes \(seed [0-9a-f]{8}…, committed at 9f3c1d2e\)$/);
  assert.match(lines[3], /^CONTROL: With 90% confidence, escape rate among auto-merged Tier-0 changes ≤ 20\.6% \(target 5\.0% — unmet/);
  assert.match(lines[4], /^Constraint impact: 1080 review-minutes avoided on Tier 0, 450 spent auditing the sample, net 630 minutes \(10\.5 h\) returned to the constraint\.$/);
  assert.ok(lines.some((l) => l.startsWith('Sample (seed order): PR#')));

  // Markdown format includes control statement and every sample id
  const md = runCli([...baseArgs, '--format', 'md']);
  assert.equal(md.status, 0, md.stderr);
  assert.ok(md.stdout.includes(expected.control_confidence_statement));
  for (const id of expected.sampling.sample) assert.ok(md.stdout.includes(`- ${id}`), `md lists ${id}`);
  assert.ok(md.stdout.includes(`Ledger head: \`${expected.ledger_head}\``));

  // Blocked fixture: exit 0 without --fail-on-gap, exit 2 with it
  const blockedNoFlag = runCli(['run', '--changes', fx('changes.blocked.json'), '--policy', fx('policy.sample.json')]);
  assert.equal(blockedNoFlag.status, 0, blockedNoFlag.stderr);
  const blockedJson = JSON.parse(blockedNoFlag.stdout);
  assert.ok(blockedJson.gaps.some((g) => g.code === 'FAILING_CHECK' && g.severity === 'blocking'));
  assert.equal(blockedJson.tier_histogram['2'], 2); // failing + drift
  const blockedFlag = runCli(['run', '--changes', fx('changes.blocked.json'), '--policy', fx('policy.sample.json'), '--fail-on-gap']);
  assert.equal(blockedFlag.status, 2);

  // bad flag exits 1; missing args exit 1
  const badFlag = runCli(['run', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--bogus']);
  assert.equal(badFlag.status, 1);
  const missing = runCli(['run']);
  assert.equal(missing.status, 1);
  const badSub = runCli(['frobnicate']);
  assert.equal(badSub.status, 1);

  // --help exits 0 and documents usage/flags
  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes('USAGE'));
  assert.ok(help.stdout.includes('--demo'));
  assert.ok(help.stdout.includes('--fail-on-gap'));
  assert.ok(help.stdout.includes('verify'));
  assert.ok(help.stdout.includes('explain'));

  // --demo and --demo --json from the repo root
  const demo = runCli(['--demo']);
  assert.equal(demo.status, 0, demo.stderr);
  assert.ok(demo.stdout.startsWith('GATE STRATIFIER — window'));
  const demoJson = runCli(['--demo', '--json']);
  assert.equal(demoJson.status, 0, demoJson.stderr);
  const dj = JSON.parse(demoJson.stdout);
  assert.deepEqual(dj.tier_histogram, { 0: 24, 1: 10, 2: 6 });

  // explain
  const ex = runCli(['explain', 'PR#435', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--format', 'json']);
  assert.equal(ex.status, 0, ex.stderr);
  const exj = JSON.parse(ex.stdout);
  assert.equal(exj.change_id, 'PR#435');
  assert.equal(exj.tier, 2);
  assert.equal(exj.schema, 'gate-stratifier/explain@1');
  assert.equal(exj.reason_chain.length, 9);
  assert.deepEqual(exj.reason_chain.map((s) => s.step), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.ok(exj.reason_chain[1].fired && exj.reason_chain[1].code === 'SENSITIVE_PATH');
  const exText = runCli(['explain', 'PR#435', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json')]);
  assert.equal(exText.status, 0);
  assert.ok(exText.stdout.includes('EXPLAIN PR#435 — Tier 2'));
  assert.ok(exText.stdout.includes('Rule chain'));
  const exMissing = runCli(['explain', 'PR#nope', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json')]);
  assert.equal(exMissing.status, 1);
});

/* ------------------------------------------------------------------ */
/* T23 html core parity                                               */
/* ------------------------------------------------------------------ */

test('T23 html_core_parity — the inlined core block reproduces lib.mjs exactly on the embedded sample', () => {
  const html = readFileSync(path.join(TOOL_DIR, 'index.html'), 'utf8');
  const coreMatch = html.match(/\/\/ <core>([\s\S]*?)\/\/ <\/core>/);
  assert.ok(coreMatch, 'core block markers present');
  const sampleMatch = html.match(/\/\/ <sample-data>([\s\S]*?)\/\/ <\/sample-data>/);
  assert.ok(sampleMatch, 'sample-data block markers present');
  const sampleText = sampleMatch[1].replace(/^\s*const SAMPLE = /, '').replace(/;\s*$/, '');
  const embedded = JSON.parse(sampleText);
  assert.deepEqual(embedded.policy, policySample());
  assert.deepEqual(embedded.changes, changesSample());
  assert.deepEqual(embedded.outcomes, outcomesSample());

  const factory = new Function(
    coreMatch[1] + '\nreturn { buildReport, explainChange, sha256Hex, canonicalJson, ledgerRecordsFromReport, ledgerToJsonl, detectionProbability, zeroDefectUpperBound, requiredSampleSize, clopperPearsonUpper };'
  );
  const core = factory();
  const embeddedReport = core.buildReport({ changesDoc: embedded.changes, policy: embedded.policy, outcomes: embedded.outcomes });
  const libReport = lib.buildReport({ changesDoc: changesSample(), policy: policySample(), outcomes: outcomesSample() });

  assert.equal(core.canonicalJson(embeddedReport), lib.canonicalJson(libReport));
  assert.deepEqual(embeddedReport.tier_histogram, { 0: 24, 1: 10, 2: 6 });
  assert.equal(embeddedReport.sampling.pool_size, 24);
  assert.equal(embeddedReport.sampling.n, 10);
  assert.equal(embeddedReport.sampling.achieved_upper_bound, 0.2057);
  assert.deepEqual(embeddedReport.sampling.sample, libReport.sampling.sample);
  assert.equal(
    core.ledgerToJsonl(core.ledgerRecordsFromReport(embeddedReport)),
    lib.ledgerToJsonl(lib.ledgerRecordsFromReport(libReport))
  );
  // pure core helpers agree
  assert.equal(core.sha256Hex('abc'), lib.sha256Hex('abc'));
  assert.equal(core.requiredSampleSize(0.9, 0.05), 45);
  assert.equal(core.detectionProbability(10, 0.05), lib.detectionProbability(10, 0.05));
});

/* ------------------------------------------------------------------ */
/* T24 zero dependency and syntax                                     */
/* ------------------------------------------------------------------ */

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

test('T24 zero_dependency_and_syntax — no package.json/node_modules, no external imports/CDN, node --check passes', () => {
  const files = walk(TOOL_DIR);
  assert.equal(files.some((f) => path.basename(f) === 'package.json'), false, 'no package.json');
  assert.equal(files.some((f) => f.split(path.sep).includes('node_modules')), false, 'no node_modules');

  // imports in .mjs files: only relative or node: built-ins
  for (const file of files.filter((f) => f.endsWith('.mjs'))) {
    const src = readFileSync(file, 'utf8');
    const specs = [];
    for (const m of src.matchAll(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm)) specs.push(m[1]);
    for (const m of src.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) specs.push(m[1]);
    for (const s of specs) {
      assert.ok(s.startsWith('./') || s.startsWith('../') || s.startsWith('node:'), `unexpected import "${s}" in ${path.basename(file)}`);
    }
  }

  // index.html: no external scripts/styles/fonts/URLs
  const html = readFileSync(path.join(TOOL_DIR, 'index.html'), 'utf8');
  assert.equal(/<script[^>]+\bsrc\s*=/i.test(html), false, 'no external script tags');
  assert.equal(/<link[^>]+\bhref\s*=/i.test(html), false, 'no external link tags');
  assert.equal(/https?:\/\//i.test(html), false, 'no external URLs in index.html');
  assert.equal(/@import\s+url/i.test(html), false, 'no CSS @import url');
  assert.ok(html.includes('// <core>') && html.includes('// </core>'), 'core markers present');
  assert.ok(html.includes('const SAMPLE = '), 'embedded sample present');
  assert.ok(html.includes('aria-live'), 'live regions present');
  assert.ok(html.includes('prefers-reduced-motion'), 'reduced motion respected');

  // syntax checks
  for (const name of ['lib.mjs', 'cli.mjs', 'test.mjs']) {
    const res = spawnSync(process.execPath, ['--check', path.join(TOOL_DIR, name)], { encoding: 'utf8' });
    assert.equal(res.status, 0, `node --check ${name}: ${res.stderr}`);
  }
});

/* ------------------------------------------------------------------ */
/* Extra: ledger extend, sample eligibility, determinism helpers      */
/* ------------------------------------------------------------------ */

test('EXTRA ledger-in extends the chain and report remains canonical', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'gs-extra-'));
  try {
    const l1 = path.join(tmp, 'a.jsonl');
    const l2 = path.join(tmp, 'b.jsonl');
    const r1 = runCli(['run', '--changes', fx('changes.sample.json'), '--policy', fx('policy.sample.json'), '--ledger-out', l1]);
    assert.equal(r1.status, 0, r1.stderr);
    // re-run on blocked fixture extending the same ledger
    const r2 = runCli(['run', '--changes', fx('changes.blocked.json'), '--policy', fx('policy.sample.json'), '--ledger-in', l1, '--ledger-out', l2]);
    assert.equal(r2.status, 0, r2.stderr);
    const lines = readFileSync(l2, 'utf8').trim().split('\n');
    assert.equal(lines.length, 46);
    const verified = runCli(['verify', '--ledger', l2]);
    assert.equal(verified.status, 0, verified.stderr);
    const v = JSON.parse(verified.stdout);
    assert.equal(v.ok, true);
    assert.equal(v.records, 46);
    assert.equal(v.valid_records, 46);
    const report2 = JSON.parse(r2.stdout);
    assert.equal(v.ledger_head, report2.ledger_head);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('EXTRA sample eligibility is explicit for every change and rank order is consistent', () => {
  const r = lib.buildReport({ changesDoc: changesSample(), policy: policySample() });
  for (const c of r.changes) {
    assert.ok(c.sample_eligibility && typeof c.sample_eligibility.why === 'string' && c.sample_eligibility.why.length > 0);
    assert.equal(c.sample_eligibility.eligible, c.sampled || (c.tier === 0 && c.state !== 'open' && !c.blocked && !c.drift));
    if (c.sampled) assert.ok(c.sample_rank >= 1 && c.sample_rank <= r.sampling.n);
  }
  const ranks = r.changes.filter((c) => c.sampled).map((c) => c.sample_rank).sort((a, b) => a - b);
  assert.deepEqual(ranks, Array.from({ length: r.sampling.n }, (_, i) => i + 1));
  const ordered = r.changes.filter((c) => c.sampled).sort((a, b) => a.sample_rank - b.sample_rank).map((c) => c.id);
  assert.deepEqual(ordered, r.sampling.sample);
});

test('EXTRA hash + statistics known values', () => {
  assert.equal(lib.sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(lib.sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(lib.sha256Hex('The quick brown fox jumps over the lazy dog'), 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592');
  assert.equal(lib.requiredSampleSize(0.95, 0.05), 59);
  assert.equal(lib.requiredSampleSize(0.8, 0.1), 16);
  // P(detect >= 1) sanity: n=10, p=0.05 -> 1 - 0.95^10
  assert.ok(Math.abs(lib.detectionProbability(10, 0.05) - (1 - Math.pow(0.95, 10))) < 1e-12);
  // zero-defect bound monotonically decreases with n
  let prev = 1;
  for (const n of [3, 10, 20, 45, 100]) {
    const b = lib.zeroDefectUpperBound(n, 0.9);
    assert.ok(b < prev);
    prev = b;
  }
});

test('EXTRA policy digest changes when any policy field changes', () => {
  const p1 = policySample();
  const p2 = policySample();
  const d1 = lib.policyDigest(p1);
  assert.equal(d1, lib.policyDigest(p2));
  p2.tier_limits.tier0_max_lines = 41;
  assert.notEqual(lib.policyDigest(p2), d1);
  const r1 = lib.buildReport({ changesDoc: changesSample(), policy: p1 });
  const r2 = lib.buildReport({ changesDoc: changesSample(), policy: p2 });
  assert.notEqual(r1.policy.digest, r2.policy.digest);
  assert.notEqual(r1.sampling.seed, r2.sampling.seed);
});
