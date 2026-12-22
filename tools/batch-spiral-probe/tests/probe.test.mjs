import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { normalizePrs, parseChangelog } from '../input.mjs';
import { analyze, bootstrapCI, fitTwoRegimes, overproduction, pairPrs, scopeCreep, withinAuthorElasticity } from '../lib.mjs';

const fixtureURL = name => new URL('../fixtures/' + name, import.meta.url);
const fixturePath = name => fileURLToPath(fixtureURL(name));
const loadPrs = name => JSON.parse(readFileSync(fixtureURL(name), 'utf8'));
const spiral = loadPrs('spiral.json');
const agentTail = loadPrs('agent-tail.json');
const healthy = loadPrs('healthy.json');
const changelog = parseChangelog(readFileSync(fixtureURL('CHANGELOG.sample.md'), 'utf8'));
const cli = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../cli.mjs', import.meta.url)), ...args], { encoding: 'utf8' });

test('spiral recovers the planted elasticity, creep, overproduction and release targets', () => {
  const report = analyze(spiral, { changelog });
  assert.equal(spiral.length, 400);
  assert.equal(report.verdict, 'spiral_confirmed');
  assert.equal(report.diagnosis, 'batching');
  assert.ok(Math.abs(report.elasticity - .35) < .10);
  assert.ok(report.ci95[0] > 0 && report.ci95[1] > report.ci95[0]);
  assert.equal(report.pairs_used, 380);
  assert.equal(report.scope_creep_rate, 67 / 400);
  assert.equal(report.overproduction.flag, true);
  assert.equal(report.overproduction.changelog_trend, 0);
  const baseline = spiral.filter(pr => pr.created_at.slice(0, 7) === report.rope.baseline_month)
    .map(pr => pr.additions + pr.deletions).sort((a, b) => a - b);
  const percentile = (baseline.length - 1) * .75;
  const p75 = baseline[Math.floor(percentile)] * (1 - percentile % 1) + baseline[Math.ceil(percentile)] * (percentile % 1);
  assert.ok(report.rope.size_ceiling_lines <= p75);
  assert.ok(report.rope.t1_target_hours > 2 && report.rope.t1_target_hours < 3);
  assert.ok(report.rope.projected_lead_time_days_saved > 0);
  assert.ok(report.scatter.length > 0 && report.histogram.length > 0);
  assert.deepEqual(analyze(spiral, { changelog }), report);
});

test('agent-tail fixture has a stable median and an upper regime near 240 lines', () => {
  const report = analyze(agentTail, { changelog, agentPattern: /^fixture-machine-/i });
  assert.ok(['no_spiral', 'inconclusive'].includes(report.verdict));
  assert.equal(report.diagnosis, 'agent_tail');
  assert.ok(report.regimes.tail.share >= .10 && report.regimes.tail.share <= .20);
  assert.ok(report.regimes.tail.mean_lines >= 180 && report.regimes.tail.mean_lines <= 300);
  assert.equal(report.regimes.tagged_tail_share, 1);
  assert.ok(Math.max(...report.monthly.map(row => row.median_size)) - Math.min(...report.monthly.map(row => row.median_size)) <= 3);
  assert.equal(report.rope, null);
  assert.equal(report.overproduction.flag, false);
  assert.equal(fitTwoRegimes(normalizePrs(agentTail)).tagged_tail_share, null);
});

test('healthy fixture has short waits, little scope creep and neither diagnosis', () => {
  const report = analyze(healthy, { changelog });
  assert.equal(report.verdict, 'no_spiral');
  assert.equal(report.diagnosis, 'neither');
  assert.ok(report.scope_creep_rate < .05);
  assert.ok(report.monthly.every(row => row.median_t1_h < 2));
  assert.equal(report.overproduction.flag, false);
});

test('pair threshold affects inference and sparse cohorts are suppressed across the report', () => {
  const highThreshold = analyze(spiral, { minPairs: 381 });
  assert.equal(highThreshold.verdict, 'inconclusive');
  assert.equal(highThreshold.ci95, null);
  assert.ok(Number.isFinite(highThreshold.elasticity));
  assert.equal(highThreshold.rope, null);
  const allowed = new Set(spiral.slice(0, 4).map(pr => pr.user.login));
  const sparse = analyze(spiral.filter(pr => allowed.has(pr.user.login)), { changelog });
  assert.equal(sparse.verdict, 'inconclusive');
  for (const key of ['pairs_used', 'elasticity', 'ci95', 'regimes', 'scope_creep_rate', 'scope_creep_measured', 'rope']) {
    assert.equal(sparse[key], null, key);
  }
  for (const key of ['monthly', 'scatter', 'histogram']) assert.deepEqual(sparse[key], [], key);
  assert.equal(sparse.overproduction.flag, null);
});

