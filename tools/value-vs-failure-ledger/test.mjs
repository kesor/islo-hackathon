import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const value = 'Value Demand';
const failure = 'Failure Demand';
const inventory = 'Unlinked Inventory';

function run(...args) {
  return execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
}

function report(...args) {
  return JSON.parse(run(...args, '--json'));
}

function repository(t) {
  const path = mkdtempSync(join(tmpdir(), 'value-failure-ledger-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  function git(...args) {
    return gitAt('2026-11-01', ...args);
  }
  function gitAt(date, ...args) {
    return execFileSync('git', ['-C', path, ...args], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Sample author',
        GIT_AUTHOR_EMAIL: 'author@example.test',
        GIT_AUTHOR_DATE: `${date}T12:00:00Z`,
        GIT_COMMITTER_NAME: 'Sample committer',
        GIT_COMMITTER_EMAIL: 'committer@example.test',
        GIT_COMMITTER_DATE: `${date}T12:00:00Z`
      }
    }).trim();
  }
  function commit(date, subject, body) {
    const args = ['commit', '--allow-empty', '-m', subject];
    if (body) args.push('-m', body);
    gitAt(date, ...args);
    return git('rev-parse', 'HEAD');
  }
  function metadata(data) {
    const file = join(path, 'source-data.json');
    writeFileSync(file, JSON.stringify(data));
    return file;
  }
  git('init', '--initial-branch=main');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  return { path, git, gitAt, commit, metadata };
}

test('demo reports stable demand, throughput, expiry and spend totals', () => {
  const result = report('--demo');
  assert.deepEqual(result, report('--demo'));
  assert.equal(result.schemaVersion, 1);
  const [inflation, flow] = result.streams;
  assert.deepEqual(inflation.counts, { [value]: 4, [failure]: 3, [inventory]: 5 });
  assert.deepEqual(flow.counts, { [value]: 4, [failure]: 1, [inventory]: 1 });
  assert.equal(inflation.valueToFailureRatio, 4 / 3);
  assert.equal(flow.valueToFailureRatio, 4);
  assert.equal(inflation.releasedRequests, 1);
  assert.equal(flow.releasedRequests, 4);
  assert.equal(inflation.validatedOutcomes, 1);
  assert.equal(flow.validatedOutcomes, 3);
  assert.equal(inflation.monetaryThroughputUsd, 660);
  assert.equal(flow.monetaryThroughputUsd, 4160);
  assert.equal(inflation.costUsd.total, 565);
  assert.equal(flow.costUsd.total, 262);
  assert.deepEqual(inflation.expiredHypotheses.map(item => item.ref), ['weekly-insights']);
  assert.deepEqual(flow.expiredHypotheses, []);
  assert.equal(inflation.releases.find(release => release.name === 'v1.9').releasedRequests, 0);
  assert.equal(inflation.releases.find(release => release.name === null).releasedRequests, 0);
  assert.match(run('--demo'), /Value-to-Failure ratio 4.00:1/);
});

test('standalone dashboard embeds the current demo report', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const embedded = html.match(/<script type="application\/json" id="demo-report">([\s\S]*?)<\/script>/);
  assert.ok(embedded);
  assert.deepEqual(JSON.parse(embedded[1]), report('--demo'));
  assert.doesNotMatch(html, /<script[^>]+\bsrc=/i);
});

test('demo observes tag dates and treats the sunset deadline as inclusive', () => {
  const [beforeTag] = report('--demo', '--as-of', '2026-11-07').streams;
  assert.equal(beforeTag.releasedRequests, 0);
  assert.equal(beforeTag.releases[0].name, null);
  const [onDeadline] = report('--demo', '--as-of', '2026-11-21').streams;
  assert.equal(onDeadline.expiredHypotheses.length, 0);
  const [afterDeadline] = report('--demo', '--as-of', '2026-11-22').streams;
  assert.equal(afterDeadline.expiredHypotheses[0].ref, 'weekly-insights');
});

