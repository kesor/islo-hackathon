import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineSignals, inspectFile, analyze } from './cli.mjs';
const dir = dirname(fileURLToPath(import.meta.url));
const cli = join(dir, 'cli.mjs');
function fixture(fn) {
  const repo = mkdtempSync(join(tmpdir(), 'sentinel-test-'));
  try { execFileSync('bash', [join(dir, 'fixtures/make-fixture-repo.sh'), repo]); return fn(repo); }
  finally { rmSync(repo, { recursive:true, force:true }); }
}
function run(...args) { return spawnSync(process.execPath, [cli, ...args], { encoding:'utf8' }); }
test('line signals identify markers and suppressions, excluding unrelated and negated examples', () => {
  for (const [line, file, expected] of [
    ['test.skip("x", fn)', 'test/a.js', ['skip-marker']],
    ['describe.todo("later")', 'spec/x.js', ['skip-marker']],
    ['@unittest.skip("reason")', 'tests/x.py', ['skip-marker']],
    ['// test.skip("example")', 'tests/a.js', []],
    ['test.skip("x", fn)', 'src/a.js', []],
    ['test("x", fn)', 'tests/a.js', []],
    ['// eslint-disable-next-line no-alert', 'src/a.js', ['suppression']],
    ['value = x  # noqa', 'src/a.py', ['suppression']],
    ['// no eslint-disable needed', 'src/a.js', []],
    ['// eslint-enable no-alert', 'src/a.js', []],
    ['assert(value)', 'tests/a.js', []],
  ]) assert.deepEqual(lineSignals(line, file), expected, line);
});
test('threshold direction, assertion drops and test deletion', () => {
  const check = patch => inspectFile('checks.config.json', 'M', patch);
  assert.deepEqual(check('-"minCoverage": 80\n+"minCoverage": 60'), ['threshold-loosened']);
  assert.deepEqual(check('-"maxFailures": 2\n+"maxFailures": 5'), ['threshold-loosened']);
  assert.deepEqual(check('-"minCoverage": 60\n+"minCoverage": 80'), []);
  assert.deepEqual(check('-"maxFailures": 5\n+"maxFailures": 2'), []);
  assert.deepEqual(check('-"maxFailures": 5\n+"maxFailures": 5'), []);
  assert.deepEqual(inspectFile('tests/a.test.js', 'M', '-expect(a).toBe(1)\n+expect(a).toBe(2)'), []);
  assert.deepEqual(inspectFile('tests/a.test.js', 'D', '-expect(a).toBe(1)'), ['assertion-drop','file-delete']);
});
test('fixture classifies changes, green CI and later revert', () => fixture(repo => {
  const report = analyze(repo, readFileSync(join(repo, 'ci.ndjson'), 'utf8'), null);
  assert.deepEqual(report.counts, {check_weakened:3,mixed:0,production_fix:1,turning:4,unclassified:0});
  assert.deepEqual(report.merges, {green_washed:3,green_washed_with_followup:1,total:4,value:1});
  assert.equal(report.realized_value_rate, 0.25);
  assert.equal(report.turning[0].class, 'production_fix');
  assert.ok(report.turning[1].signals.includes('skip-marker'));
  assert.ok(report.turning[2].signals.includes('threshold-loosened'));
  assert.ok(report.turning[3].signals.includes('file-delete'));
  const noCI = analyze(repo, null, null);
  assert.equal(noCI.ci_assessed, false); assert.equal(noCI.merges.green_washed, null); assert.equal(noCI.realized_value_rate, null);
  const partial = analyze(repo, '', null); assert.equal(partial.realized_value_rate, null);
  const keys = obj => obj && typeof obj === 'object' ? Object.keys(obj).flatMap(k => [k,...keys(obj[k])]) : [];
  assert.ok(keys(report).every(k => !/author|person/i.test(k)));
  const a = run('--repo', repo, '--ci', join(repo,'ci.ndjson')); const b = run('--repo', repo, '--ci', join(repo,'ci.ndjson'));
  assert.equal(a.status, 0, a.stderr); assert.equal(a.stdout, b.stdout);
  assert.equal(JSON.parse(run('--repo',repo,'--since','2026-01-04').stdout).counts.turning, 2);
}));
test('production change plus suppression is mixed and fix follow-up is excluded from value', () => fixture(repo => {
  writeFileSync(join(repo,'src/app.js'), '// eslint-disable-next-line no-console\nexport const value = 3;\n');
  execFileSync('git',['-C',repo,'add','src/app.js']);
  execFileSync('git',['-C',repo,'commit','-qm','Update app (#5)'], { env:{...process.env,GIT_AUTHOR_DATE:'2026-01-07T00:00:00Z',GIT_COMMITTER_DATE:'2026-01-07T00:00:00Z'} });
  const sha = execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const ci = readFileSync(join(repo,'ci.ndjson'),'utf8') + JSON.stringify({sha,status:'success'})+'\n';
  writeFileSync(join(repo,'src/app.js'), 'export const value = 4;\n');
  execFileSync('git',['-C',repo,'add','src/app.js']);
  execFileSync('git',['-C',repo,'commit','-qm','Fix app regression'], { env:{...process.env,GIT_AUTHOR_DATE:'2026-01-08T00:00:00Z',GIT_COMMITTER_DATE:'2026-01-08T00:00:00Z'} });
  const report = analyze(repo, ci, null); assert.equal(report.turning.at(-1).class, 'mixed');
  assert.equal(report.merges.green_washed_with_followup, 2);
  assert.equal(report.merges.value, 0); // The follow-up also touches the first PR’s production file.
}));
test('empty and invalid repositories and invalid arguments have contract exit codes', () => {
  const repo = mkdtempSync(join(tmpdir(),'sentinel-empty-'));
  try { assert.equal(run('--repo',repo).status,3); execFileSync('git',['-C',repo,'init','-q']);
    const result = run('--repo',repo); assert.equal(result.status,0); assert.equal(JSON.parse(result.stdout).counts.turning,0);
    assert.equal(run('--repo',repo,'--window-days','0').status,2);
    assert.equal(run('--repo',repo,'--since','2026-02-31').status,2);
  } finally { rmSync(repo,{recursive:true,force:true}); }
});
test('self-contained HTML and demo interface', () => {
  const result = run('--demo','--format','html'); assert.equal(result.status,0,result.stderr);
  assert.doesNotMatch(result.stdout, /https?:\/\/|<script\s+src/i);
  assert.match(result.stdout,/REPORT_DATA \*\/ \{/); assert.match(result.stdout,/Open report JSON/);
  assert.equal(run('--demo','--json').status,0); assert.equal(run('--help').status,0);
});