test('fixed effects remove between-author differences and cluster bootstrap is seeded', () => {
  const pairs = Array.from({ length: 8 }, (_, group) =>
    [1, 2, 3, 5].map(within => ({
      group, x: within + group * 100, y: (.15 + group * .06) * within - group * 200
    }))).flat();
  const slope = withinAuthorElasticity(pairs);
  assert.ok(Math.abs(slope - .36) < 1e-12);
  const settings = { iterations: 200, seed: 17 };
  const range = bootstrapCI(pairs, settings);
  assert.ok(range[0] > 0 && range[0] < slope && range[1] > slope);
  assert.deepEqual(bootstrapCI(pairs, settings), range);
  assert.notDeepEqual(bootstrapCI(pairs, { ...settings, seed: 27 }), range);
  assert.equal(withinAuthorElasticity(pairs.filter(pair => pair.group < 4)), null);
});

test('T1 ignores author reviews, bots, pending and out-of-window activity', () => {
  const pr = {
    author: { login: 'Maker' }, number: 1, createdAt: '2026-01-01T08:00:00Z',
    mergedAt: '2026-01-01T15:00:00Z', additions: 20, deletions: 2,
    timelineItems: { nodes: [
      { __typename: 'ReadyForReviewEvent', createdAt: '2026-01-01T09:00:00Z' },
      { __typename: 'ReviewRequestedEvent', createdAt: '2026-01-01T10:00:00Z' },
      { __typename: 'PullRequestReview', author: { login: 'reviewer' }, submittedAt: '2026-01-01T08:30:00Z' }
    ] },
    reviews: { nodes: [
      { author: { login: 'MAKER' }, submittedAt: '2026-01-01T09:10:00Z' },
      { author: { login: 'automation[bot]' }, submittedAt: '2026-01-01T09:15:00Z' },
      { author: { login: 'automation', __typename: 'Bot' }, submittedAt: '2026-01-01T09:20:00Z' },
      { author: { login: 'reviewer' }, state: 'PENDING', submittedAt: '2026-01-01T09:40:00Z' },
      { author: { login: 'reviewer' }, state: 'APPROVED', submittedAt: '2026-01-01T12:00:00Z' },
      { author: { login: 'late' }, submittedAt: '2026-01-01T16:00:00Z' }
    ] }
  };
  const [normalized] = normalizePrs({ nodes: [pr] });
  assert.equal(normalized.t1, 3);
  assert.equal(normalized.size, 22);
  assert.notEqual(normalized.group, 'maker');
  const [unreviewed] = normalizePrs([{ ...pr, reviews: [{ author: { login: 'late' }, submittedAt: '2026-01-01T16:00:00Z' }] }]);
  assert.equal(unreviewed.t1, null);
});

test('pairs follow the immediate prior PR and use only waits observed by the next creation', () => {
  const make = (number, hour, review, size = 20) => ({
    number, created_at: `2026-01-01T${hour}:00:00Z`, review_requested_at: `2026-01-01T${hour}:00:00Z`,
    first_non_author_review_at: review ? `2026-01-01T${review}:00:00Z` : null,
    author_login: 'fixture-author', additions: size, deletions: 0
  });
  const records = [make(1, '01', '09'), make(2, '04', null), make(3, '10', '10'), make(4, '13', '13'), make(5, '14', null, 0)];
  const pairs = pairPrs(normalizePrs([...records].reverse()));
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].x, Math.log(1 / 60));
  assert.equal(pairs[0].y, Math.log(20));
});

test('scope creep uses strict post-request path changes and keeps an evidence denominator', () => {
  const created = '2026-01-01T09:00:00Z';
  const request = '2026-01-01T10:00:00Z';
  const after = '2026-01-01T11:00:00Z';
  const variants = [
    { original_paths: ['src/core.js'], commits: [{ date: request, paths: ['packages/old.js'] }, { date: after, paths: ['src/extra.js'] }] },
    { original_paths: ['src/core.js'], commits: [{ date: after, paths: ['docs/new.md', 'docs/again.md'] }] },
    { commits: [{ date: request, paths: ['src/core.js'] }, { date: after, paths: ['src/extra.js'] }] },
    { commits: [{ date: created, paths: ['src/core.js'] }, { date: after, paths: ['lib/extra.js'] }] },
    { original_paths: ['src/core.js'], commits: [{ date: created, paths: ['src/core.js'] }] },
    { original_paths: ['src/core.js'], commits: [{ date: after }] },
    { files: [{ filename: 'src/core.js' }], commits: [{ date: after, paths: ['src/core.js', 'docs/new.md'] }] }
  ];
  const records = variants.map((variant, index) => ({
    ...variant, created_at: created, review_requested_at: request, author_login: 'scope-fixture-' + index
  }));
  assert.deepEqual(scopeCreep(normalizePrs(records)), { rate: 2 / 5, measured: 5 });
});