test('Git uses trunk landings, merge evidence, PR metadata and first release attribution', t => {
  const repo = repository(t);
  repo.git('remote', 'add', 'origin', 'git@github.com:example/payments.git');
  const root = repo.commit('2026-11-01', 'Initialize');
  repo.git('tag', 'v1.0', root);
  repo.git('checkout', '-b', 'export-work');
  const side = repo.commit('2026-11-02', 'Build exports', 'Closes: https://github.com/example/payments/issues/31');
  repo.git('checkout', 'main');
  repo.gitAt('2026-11-03', 'merge', '--no-ff', '-m', 'Merge pull request #70 from example/export-work', 'export-work');
  const merged = repo.git('rev-parse', 'HEAD');
  repo.gitAt('2026-11-05', 'tag', '-a', 'v1.1', '-m', 'Release exports', merged);
  repo.git('tag', 'internal/export-cut', merged);
  const duplicate = repo.commit('2026-11-06', 'Follow-up export shape (#70)', 'Refs: example/payments#31');
  repo.commit('2026-11-07', 'Repair duplicate banking records (#71)', 'Refs: #32');
  repo.commit('2026-11-08', 'fix: align a comment', 'Pull-Request: #72\nReview-Cost-USD: 0');
  repo.git('tag', 'v1.2');
  repo.git('checkout', '-b', 'experiment');
  repo.commit('2026-11-09', 'Work queued for a later merge', 'Customer-Request: CRM-99');
  const source = repo.metadata({
    issues: {
      '#31': { labels: ['customer-request'], body: 'Customer-Request: CRM-31' },
      '#32': { labels: [{ name: 'bug' }] }
    },
    pullRequests: {
      'https://github.com/example/payments/pull/70': {
        title: 'Release requested exports',
        body: [
          'CI-Cost-USD: 1.25', 'Review-Cost-USD: 12.50', 'AI-Cost-USD: 0.25',
          'Outcome-Ref: export-sale', 'Outcome-Status: validated', 'Sales-USD: 130.25', 'TVC-USD: 20.10'
        ].join('\n')
      }
    }
  });
  const opts = ['--git-repo', repo.path, '--ref', 'main', '--tag-pattern', 'v*', '--metadata', source];
  const [stream] = report(...opts, '--as-of', '2026-11-10').streams;
  assert.deepEqual(stream.counts, { [value]: 1, [failure]: 1, [inventory]: 2 });
  const entry = stream.entries.find(row => row.pr === '#70');
  assert.deepEqual(entry.commits, [merged, duplicate]);
  assert.ok(!stream.entries.some(row => row.id === side));
  assert.equal(entry.title, 'Release requested exports');
  assert.deepEqual(entry.issueRefs, ['#31']);
  assert.deepEqual(entry.customerRefs, ['CRM-31']);
  assert.equal(entry.release, 'v1.1');
  assert.equal(stream.releasedRequests, 1);
  assert.equal(stream.monetaryThroughputUsd, 110.15);
  assert.deepEqual(stream.costUsd, { ci: 1.25, review: 12.5, ai: 0.25, total: 14 });
  assert.deepEqual(stream.costCoverage, { ci: 1, review: 2, ai: 1, complete: 1 });
  assert.deepEqual(stream.entries.find(row => row.pr === '#72').issueRefs, []);
  assert.equal(stream.releases.find(row => row.name === 'v1.2').monetaryThroughputUsd, null);
  assert.doesNotMatch(JSON.stringify(stream), /Sample author|example\.test/);
  const [early] = report(...opts, '--as-of', '2026-11-04').streams;
  assert.equal(early.entries.at(-1).release, null);
  assert.equal(early.releasedRequests, 0);
  assert.equal(early.monetaryThroughputUsd, null);
});

