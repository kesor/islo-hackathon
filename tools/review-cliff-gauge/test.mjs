import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  allenCunneenWq, analyze, erlangC, estimateQueueParams, loadTimelines, parseGitLog, solveLambdaMax, verdict, workingCalendar,
} from './lib.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const fixture = name => readFile(join(root, 'fixtures', `${name}.json`), 'utf8');
const opts = { crypto: webcrypto };
const cli = (args, options = {}) => spawnSync(process.execPath, [join(root, 'cli.mjs'), ...args], { encoding: 'utf8', cwd: root, ...options });
const near = (actual, expected, tolerance = 1e-6) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
const cases = new Map([
  ['below-knee', 'below-knee'], ['on-cliff', 'on-cliff'], ['dm-routing-misfit', 'model-misfit'],
  ['bimodal-batch', 'below-knee'], ['customer-linked', 'model-misfit'], ['sentinel-names', 'below-knee'],
]);

async function temporary(t) {
  const directory = await mkdtemp(join(tmpdir(), 'review-cliff-gauge-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('Erlang C, Kingman, variability adjustment and saturation match reference values', () => {
  near(erlangC(1, .5), .5);
  near(erlangC(2, .5), 1 / 3);
  near(erlangC(3, 2 / 3), 4 / 9);
  near(erlangC(2.5, .5), (erlangC(2, .5) + erlangC(3, .5)) / 2);
  near(allenCunneenWq(1, .5, 1), 1);
  near(allenCunneenWq(1, .8, 1), 4);
  near(allenCunneenWq(1, .95, 1), 19);
  near(allenCunneenWq(1, .8, 2, 1, 3), 16);
  near(allenCunneenWq(2, .5, 1), 1 / 3);
  assert.equal(allenCunneenWq(2, 1, 1), Infinity);
  assert.equal(allenCunneenWq(2, 1.2, 1), Infinity);
});

test('rope is monotone and returns the largest feasible rate', () => {
  near(solveLambdaMax(1, 1, 1, 1, 4), .8);
  for (const capacity of [.4, 1, 1.7, 3.2, 10]) {
    let previous = 0;
    for (const slo of [.25, 1, 4, 10]) {
      const rate = solveLambdaMax(capacity, .7, 1.1, 1.7, slo);
      const rho = rate * .7 / capacity;
      assert.ok(rate > previous);
      near(allenCunneenWq(capacity, rho, .7, 1.1, 1.7), slo);
      assert.ok(allenCunneenWq(capacity, (rate + .001) * .7 / capacity, .7, 1.1, 1.7) > slo);
      assert.ok(allenCunneenWq(capacity + 1, rate * .7 / (capacity + 1), .7, 1.1, 1.7) <= slo);
      previous = rate;
    }
  }
});

test('fit band and knee derivative produce the four business verdicts', () => {
  const conditions = { meanService: 1, predicted: 4, observed: 5.4 };
  assert.equal(verdict({ ...conditions, rho: .5, slope: 3 }).status, 'below-knee');
  assert.equal(verdict({ ...conditions, rho: .5, slope: 3.01 }).status, 'at-knee');
  assert.equal(verdict({ ...conditions, rho: .9, slope: 4 }).status, 'on-cliff');
  assert.equal(verdict({ ...conditions, rho: 1, observed: null }).status, 'on-cliff');
  assert.equal(verdict({ ...conditions, rho: .5, observed: 5.41 }).status, 'model-misfit');
  assert.equal(verdict({ ...conditions, rho: .5, observed: 2.59 }).status, 'model-misfit');
  assert.equal(verdict({ ...conditions, rho: .5, observed: null }).status, 'insufficient-data');
});

test('fixtures distinguish utilization-driven waits from model misfit', async () => {
  const below = await analyze(await fixture('below-knee'), opts);
  assert.equal(below.verdict, 'below-knee');
  near(below.pool.rho, .5, .02);
  near(below.wait.fit_ratio, 1, .35);
  near(below.wait.littles_law_wip_check.ratio_observed_to_predicted, 1, .25);
  const cliff = await analyze(await fixture('on-cliff'), opts);
  assert.equal(cliff.verdict, 'on-cliff');
  assert.ok(cliff.pool.rho >= .9 && cliff.rope.excess_starts_per_week > 0);
  assert.ok(cliff.levers[1].lambda_per_hour < cliff.pool.lambda_per_hour);
  assert.ok(cliff.levers[1].predicted_wq_hours < cliff.wait.predicted_wq_hours);
  const misfit = await analyze(await fixture('dm-routing-misfit'), opts);
  assert.equal(misfit.verdict, 'model-misfit');
  near(misfit.pool.rho, .45, .02);
  near(misfit.wait.fit_ratio, 6, .5);
  assert.match(misfit.verdict_explanation, /hidden review requests/);
});

test('weighted split changes service variability and customer-day scenarios', async () => {
  const input = await fixture('bimodal-batch');
  const report = await analyze(input, opts);
  const [split, repeat, added] = report.levers;
  assert.equal(split.affected_round_samples, 15);
  assert.ok(split.cs2 < report.pool.cs2);
  assert.ok(split.predicted_wq_hours < report.wait.predicted_wq_hours);
  assert.ok(split.customer_days_saved > 0);
  assert.ok(added.predicted_wq_hours <= report.wait.predicted_wq_hours);
  near(repeat.delta_hours, 0);
  const unsplit = await analyze(input, { ...opts, largePrLines: 250 });
  assert.equal(unsplit.levers[0].affected_round_samples, 0);
  near(unsplit.levers[0].predicted_wq_hours, unsplit.wait.predicted_wq_hours);
});

test('customer links and failure demand are counted in working time', async () => {
  const report = await analyze(await fixture('customer-linked'), {
    ...opts, changelog: await readFile(join(root, 'fixtures/CHANGELOG.md'), 'utf8'), customerRefRegex: 'ACME-\\d+',
  });
  assert.equal(report.customer.customer_linked_prs, 4);
  near(report.customer.customer_days_in_queue, (4 + 5 + 3 + 1) / 9);
  near(report.customer.failure_demand_queue_hours, 2 + 5);
  near(report.customer.unclassified_queue_hours, 0);
  near(report.weekly.reduce((total, week) => total + week.customer_queue_hours, 0), 13);
  const [example] = JSON.parse(await fixture('customer-linked'));
  const project = 'customer/support';
  const qualified = { ...example, body: `Closes elsewhere/service#301 and https://github.com/${project}/issues/302` };
  const localIssues = await analyze([qualified], opts);
  assert.equal(localIssues.customer.customer_linked_prs, 0);
  const remoteIssues = await analyze({ pull_requests: [qualified], issues: [{ number: 302, project, labels: ['support'] }] }, opts);
  assert.equal(remoteIssues.customer.customer_linked_prs, 1);
});

test('calendar clips weekends and rounds deduplicate requests, exclude bots and authors, and preserve waiting inventory', async () => {
  const calendar = workingCalendar('Mon-Fri 09:00-18:00 UTC');
  near(calendar.between(Date.parse('2026-10-09T17:00:00Z'), Date.parse('2026-10-12T10:00:00Z')), 2);
  near(workingCalendar('Fri-Mon 07:30-10:00 UTC').hoursPerWeek, 10);
  const monday = (type, time, actor = 'reviewer', extra = {}) => ({ type, actor_hash: actor, at: `2026-10-12T${time}:00Z`, ...extra });
  const input = [
    { number: 1, author_hash: 'author', events: [
      { type: 'review_requested', at: '2026-10-09T17:00:00Z' }, monday('approved', '10:00'),
    ] },
    { number: 2, author_hash: 'author', events: [
      monday('review_requested', '09:00'), monday('review_requested', '09:05'), monday('commented', '09:10', 'author'),
      monday('commented', '09:12', 'ci-agent', { is_bot: true }), monday('commented', '09:13', 'dependabot[bot]'),
      monday('changes_requested', '10:30'), monday('reviewed', '10:45'), monday('review_requested', '11:00'),
      monday('commented', '12:00'), monday('approved', '12:20'),
    ] },
    { number: 3, author_hash: 'author', events: [monday('ready_for_review', '13:00')] },
  ];
  const params = estimateQueueParams(await loadTimelines(input, opts), { window: '2026-10-12..2026-10-12' });
  assert.equal(params.initialStarts, 2);
  assert.equal(params.roundStarts, 3);
  assert.equal(params.repeatRounds, 1);
  near(params.observedT1, 1.5);
  near(params.observedT2, 110 / 60);
  near(params.meanService, (.25 + 20 / 60) / 2);
  near(params.cEffective, 2 / 9);
  near(params.observedWip, 8.5 / 9);
});

test('merge-time fallback closes the wait and an overloaded queue serializes safely', async () => {
  const logs = parseGitLog('2026-10-05T10:00:00+00:00\tMerge pull request #8 from topics/stuff\n');
  const input = [{ number: 8, events: [{ type: 'review_requested', at: '2026-10-05T09:00:00Z' }] }];
  const fallback = await analyze(input, { ...opts, mergeTimes: logs });
  near(fallback.wait.littles_law_wip_check.observed_open_review_wip, 1 / 9);
  assert.equal(fallback.verdict, 'insufficient-data');
  const overloaded = await analyze(Array.from({ length: 8 }, (_, index) => ({ number: index + 1, events: [
    { type: 'review_requested', at: '2026-10-05T09:00:00Z' }, { type: 'approved', actor_hash: 'pool', at: '2026-10-05T09:10:00Z' },
  ] })), opts);
  assert.ok(overloaded.pool.rho >= 1);
  assert.equal(overloaded.wait.state, 'unstable');
  assert.equal(overloaded.wait.predicted_wq_hours, null);
  assert.equal(overloaded.verdict, 'on-cliff');
  assert.equal(overloaded.levers[2].wait_state, 'finite');
});

test('CLI accepts stdin and formats, repeats deterministic JSON, and uses documented exit codes', async () => {
  const first = cli(['--demo', '--json']);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(cli(['--demo', '--json']).stdout, first.stdout);
  assert.equal(JSON.parse(first.stdout).verdict, 'on-cliff');
  assert.match(cli(['--demo']).stdout, /Review Cliff Gauge/);
  assert.match(cli(['--help']).stdout, /Usage/);
  assert.match(cli(['--demo', '--format', 'csv']).stdout, /^metric,value\n/);
  assert.equal(cli(['--demo', '--fail-on', 'on-cliff']).status, 1);
  assert.equal(cli(['fixtures/below-knee.json', '--fail-on', 'on-cliff']).status, 0);
  for (const flag of ['--per-reviewer', '--by-author', '--group-by', '--individual', '--leaderboard']) {
    assert.equal(cli(['--demo', flag]).status, 2);
  }
  assert.equal(cli(['--demo', '--slo-hours', '0']).status, 2);
  assert.equal(cli(['--demo', '--window', '2026-02-30..2026-03-05']).status, 2);
  assert.equal(cli(['--demo', '--working-hours', 'invalid']).status, 2);
  const stdin = cli(['-', '--json'], { input: await fixture('below-knee') });
  assert.equal(stdin.status, 0, stdin.stderr);
  assert.equal(JSON.parse(stdin.stdout).verdict, 'below-knee');
  assert.equal(cli(['-', '--json'], { input: 'invalid {"name":"Maya Chen"}' }).status, 2);
});

test('actors receive a fresh salt per import and leave no identity or digest in any report format', async t => {
  const input = await fixture('sentinel-names');
  const normalized = await loadTimelines(input, opts);
  const another = await loadTimelines(input, opts);
  const reviewer = normalized[0].events.find(event => event.actor).actor;
  assert.match(reviewer, /^[a-f\d]{64}$/);
  assert.notEqual(another[0].events.find(event => event.actor).actor, reviewer);
  assert.equal(normalized[1].events.find(event => event.actor).actor, reviewer);
  const output = join(await temporary(t), 'report.html');
  for (const format of ['json', 'md', 'csv']) {
    const run = cli(['-', '--format', format, '--html', output], { input });
    assert.equal(run.status, 0, run.stderr);
    assert.doesNotMatch(run.stdout, /Maya|Olivier|example\.test|\b[a-f\d]{64}\b/);
  }
  const offline = await readFile(output, 'utf8');
  const embedded = /<script type="application\/json" id="initial-report">(.*?)<\/script>/.exec(offline)[1];
  assert.equal(JSON.parse(embedded).verdict, 'below-knee');
  assert.doesNotMatch(offline, /Maya|Olivier|example\.test|\b[a-f\d]{64}\b/);
});

test('offline HTML embeds an up-to-date module and matches CLI verdicts and metrics', async () => {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  const built = spawnSync(process.execPath, [join(root, 'scripts/embed-dashboard.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc=/i);
  const code = /<script type="module" id="queue-module">([\s\S]*?)<\/script>/.exec(html)[1];
  const inline = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  for (const [name, expected] of cases) {
    const args = name === 'customer-linked' ? ['--changelog', 'fixtures/CHANGELOG.md'] : [];
    const cliResult = cli([`fixtures/${name}.json`, '--json', ...args]);
    assert.equal(cliResult.status, 0, cliResult.stderr);
    const expectedReport = JSON.parse(cliResult.stdout);
    const { scenario, ...actual } = await inline.analyze(await fixture(name), {
      ...opts, changelog: args.length ? await readFile(join(root, args[1]), 'utf8') : '',
    });
    assert.equal(actual.verdict, expected, name);
    assert.deepEqual(actual, expectedReport, name);
  }
});

test('timeline exporters paginate and normalize GitHub and GitLab artifacts', async t => {
  const directory = await temporary(t);
  const mock = `#!/usr/bin/env node
const { basename } = require('node:path');
const github = basename(process.argv[1]) === 'gh';
const url = new URL(process.argv[3], 'https://fixture.example.test');
const path = url.pathname;
const page = Number(url.searchParams.get('page'));
const t = '2026-10-05T09:00:00Z';
const next = '2026-10-05T10:00:00Z';
const actor = { id: 1 };
const reviewer = { id: 2 };
const result = github ? {
  '/repos/a/b/pulls': page === 1 ? Array(100).fill({ updated_at: '2020-01-01T00:00:00Z' }) : [{ number: 7, updated_at: t }],
  '/repos/a/b/pulls/7': { number: 7, created_at: t, additions: 12, deletions: 3, user: actor, body: 'Fixes #22' },
  '/repos/a/b/issues/7/timeline': [{ event: 'review_requested', actor, created_at: t }],
  '/repos/a/b/pulls/7/reviews': [{ state: 'APPROVED', user: reviewer, submitted_at: next }],
  '/repos/a/b/pulls/7/comments': [],
  '/repos/a/b/issues/22': { labels: [{ name: 'support' }] },
} : {
  '/projects/a%2Fb/merge_requests': [{ iid: 7, updated_at: t, created_at: t, author: actor, description: 'Closes #22' }],
  '/projects/a%2Fb/merge_requests/7/diffs': [{ diff: '@@ -1 +1,3 @@\\n-removed\\n+added\\n++++literal\\n+added' }],
  '/projects/a%2Fb/merge_requests/7/notes': [{ system: true, body: 'requested review from @reviewer', author: actor, created_at: t },
    { system: true, body: 'approved this merge request', author: reviewer, created_at: next }],
  '/projects/a%2Fb/merge_requests/7/resource_state_events': [],
  '/projects/a%2Fb/merge_requests/7/closes_issues': [{ iid: 22, labels: ['support'] }],
};
if (!(path in result) || process.argv[2] !== 'api') process.exit(3);
console.log(JSON.stringify(result[path]));
`;
  for (const name of ['gh', 'glab']) await writeFile(join(directory, name), mock, { mode: 0o755 });
  for (const source of ['github', 'gitlab']) {
    const run = spawnSync(join(root, 'scripts/export-timelines.sh'), [source, 'a/b', '2026-10-01'], {
      encoding: 'utf8', env: { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` },
    });
    assert.equal(run.status, 0, run.stderr);
    const [row] = JSON.parse(run.stdout);
    assert.equal(row?.number, 7);
    assert.deepEqual(row.events.map(event => event.type), ['review_requested', 'approved']);
    assert.equal(row.additions, source === 'github' ? 12 : 3);
    assert.match(row.author_hash, /^[a-f\d]{64}$/);
    assert.notEqual(row.events[1].actor_hash, row.author_hash);
    const report = await analyze([row], opts);
    assert.equal(report.customer.customer_linked_prs, 1);
    near(report.wait.observed_t1_median_hours, 1);
  }
});