test('git numstat fallback matches linked PRs and commits while preserving reported diff sizes', () => {
  const history = [
    'commit abcdef123456', 'Date: 2026-01-01T08:00:00Z', '    Do something (#42)', '4\t2\tsrc/main.js',
    'commit abcdef123457', '    Do additional work (#43)', '10\t2\tsrc/{main.js => app.js}', '-\t-\tasset.png',
    'commit abcdef123458', '    Merge pull request #44 from team/feature'
  ].join('\n');
  const make = extra => ({ ...extra, created_at: '2026-01-01T09:00:00Z', author_login: 'fixture-maker' });
  const normalized = normalizePrs([
    make({ number: 42 }),
    make({ number: 43, additions: 54, deletions: 2, commits: [{ sha: 'abcdef123457', timestamp: '2026-01-01T10:00:00Z' }] }),
    make({ number: 44, commits: [{ sha: 'abcdef123456', timestamp: '2026-01-01T10:00:00Z' }] }),
    make({ number: 45 })
  ], { gitLog: history });
  assert.deepEqual(normalized.map(pr => pr.size), [6, 56, 6, null]);
  assert.deepEqual(normalized[1].commits[0].paths, ['src/main.js', 'src/app.js', 'asset.png']);
});

test('changelog counts only dated customer entries and the flag requires coverage', () => {
  const markdown = [
    '# Changelog', '## Unreleased', '- Draft change', '## [1.0.0] - 2026-01-06',
    '### Added', '- Customer feature', '  - Nested detail', '### Internal', '- Updates',
    '## 2026-03-14', '### Fixed', '- Customer fix', '## 2026-04-12', '### Internal', '- CI changes'
  ].join('\n');
  // The two-space indented bullet is a nested detail and does not add a customer entry.
  assert.deepEqual([...parseChangelog(markdown)], [['2026-01', 1], ['2026-03', 1], ['2026-04', 0]]);
  const releases = parseChangelog(JSON.stringify({ releases: [
    { published_at: '2026-01-05', entries: ['Feature', { customer_facing: false }] },
    { published_at: '2026-02-05', draft: true, body: '- Unreleased' },
    { month: '2026-03', count: 3 }
  ] }));
  assert.deepEqual([...releases], [['2026-01', 1], ['2026-03', 3]]);
  const incomplete = analyze(spiral, { changelog: releases });
  assert.equal(incomplete.monthly[1].changelog_entries, 0);
  assert.equal(incomplete.monthly.at(-1).changelog_entries, null);
  assert.equal(incomplete.overproduction.flag, null);
  assert.equal(overproduction([
    { month: '2026-01', median_size: 20, pr_count: 40, changelog_entries: 1 },
    { month: '2026-02', median_size: 40, pr_count: 80, changelog_entries: 2 }
  ]).flag, false);
});

test('CLI exit codes, demo and help work as standalone entry points', () => {
  const demo = cli('--demo');
  assert.equal(demo.status, 0);
  assert.match(demo.stdout, /spiral confirmed/);
  const confirmed = cli('--prs', fixturePath('spiral.json'), '--json');
  assert.equal(confirmed.status, 2);
  assert.equal(JSON.parse(confirmed.stdout).verdict, 'spiral_confirmed');
  assert.equal(cli('--prs', fixturePath('healthy.json'), '--format', 'md').status, 0);
  assert.equal(cli('--prs', fixturePath('spiral.json'), '--min-pairs', '10000').status, 0);
  assert.equal(cli('--help').status, 0);
  assert.equal(cli('--prs', fixturePath('spiral.json'), '--bootstrap', '0').status, 1);
  assert.equal(cli('--prs', '/nonexistent').status, 1);
});

test('reports and embedded demo never serialize logins, hashes, or per-author rows', () => {
  const directory = mkdtempSync(join(tmpdir(), 'batch-spiral-'));
  try {
    const output = join(directory, 'report.html');
    for (const format of ['json', 'md', 'html']) {
      const run = cli('--prs', fixturePath('spiral.json'), '--format', format, '--out', output);
      assert.equal(run.status, 2, run.stderr);
      const rendered = readFileSync(output, 'utf8');
      assert.doesNotMatch(rendered, /fixture-(maker|reviewer|machine)|\b[a-f\d]{64}\b|"(login|author_login|group|hash|user|author|per_author)"\s*:/i);
      if (format === 'html') {
        const embedded = JSON.parse(/<script type="application\/json" id="report-data">([\s\S]+?)<\/script>/.exec(rendered)[1]);
        assert.equal(embedded.verdict, 'spiral_confirmed');
        assert.equal(embedded.overproduction.flag, null);
        assert.doesNotMatch(rendered, /<script\s+src=|<link\s+[^>]*href=/i);
      }
    }
    const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const embedded = JSON.parse(/<script type="application\/json" id="report-data">([\s\S]+?)<\/script>/.exec(template)[1]);
    assert.deepEqual(embedded, analyze(spiral, { changelog }));
    const bad = join(directory, 'bad.json');
    writeFileSync(bad, '{ "author": "fixture-private-login",');
    const run = cli('--prs', bad);
    assert.equal(run.status, 1);
    assert.doesNotMatch(run.stderr, /fixture-private-login/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