test('GitLab references, mixed work, outcome updates, missing values and zero are distinct', t => {
  const repo = repository(t);
  repo.git('remote', 'add', 'origin', 'https://gitlab.com/group/subgroup/app.git');
  repo.commit('2026-11-01', 'Restore report delivery (!21)', [
    'Closes: https://gitlab.com/group/subgroup/app/-/issues/31?view=ticket',
    'Regression-Of: v1.0', 'Customer-Request: CRM-31'
  ].join('\n'));
  repo.commit('2026-11-02', 'Release customer alert (!22)', [
    'Issue: #32', 'Hypothesis: alert-usage', 'Hypothesis-Deadline: 2026-11-03',
    'Outcome-Ref: alert-sale', 'Outcome-Status: pending'
  ].join('\n'));
  repo.commit('2026-11-03', 'Release the read-only account plan (!23)', [
    'Customer-Request: CRM-33', 'Outcome-Ref: read-only-plan', 'Outcome-Status: validated', 'Sales-USD: 90',
    'Review-Cost-USD: 0', 'CI-Cost-USD: unknown'
  ].join('\n'));
  repo.git('tag', 'v2.0');
  repo.commit('2026-11-08', 'Record newer alert evidence', [
    'Hypothesis: alert-usage', 'Hypothesis-Status: validated',
    'Outcome-Ref: alert-sale', 'Outcome-Status: validated', 'Sales-USD: 0', 'TVC-USD: 0'
  ].join('\n'));
  const source = repo.metadata({
    issues: {
      'https://gitlab.com/group/subgroup/app/-/issues/32': { labels: ['customer-request'], observedAt: '2026-11-01' }
    },
    pullRequests: {
      'https://gitlab.com/group/subgroup/app/-/merge_requests/22': { title: 'Release customer alert from GitLab' }
    }
  });
  const opts = ['--git-repo', repo.path, '--metadata', source];
  const [early] = report(...opts, '--as-of', '2026-11-05').streams;
  assert.deepEqual(early.counts, { [value]: 2, [failure]: 1, [inventory]: 0 });
  assert.deepEqual(early.entries[0].issueRefs, ['#31']);
  assert.equal(early.entries[0].failureReasons[0], 'Regression link');
  assert.equal(early.entries[1].pr, '!22');
  assert.equal(early.entries[1].title, 'Release customer alert from GitLab');
  assert.equal(early.expiredHypotheses[0].ref, 'alert-usage');
  assert.equal(early.validatedOutcomes, 1);
  assert.equal(early.monetaryThroughputUsd, null);
  assert.equal(early.costUsd.total, 0);
  assert.equal(early.costUsd.ci, null);
  const [later] = report(...opts, '--as-of', '2026-11-09').streams;
  assert.equal(later.expiredHypotheses.length, 0);
  assert.equal(later.validatedOutcomes, 2);
  assert.equal(later.measuredOutcomes, 1);
  assert.equal(later.monetaryThroughputUsd, 0);
  assert.equal(later.releases[0].validatedOutcomes, 2);
  assert.equal(later.releasedRequests, 2);
});

test('git reports with no matching release or archived issue evidence retain unknowns', t => {
  const repo = repository(t);
  repo.commit('2026-11-02', 'Build a report (#98)', 'Closes: #99');
  repo.git('tag', 'v1');
  const source = repo.metadata({
    issues: {
      '#99': { labels: ['customer-request'], observedAt: '2026-11-07' }
    }
  });
  const opts = ['--git-repo', repo.path, '--metadata', source, '--tag-pattern', 'production/*'];
  const [early] = report(...opts, '--as-of', '2026-11-03').streams;
  assert.deepEqual(early.counts, { [value]: 0, [failure]: 0, [inventory]: 1 });
  assert.equal(early.valueToFailureRatio, null);
  assert.equal(early.costUsd.total, null);
  const [late] = report(...opts, '--as-of', '2026-11-08').streams;
  assert.equal(late.counts[value], 1);
  assert.equal(late.releasedRequests, 0);
  assert.equal(late.entries[0].release, null);
});

test('help and option errors give actionable CLI output', () => {
  const help = run('--help');
  for (const flag of ['--demo', '--json', '--git-repo', '--metadata']) assert.ok(help.includes(flag));
  for (const [args, message] of [
    [['--git-repo'], /Missing value/],
    [['--demo', '--git-repo', '.'], /Choose --demo or --git-repo/],
    [['--demo', '--as-of', '2026-02-30'], /Invalid --as-of date/],
    [['--demo', '--wat'], /Unknown option/]
  ]) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, message);
  }
});
