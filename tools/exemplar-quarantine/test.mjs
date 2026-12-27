/* Exemplar Quarantine Radar — test suite (node --test, zero dependencies).
 *
 * Covers the fixture golden contract (T01), guard detection and gamed guards (T02/T03),
 * the exception decay clock (T04), masking (T05), teaching thresholds (T06), the
 * compounding rate from `git log -p` (T07/T08), the copy gate (T09/T10), the CRT overlay
 * sidecar (T11/T12), emit-check artifacts (T13), determinism (T14), measurement neutrality
 * and privacy (T15), CLI usage errors (T16) and the self-contained UI (T17).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import * as core from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, 'cli.mjs');
const FIX = path.join(HERE, 'fixtures');
const SAMPLE_REPO = path.join(FIX, 'sample-repo');
const HISTORY = path.join(FIX, 'sample-history.patch');
const DIFF_COPY = path.join(FIX, 'sample-diff-copy.patch');
const DIFF_CLEAN = path.join(FIX, 'sample-diff-clean.patch');
const DIFF_WARN = path.join(FIX, 'sample-diff-warn.patch');
const DIAGRAM = path.join(FIX, 'sample-diagram.json');
const DIAGRAM_MISSING = path.join(FIX, 'sample-diagram-missing-e11.json');
const RULES = path.join(FIX, 'exemplar-rules.json');
const NOW = '2026-01-15T00:00:00Z';

function runCli(args) {
  const res = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
  return { code: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function cliJson(args, expectedCode = 0) {
  const res = runCli(args);
  assert.equal(res.code, expectedCode, `exit code for ${args.join(' ')} (stderr: ${res.stderr})`);
  return JSON.parse(res.stdout);
}

async function withTemp(fn) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'xq-test-'));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function writeTree(root, files) {
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, content);
  }
}

function walkValues(value, visit, keyPath = '') {
  if (Array.isArray(value)) {
    value.forEach((v, i) => walkValues(v, visit, `${keyPath}[${i}]`));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      visit('key', k, `${keyPath}.${k}`);
      walkValues(v, visit, `${keyPath}.${k}`);
    }
  } else if (typeof value === 'string') {
    visit('string', value, keyPath);
  }
}

function patternById(doc, id) {
  const found = doc.patterns.find((p) => p.id === id);
  assert.ok(found, `pattern ${id} must exist`);
  return found;
}

/* ───────────────────────── T01 · census golden contract ───────────────────────── */

test('T01 census matches the golden fixture contract (13 instances · 4 teaching · 1 expired)', () => {
  const doc = cliJson(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']);

  assert.equal(doc.schema, 'xq.census.v1');
  assert.equal(doc.evaluated_on, '2026-01-15');
  assert.equal(doc.totals.files_scanned, 9);
  assert.equal(doc.totals.instances, 13);
  assert.equal(doc.totals.exceptions, 1);
  assert.equal(doc.totals.expired_exceptions, 1);
  assert.equal(doc.totals.teaching_patterns, 4);
  assert.equal(doc.totals.unguarded_files, 6);

  // deterministic order: instances desc, then id asc
  assert.deepEqual(
    doc.patterns.map((p) => p.id),
    ['loose-any', 'sleep-synchronization', 'suppression-directive', 'swallowed-error', 'unowned-todo'],
  );
  assert.deepEqual(
    doc.patterns.map((p) => p.instances),
    [3, 3, 3, 2, 2],
  );
  assert.deepEqual(
    doc.patterns.map((p) => p.files),
    [3, 3, 3, 2, 2],
  );
  assert.deepEqual(
    doc.patterns.map((p) => p.teaching),
    [true, true, true, false, true],
  );
  assert.deepEqual(doc.teaching_ids, ['loose-any', 'sleep-synchronization', 'suppression-directive', 'unowned-todo']);

  const sleep = patternById(doc, 'sleep-synchronization');
  assert.equal(sleep.exceptions, 1);
  assert.equal(sleep.expired_exceptions, 1);
  assert.equal(sleep.guarded, false);

  // instance line numbers come from the real corpus files, not from a re-serialisation
  const locations = doc.instances.map((i) => `${i.path}:${i.line}:${i.pattern}`);
  for (const expected of [
    'src/legacy/retry.js:1:suppression-directive',
    'src/legacy/retry.js:12:sleep-synchronization',
    'src/legacy/sync.js:3:unowned-todo',
    'src/legacy/sync.js:7:swallowed-error',
    'src/api/client.ts:2:suppression-directive',
    'src/api/client.ts:8:loose-any',
    'src/payments/refund.ts:11:loose-any',
    'src/agents/loop.ts:1:suppression-directive',
    'src/agents/loop.ts:6:loose-any',
    'src/agents/loop.ts:9:unowned-todo',
    'src/agents/loop.ts:14:swallowed-error',
    'src/agents/loop.ts:20:sleep-synchronization',
    'src/util/backoff.mjs:7:sleep-synchronization',
  ]) {
    assert.ok(locations.includes(expected), `missing instance ${expected}`);
  }
  assert.equal(locations.length, 13);

  // directories sum to the totals and carry no people
  const dirSum = doc.directories.reduce((n, d) => n + d.instances, 0);
  assert.equal(dirSum, doc.totals.instances);
  assert.deepEqual(
    doc.directories.map((d) => [d.path, d.instances]),
    [
      ['src/agents', 5],
      ['src/legacy', 4],
      ['src/api', 2],
      ['src/payments', 1],
      ['src/util', 1],
    ],
  );
  const util = doc.directories.find((d) => d.path === 'src/util');
  assert.equal(util.expired_exceptions, 1);
});

/* ─────────────────── T02 / T03 · guards and gamed guards ─────────────────── */

test('T02 guard detection: eslint config rule plus a real guard test', () => {
  const doc = cliJson(['census', '--repo', SAMPLE_REPO, '--now', NOW, '--json']);
  const swallowed = patternById(doc, 'swallowed-error');
  assert.equal(swallowed.guarded, true);
  assert.equal(swallowed.teaching, false);
  assert.ok(swallowed.guard_refs.includes('package.json'));
  assert.ok(swallowed.guard_refs.includes('tests/guards/no-empty-catch.test.mjs'));
  const kinds = swallowed.guard_ref_details.map((d) => d.kind).sort();
  assert.deepEqual(kinds, ['config', 'guard-test']);
  assert.equal(swallowed.guard_ref_details.find((d) => d.kind === 'config').rule, 'no-empty');
});

test('T03 a mention without an assertion is not a guard (gamed-guard hygiene)', () => {
  const doc = cliJson(['census', '--repo', SAMPLE_REPO, '--now', NOW, '--json']);
  const todo = patternById(doc, 'unowned-todo');
  assert.equal(todo.guarded, false);
  assert.equal(todo.teaching, true);
  assert.ok(!todo.guard_refs.includes('tests/guards/todo-note.test.mjs'));
  const rejected = todo.rejected_guards.find((r) => r.path === 'tests/guards/todo-note.test.mjs');
  assert.ok(rejected, 'the bare mention must be reported as a rejected guard candidate');
  assert.equal(rejected.reason, 'no assertion token');
});

test('T02b guards can also come from eslint.config.* and a CI grep step', async () => {
  await withTemp(async (dir) => {
    await writeTree(dir, {
      'src/app.ts': '// @ts-ignore\nexport const x: any = 1;\n',
      'eslint.config.mjs': "export default [{ rules: { 'no-inline-config': 'error', '@typescript-eslint/no-explicit-any': 2 } }];\n",
      '.github/workflows/ci.yml': [
        'name: ci',
        'jobs:',
        '  guard:',
        '    steps:',
        '      - run: grep -rn "TODO" src/ && exit 1',
        '',
      ].join('\n'),
    });
    const doc = cliJson(['census', '--repo', dir, '--now', NOW, '--json']);
    const suppression = patternById(doc, 'suppression-directive');
    assert.equal(suppression.guarded, true);
    assert.deepEqual(suppression.guard_refs, ['eslint.config.mjs']);
    const any = patternById(doc, 'loose-any');
    assert.equal(any.guarded, true);
    assert.deepEqual(any.guard_refs, ['eslint.config.mjs']);
  });
});

/* ─────────────────────── T04 · inline exception decay clock ─────────────────────── */

test('T04 xq-allow exceptions are counted separately and expire against --now', () => {
  const expired = cliJson(['census', '--repo', SAMPLE_REPO, '--now', NOW, '--json']);
  const sleepNow = patternById(expired, 'sleep-synchronization');
  assert.equal(sleepNow.instances, 3, 'the annotated line is not an instance');
  assert.equal(sleepNow.exceptions, 1);
  assert.equal(sleepNow.expired_exceptions, 1);
  assert.ok(!expired.instances.some((i) => i.path === 'src/util/sleep.mjs'), 'the exception line is not an instance');
  assert.equal(expired.exceptions.length, 1);
  assert.equal(expired.exceptions[0].until, '2025-06-30');
  assert.equal(expired.exceptions[0].expired, true);
  assert.equal(expired.exceptions[0].path, 'src/util/sleep.mjs');
  assert.equal(expired.exceptions[0].line, 5);

  const fresh = cliJson(['census', '--repo', SAMPLE_REPO, '--now', '2025-01-01T00:00:00Z', '--json']);
  const sleepFresh = patternById(fresh, 'sleep-synchronization');
  assert.equal(sleepFresh.instances, 3);
  assert.equal(sleepFresh.exceptions, 1);
  assert.equal(sleepFresh.expired_exceptions, 0);
  assert.equal(fresh.exceptions[0].expired, false);
  assert.equal(fresh.totals.expired_exceptions, 0);
});

test('T04b exception annotation on the line directly above also applies', () => {
  const scanned = core.scanFile(
    'src/a.mjs',
    ['// xq-allow: sleep-synchronization until=2030-01-01 reason="clock injected"', 'await sleep(50);', 'await sleep(60);'].join('\n'),
    core.compilePatterns(core.BUILTIN_PATTERNS),
  );
  assert.equal(scanned.exceptions.length, 1);
  assert.equal(scanned.instances.length, 1);
  assert.equal(scanned.instances[0].line, 3);
});

/* ────────────────────── T05 · masking and include globs ────────────────────── */

test('T05 string literals are masked and markdown is not scanned', async () => {
  await withTemp(async (dir) => {
    await writeTree(dir, {
      'src/prose.js': "export const note = 'never write eslint-disable or TODO in a string';\nexport const t = \"catch (e) {}\";\n",
      'src/real.js': '// eslint-disable-next-line no-console\nexport function log() {}\n',
      'docs/notes.md': 'TODO: this markdown file must not contribute an instance\n',
      'README.md': 'eslint-disable and @ts-ignore appear here as prose\n',
      'node_modules/pkg/index.js': '// @ts-ignore\n',
      'dist/bundle.js': '// @ts-ignore\n',
    });
    const doc = cliJson(['census', '--repo', dir, '--now', NOW, '--json']);
    assert.equal(doc.totals.instances, 1, 'only the real comment directive is an instance');
    assert.equal(doc.instances[0].path, 'src/real.js');
    assert.equal(doc.instances[0].pattern, 'suppression-directive');
    assert.equal(patternById(doc, 'unowned-todo').instances, 0);
    assert.equal(patternById(doc, 'swallowed-error').instances, 0);
    assert.ok(!doc.instances.some((i) => i.path.startsWith('docs/') || i.path.startsWith('node_modules/') || i.path.startsWith('dist/')));
    assert.equal(doc.totals.files_scanned, 2, 'only src/prose.js and src/real.js are scanned');
  });
});

test('T05b mask helpers keep offsets, and --include can widen the corpus', async () => {
  assert.equal(core.maskLiterals("const a = 'eslint-disable';").length, "const a = 'eslint-disable';".length);
  assert.ok(!core.maskLiterals("const a = 'eslint-disable';").includes('eslint-disable'));
  assert.ok(core.maskCode('// TODO: x').trim() === '');
  assert.ok(core.maskCode('const x = 1; // catch (e) {}').includes('const x = 1;'));
  assert.ok(!core.maskCode('const x = 1; // catch (e) {}').includes('catch'));

  await withTemp(async (dir) => {
    await writeTree(dir, {
      'src/app.rs': '// TODO: port the retry helper\nfn main() {}\n',
      'src/app.ts': '// TODO: port the retry helper\nexport const x = 1;\n',
    });
    // default include globs: js,mjs,cjs,jsx,ts,tsx,py — no rust, so neither file is read
    const byDefault = cliJson(['census', '--repo', dir, '--now', NOW, '--json']);
    assert.equal(byDefault.totals.files_scanned, 1);
    assert.equal(byDefault.totals.instances, 1);
    // widening with a glob reads the rust file too, but a js/ts/py pattern stays scoped
    const widened = cliJson(['census', '--repo', dir, '--include', '**/*.rs', '--now', NOW, '--json']);
    assert.equal(widened.totals.files_scanned, 1);
    assert.equal(widened.totals.instances, 0, 'unowned-todo only applies to js/ts/py globs');
    // narrowing to ts keeps only the typed file
    const narrowed = cliJson(['census', '--repo', dir, '--include', 'ts', '--now', NOW, '--json']);
    assert.equal(narrowed.totals.files_scanned, 1);
    assert.equal(narrowed.instances[0].path, 'src/app.ts');
  });
});

/* ────────────────────── T06 · teaching thresholds are configurable ────────────────────── */

test('T06 raising the teaching thresholds turns quarantine into advisory', () => {
  const doc = cliJson([
    'census', '--repo', SAMPLE_REPO, '--teach-instances', '5', '--teach-files', '3', '--now', NOW, '--json',
  ]);
  assert.equal(doc.totals.teaching_patterns, 0);
  assert.ok(doc.patterns.every((p) => p.teaching === false));

  const gate = cliJson([
    'gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY,
    '--teach-instances', '5', '--teach-files', '3', '--now', NOW, '--json',
  ]);
  assert.equal(gate.verdict, 'warn');
  assert.equal(gate.counts.quarantine, 0);
  assert.equal(gate.exit_code, 0);
  assert.ok(gate.new_instances.every((f) => f.severity !== 'quarantine'));
});

/* ────────────────────── T07 / T08 · history compounding ────────────────────── */

test('T07 git log -p history: 9 added, 3 removed, +6 net, +0.5/week, compounding', () => {
  const doc = cliJson(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--window-weeks', '12', '--now', NOW, '--json']);
  assert.equal(doc.compounding.window_weeks, 12);
  assert.equal(doc.compounding.commits_recent, 4);
  assert.equal(doc.compounding.introduced, 9);
  assert.equal(doc.compounding.removed, 3);
  assert.equal(doc.compounding.net, 6);
  assert.equal(doc.compounding.net_per_week, 0.5);
  assert.equal(doc.compounding.trend, 'compounding');
  assert.equal(doc.compounding.weekly.length, 12);
  assert.equal(doc.compounding.weekly.reduce((n, w) => n + w.introduced, 0), 9);
  assert.equal(doc.compounding.weekly.reduce((n, w) => n + w.removed, 0), 3);
  assert.deepEqual(
    doc.compounding.weekly.filter((w) => w.introduced || w.removed).map((w) => [w.week_start, w.introduced, w.removed]),
    [
      ['2025-10-30', 2, 0],
      ['2025-11-20', 2, 0],
      ['2025-12-11', 2, 3],
      ['2026-01-01', 3, 0],
    ],
  );
  // per-pattern net compounding is attributed to the right pattern ids
  assert.equal(patternById(doc, 'loose-any').net_new_per_week, 0.167);
  assert.equal(patternById(doc, 'suppression-directive').net_new_per_week, 0.083);
  assert.equal(patternById(doc, 'loose-any').introduced_recent, 2);
  assert.equal(patternById(doc, 'suppression-directive').removed_recent, 1);
});

test('T07b identity lines from git log -p never enter any output', () => {
  const res = runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']);
  assert.equal(res.code, 0);
  const doc = JSON.parse(res.stdout);
  const raw = res.stdout + runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW]).stdout;
  assert.ok(!/legacy\.account/i.test(raw), 'the Author line value must never be echoed');
  assert.ok(!/Author:/i.test(raw));
  assert.ok(!res.stdout.includes('example.invalid'));
  walkValues(doc, (kind, value) => {
    if (kind === 'key') assert.ok(!/author|committer|email|login|username/i.test(value), `identity key leaked: ${value}`);
    if (kind === 'string') assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(value), `email-like value leaked: ${value}`);
  });
});

test('T08 empty and malformed history degrade to zeros with trend=flat', async () => {
  await withTemp(async (dir) => {
    const empty = path.join(dir, 'empty.patch');
    await writeFile(empty, '');
    const docEmpty = cliJson(['census', '--repo', SAMPLE_REPO, '--history', empty, '--now', NOW, '--json']);
    assert.equal(docEmpty.compounding.introduced, 0);
    assert.equal(docEmpty.compounding.removed, 0);
    assert.equal(docEmpty.compounding.net, 0);
    assert.equal(docEmpty.compounding.net_per_week, 0);
    assert.equal(docEmpty.compounding.trend, 'flat');
    assert.equal(docEmpty.totals.instances, 13, 'census still works without history');

    const garbage = path.join(dir, 'garbage.patch');
    await writeFile(garbage, 'this is not a patch\nno hunks here\njust noise\n');
    const docGarbage = cliJson(['census', '--repo', SAMPLE_REPO, '--history', garbage, '--now', NOW, '--json']);
    assert.equal(docGarbage.compounding.net, 0);
    assert.equal(docGarbage.compounding.trend, 'flat');
  });
});

/* ───────────────────────────── T09 · the copy gate ───────────────────────────── */

test('T09 gate quarantines copied exemplars in added lines', () => {
  const res = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json']);
  assert.equal(res.code, 1, 'quarantine verdict exits 1');
  const doc = JSON.parse(res.stdout);
  assert.equal(doc.schema, 'xq.gate.v1');
  assert.equal(doc.verdict, 'quarantine');
  assert.equal(doc.exit_code, 1);
  assert.deepEqual(doc.counts, { quarantine: 2, warn: 0, info: 1, total: 3 });

  const suppression = doc.new_instances.find((f) => f.pattern === 'suppression-directive');
  assert.equal(suppression.path, 'src/agents/newFlow.ts');
  assert.equal(suppression.line, 1);
  assert.equal(suppression.severity, 'quarantine');

  const any = doc.new_instances.find((f) => f.pattern === 'loose-any');
  assert.equal(any.path, 'src/agents/newFlow.ts');
  assert.equal(any.line, 2);
  assert.equal(any.severity, 'quarantine');

  const swallowed = doc.new_instances.find((f) => f.pattern === 'swallowed-error');
  assert.equal(swallowed.line, 6);
  assert.equal(swallowed.severity, 'info', 'a guarded pattern is informational, the existing check enforces it');
  assert.ok(swallowed.guard_refs.includes('package.json'));

  const copiedSuppression = doc.copied_from.find((c) => c.pattern === 'suppression-directive');
  assert.equal(copiedSuppression.count, 3);
  assert.deepEqual(copiedSuppression.files, ['src/agents/loop.ts', 'src/api/client.ts', 'src/legacy/retry.js']);
  assert.equal(copiedSuppression.sample_path, 'src/agents/loop.ts');

  const kinds = doc.remedies.filter((r) => r.pattern === 'loose-any').map((r) => r.kind);
  assert.deepEqual(kinds, ['codify-check', 'use-alternative', 'scoped-exception']);
  const codify = doc.remedies.find((r) => r.pattern === 'loose-any' && r.kind === 'codify-check');
  const record = JSON.parse(codify.snippet);
  assert.equal(record.schema, 'xq.codify-check.v1');
  assert.equal(record.handoff_to, '#12 correction-to-check');
  assert.equal(record.pattern, 'loose-any');
  assert.equal(record.sample.path, 'src/agents/newFlow.ts');
  assert.equal(record.sample.line, 2);
  const exception = doc.remedies.find((r) => r.pattern === 'loose-any' && r.kind === 'scoped-exception');
  assert.match(exception.snippet, /^xq-allow: loose-any until=\d{4}-\d{2}-\d{2} reason=".+"/);
  assert.ok(!doc.remedies.some((r) => r.pattern === 'swallowed-error' && r.kind === 'codify-check'),
    'a guarded pattern already has a check — no codify handoff needed');
});

/* ───────────── T10 · clean diff, fail-on levels, ignored lines ───────────── */

test('T10 clean diff passes; --fail-on levels; removed and context lines are ignored', async () => {
  const clean = cliJson(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_CLEAN, '--now', NOW, '--json']);
  assert.equal(clean.verdict, 'pass');
  assert.equal(clean.exit_code, 0);
  assert.equal(clean.counts.total, 0);
  assert.equal(clean.new_instances.length, 0);
  assert.equal(clean.remedies.length, 0);
  assert.equal(runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_CLEAN, '--now', NOW]).code, 0);

  const warnDefault = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_WARN, '--now', NOW, '--json']);
  assert.equal(warnDefault.code, 0, 'advisory-only diff passes at --fail-on quarantine');
  const warnDoc = JSON.parse(warnDefault.stdout);
  assert.equal(warnDoc.verdict, 'warn');
  assert.deepEqual(warnDoc.counts, { quarantine: 0, warn: 0, info: 1, total: 1 });
  assert.equal(warnDoc.new_instances[0].pattern, 'swallowed-error');
  assert.equal(warnDoc.new_instances[0].line, 9);
  assert.ok(!warnDoc.new_instances.some((f) => f.pattern === 'unowned-todo'), 'an owned TODO(#77) is not an exemplar');

  const warnStrict = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_WARN, '--fail-on', 'warn', '--now', NOW, '--json']);
  assert.equal(warnStrict.code, 1, '--fail-on warn fails on any finding');
  assert.equal(JSON.parse(warnStrict.stdout).exit_code, 1);

  const never = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--fail-on', 'never', '--now', NOW, '--json']);
  assert.equal(never.code, 0);
  assert.equal(JSON.parse(never.stdout).verdict, 'quarantine', 'the verdict is still reported');
  assert.equal(JSON.parse(never.stdout).exit_code, 0);

  // removed lines and context lines never produce findings
  await withTemp(async (dir) => {
    const diff = path.join(dir, 'mixed.patch');
    await writeFile(
      diff,
      [
        'diff --git a/src/legacy/old.js b/src/legacy/old.js',
        'index 1111111..2222222 100644',
        '--- a/src/legacy/old.js',
        '+++ b/src/legacy/old.js',
        '@@ -1,4 +1,4 @@',
        ' // @ts-ignore',
        '-// eslint-disable-next-line no-console',
        '-const legacy: any = 1;',
        '+export const clean = 1;',
        ' }',
        '',
      ].join('\n'),
    );
    const doc = cliJson(['gate', '--repo', SAMPLE_REPO, '--diff', diff, '--now', NOW, '--json']);
    assert.equal(doc.verdict, 'pass');
    assert.equal(doc.counts.total, 0, 'only + lines inside hunks are evaluated');
  });
});

/* ────────────────────── T11 / T12 · CRT overlay sidecar ────────────────────── */

test('T11 overlay emits xq.overlay.v1 for C20/C21/E10/E11 and never mutates the diagram', async () => {
  await withTemp(async (dir) => {
    const censusPath = path.join(dir, 'census.json');
    const gatePath = path.join(dir, 'gate.json');
    const overlayPath = path.join(dir, 'overlay.json');
    const before = createHash('sha256').update(await readFile(DIAGRAM)).digest('hex');

    assert.equal(runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json', '--out', censusPath]).code, 0);
    assert.equal(runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json', '--out', gatePath]).code, 1);
    assert.equal(runCli(['overlay', '--census', censusPath, '--gate', gatePath, '--diagram', DIAGRAM, '--now', NOW, '--json', '--out', overlayPath]).code, 0);

    const doc = JSON.parse(await readFile(overlayPath, 'utf8'));
    assert.equal(doc.schema, 'xq.overlay.v1');
    const targets = doc.overlays.map((o) => o.target);
    for (const t of ['C20', 'C21', 'E10', 'E11']) assert.ok(targets.includes(t), `target ${t} missing`);

    const c20 = doc.overlays.find((o) => o.target === 'C20');
    assert.equal(c20.value, 4);
    assert.equal(c20.badge, 'alert');
    const c21 = doc.overlays.find((o) => o.target === 'C21');
    assert.equal(c21.value, 6);
    const e10 = doc.overlays.find((o) => o.target === 'E10');
    assert.equal(e10.value, 0.5);
    assert.equal(e10.unit, 'net exemplars/week');
    const e11 = doc.overlays.find((o) => o.target === 'E11');
    assert.equal(e11.value, 2);
    assert.equal(e11.badge, 'alert');
    assert.match(e11.detail, /2 quarantined copies/);
    for (const o of doc.overlays) {
      assert.ok(o.label && o.source && o.captured_at, 'every overlay carries label, source and captured_at');
      assert.ok(['alert', 'watch', 'clear'].includes(o.badge));
    }
    assert.deepEqual(doc.crt_nodes_found, ['C20', 'C21', 'E10', 'E11']);
    assert.deepEqual(doc.crt_nodes_missing, []);
    assert.equal(doc.diagram_validated, true);

    const after = createHash('sha256').update(await readFile(DIAGRAM)).digest('hex');
    assert.equal(before, after, 'the diagram file must be byte-identical after the overlay run');
  });
});

test('T11b overlay without --gate drops E11; without --diagram it skips validation', async () => {
  await withTemp(async (dir) => {
    const censusPath = path.join(dir, 'census.json');
    await writeFile(censusPath, JSON.stringify(cliJson(['census', '--repo', SAMPLE_REPO, '--now', NOW, '--json'])));
    const res = runCli(['overlay', '--census', censusPath, '--now', NOW, '--json']);
    assert.equal(res.code, 0);
    const doc = JSON.parse(res.stdout);
    assert.deepEqual(doc.overlays.map((o) => o.target), ['C20', 'C21', 'E10']);
    assert.equal(doc.diagram_validated, false);
    assert.deepEqual(doc.crt_nodes_missing, []);
    assert.match(res.stderr, /no --diagram/);
  });
});

test('T12 overlay tolerates a diagram missing a CRT node', async () => {
  await withTemp(async (dir) => {
    const censusPath = path.join(dir, 'census.json');
    const gatePath = path.join(dir, 'gate.json');
    await writeFile(censusPath, JSON.stringify(cliJson(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json'])));
    await writeFile(gatePath, JSON.stringify(cliJson(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json'], 1)));
    const res = runCli(['overlay', '--census', censusPath, '--gate', gatePath, '--diagram', DIAGRAM_MISSING, '--now', NOW, '--json']);
    assert.equal(res.code, 0, 'missing nodes are warnings, not errors');
    const doc = JSON.parse(res.stdout);
    assert.deepEqual(doc.crt_nodes_missing, ['E11']);
    assert.deepEqual(doc.overlays.map((o) => o.target), ['C20', 'C21', 'E10']);
    assert.deepEqual(doc.crt_nodes_found, ['C20', 'C21', 'E10']);
    assert.match(res.stderr, /missing CRT node id/);
  });
});

test('T12b extractDiagramNodeIds reads synthetic and boxes-shaped diagrams', () => {
  assert.deepEqual(
    core.extractDiagramNodeIds({ nodes: [{ id: 'C20' }, { id: 'E10' }] }).sort(),
    ['C20', 'E10'],
  );
  assert.deepEqual(
    core.extractDiagramNodeIds({ version: 6, nodes: [{ id: 1, header: 'C20' }, { id: 2, source: { id: 'E11' } }] }).sort(),
    ['1', '2', 'C20', 'E11'],
  );
  assert.deepEqual(core.extractDiagramNodeIds({ nodes: { C20: {}, C21: {} } }).sort(), ['C20', 'C21']);
});

/* ────────────────────────────── T13 · emit-check ────────────────────────────── */

test('T13 census --emit-check emits the CI step, eslint selectors and manifest', async () => {
  await withTemp(async (dir) => {
    const out = path.join(dir, 'check.json');
    const res = runCli(['census', '--repo', SAMPLE_REPO, '--now', NOW, '--emit-check', out, '--json']);
    assert.equal(res.code, 0);
    const check = JSON.parse(await readFile(out, 'utf8'));
    assert.equal(check.version, 1);
    assert.equal(check.schema, 'xq.emit-check.v1');
    assert.match(check.ci_step, /cli\.mjs gate/);
    assert.match(check.ci_step, /--fail-on quarantine/);
    const selectors = check.eslint_no_restricted_syntax['no-restricted-syntax'];
    assert.equal(selectors[0], 'error');
    assert.equal(selectors.length, 5, '1 severity + 4 teaching selectors');
    assert.deepEqual(selectors.slice(1).sort(), [
      'CallExpression[callee.name=\'setTimeout\']',
      'Program:has(Comment)',
      'Program:has(Comment) > :matches(Program)',
      'TSAnyKeyword',
    ].sort());
    assert.deepEqual(check.manifest.quarantined.sort(), [
      'loose-any', 'sleep-synchronization', 'suppression-directive', 'unowned-todo',
    ]);
    assert.ok(check.manifest.quarantined.length === 4);
    assert.ok(check.manifest.guards.some((g) => g.pattern === 'swallowed-error'));
    assert.equal(check.manifest.expired_exceptions, 1);
    assert.equal(check.manifest.exceptions[0].pattern, 'sleep-synchronization');
    assert.equal(check.manifest.exceptions[0].expired, true);
  });
});

/* ────────────────────────────── T14 · determinism ────────────────────────────── */

test('T14 fixed --now is byte-identical; without --now only generated_at varies', () => {
  const a = runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']);
  const b = runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']);
  assert.equal(a.stdout, b.stdout);

  const c = runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--json']);
  const d = runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--json']);
  assert.equal(c.code, 0);
  const strip = (s) => s.replace(/"generated_at": "[^"]+"/, '"generated_at": "<ts>"');
  assert.equal(strip(c.stdout), strip(d.stdout));

  const gateA = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json']);
  const gateB = runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json']);
  assert.equal(gateA.stdout, gateB.stdout);
});

/* ──────────────────── T15 · measurement neutrality and privacy ──────────────────── */

test('T15 no person-level fields or leaderboard metrics anywhere', async () => {
  const outputs = [];
  outputs.push(runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW]));
  outputs.push(runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']));
  outputs.push(runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW]));
  outputs.push(runCli(['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--now', NOW, '--json']));
  outputs.push(runCli(['--demo']));
  outputs.push(runCli(['demo', '--json']));

  const forbiddenKey = /author|email|login|username|user$|committer|rank|leaderboard|velocity|score|employee|assignee|reviewer/i;
  for (const res of outputs) {
    assert.equal(res.code === 0 || res.code === 1, true, `unexpected exit ${res.code}: ${res.stderr}`);
    const text = res.stdout;
    assert.ok(!/@[a-z0-9._-]+\.[a-z]{2,}/i.test(text), 'no email-like string may appear in output');
    assert.ok(!/legacy\.account/i.test(text), 'no git identity value may appear in output');
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (parsed) {
      walkValues(parsed, (kind, value) => {
        if (kind === 'key') assert.ok(!forbiddenKey.test(value), `forbidden key: ${value}`);
        if (kind === 'string') assert.ok(!/@[a-z0-9._-]+\.[a-z]{2,}/i.test(value), `email-like value: ${value}`);
      });
    }
    // grouping keys are patterns, directories, files, diffs and shared outcomes only
    assert.ok(!/\b(per[- ]person|per[- ]developer|top contributor)\b/i.test(text));
  }
});

/* ────────────────────────────── T16 · usage errors ────────────────────────────── */

test('T16 usage and IO errors exit 2 with stderr only', async () => {
  const cases = [
    ['census'],
    ['gate', '--repo', SAMPLE_REPO],
    ['gate', '--diff', DIFF_COPY],
    ['overlay'],
    ['frobnicate'],
    [],
    ['census', '--repo', SAMPLE_REPO, '--nope', 'x'],
    ['census', '--repo', path.join(FIX, 'does-not-exist')],
    ['census', '--repo', SAMPLE_REPO, '--history', path.join(FIX, 'nope.patch')],
    ['census', '--repo', SAMPLE_REPO, '--rules', DIFF_COPY],
    ['census', '--repo', SAMPLE_REPO, '--window-weeks', '0'],
    ['gate', '--repo', SAMPLE_REPO, '--diff', DIFF_COPY, '--fail-on', 'sometimes'],
    ['census', '--repo', SAMPLE_REPO, '--now', 'not-a-date'],
  ];
  for (const args of cases) {
    const res = runCli(args);
    assert.equal(res.code, 2, `expected exit 2 for: ${args.join(' ') || '(no args)'} — got ${res.code}`);
    assert.equal(res.stdout, '', `stdout must stay empty for: ${args.join(' ')}`);
    assert.ok(res.stderr.trim().length > 0, `stderr must explain: ${args.join(' ')}`);
  }
  const missingRepo = runCli(['census']);
  assert.match(missingRepo.stderr, /--repo/);
  const missingDiff = runCli(['gate', '--repo', SAMPLE_REPO]);
  assert.match(missingDiff.stderr, /--diff/);

  const help = runCli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /USAGE/);
  assert.match(help.stdout, /--fail-on/);
  assert.match(help.stdout, /EXIT CODES/);
});

/* ──────────────────── T17 · the UI is self-contained and matches the CLI ──────────────────── */

test('T17 index.html is self-contained, embedded fixtures equal fixtures/, engine matches the CLI', async () => {
  const html = await readFile(path.join(HERE, 'index.html'), 'utf8');

  // 1) no remote resources of any kind
  assert.ok(!/<script[^>]+src=/i.test(html), 'no external scripts');
  assert.ok(!/<link[^>]+href=/i.test(html), 'no external stylesheets');
  assert.ok(!/(?:src|href)\s*=\s*["']https?:/i.test(html), 'no remote src/href');
  assert.ok(!/@import\s+url\(/i.test(html), 'no remote css imports');
  const inlineForNet = [...html.matchAll(/<script(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/i.test(inlineForNet), 'no network calls from the page');

  // 2) accessibility + keyboard affordances
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(html, /event|keydown/i);
  assert.match(html, /data-theme/);
  const keydownBlock = html.slice(html.indexOf("addEventListener('keydown'"));
  for (const key of ["'1'", "'2'", "'3'", "'?'", "'j'", "'k'", "'g'", "'d'", "'o'", "'Escape'"]) {
    assert.ok(keydownBlock.includes(key), `keyboard map must handle ${key}`);
  }
  assert.match(html, /aria-pressed/);

  // 3) embedded fixtures parse and are byte-equal to fixtures/
  const fixtureBlock = /<script id="xq-fixtures" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(fixtureBlock, 'embedded fixture block must exist');
  const bundle = JSON.parse(fixtureBlock[1]);
  assert.equal(bundle.now, NOW);
  for (const [rel, content] of Object.entries(bundle.files)) {
    const onDisk = await readFile(path.join(SAMPLE_REPO, rel), 'utf8');
    assert.equal(content, onDisk, `embedded file differs from fixtures/: ${rel}`);
  }
  const diskFiles = await listFiles(SAMPLE_REPO);
  assert.deepEqual(Object.keys(bundle.files).sort(), diskFiles.sort(), 'embedded corpus covers exactly the fixture files');
  assert.equal(bundle.history, await readFile(HISTORY, 'utf8'));
  assert.equal(bundle.diffs.copy, await readFile(DIFF_COPY, 'utf8'));
  assert.equal(bundle.diffs.clean, await readFile(DIFF_CLEAN, 'utf8'));
  assert.equal(bundle.diffs.warn, await readFile(DIFF_WARN, 'utf8'));
  assert.deepEqual(bundle.diagram, JSON.parse(await readFile(DIAGRAM, 'utf8')));
  assert.deepEqual(bundle.diagram_missing_e11, JSON.parse(await readFile(DIAGRAM_MISSING, 'utf8')));
  assert.deepEqual(bundle.rules, JSON.parse(await readFile(RULES, 'utf8')));

  // 4) the fixture hash in the footer is reproducible from the fixture files
  const { fixture_sha256: embeddedHash, ...rest } = bundle;
  const recomputed = createHash('sha256').update(JSON.stringify(sortKeysDeep(rest))).digest('hex');
  assert.equal(embeddedHash, recomputed, 'embedded fixture sha256 must match the fixture files');

  // 5) the inline script is valid JavaScript and recomputes the same numbers as the CLI
  const scripts = [...html.matchAll(/<script(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1, 'exactly one inline script');
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'xq-inline-'));
  try {
    const file = path.join(tmp, 'inline.mjs');
    await writeFile(file, scripts[0]);
    const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, `node --check failed: ${check.stderr}`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }

  const ctx = { window: {}, console };
  vm.createContext(ctx);
  vm.runInContext(scripts[0], ctx, { filename: 'index-inline.mjs' });
  const XQ = ctx.window.XQ;
  assert.ok(XQ && typeof XQ.buildCensus === 'function');

  // objects created inside the vm realm have foreign prototypes — compare plain data
  const plain = (v) => JSON.parse(JSON.stringify(v));
  const uiCensus = plain(XQ.buildCensus(bundle, bundle.now));
  const cliCensus = JSON.parse(runCli(['census', '--repo', SAMPLE_REPO, '--history', HISTORY, '--now', NOW, '--json']).stdout);
  assert.equal(uiCensus.totals.instances, 13);
  assert.equal(uiCensus.totals.teaching_patterns, 4);
  assert.equal(uiCensus.totals.expired_exceptions, 1);
  assert.deepEqual(uiCensus.totals, cliCensus.totals, 'UI census totals must equal CLI census totals');
  assert.deepEqual(
    uiCensus.patterns.map((p) => [p.id, p.instances, p.files, p.guarded, p.teaching, p.exceptions, p.expired_exceptions, p.net_new_per_week]),
    cliCensus.patterns.map((p) => [p.id, p.instances, p.files, p.guarded, p.teaching, p.exceptions, p.expired_exceptions, p.net_new_per_week]),
  );
  assert.deepEqual(
    uiCensus.directories.map((d) => [d.path, d.instances, d.patterns]),
    cliCensus.directories.map((d) => [d.path, d.instances, d.patterns]),
  );
  assert.deepEqual(uiCensus.compounding, cliCensus.compounding);

  for (const name of ['copy', 'clean', 'warn']) {
    const uiGate = plain(XQ.buildGate(bundle, bundle.diffs[name], `fixtures/sample-diff-${name}.patch`, bundle.now, 'quarantine'));
    const cliGate = JSON.parse(
      runCli(['gate', '--repo', SAMPLE_REPO, '--diff', path.join(FIX, `sample-diff-${name}.patch`), '--now', NOW, '--json']).stdout,
    );
    assert.equal(uiGate.verdict, cliGate.verdict);
    assert.equal(uiGate.exit_code, cliGate.exit_code);
    assert.deepEqual(uiGate.counts, cliGate.counts);
    assert.deepEqual(
      uiGate.new_instances.map((f) => [f.pattern, f.path, f.line, f.severity]),
      cliGate.new_instances.map((f) => [f.pattern, f.path, f.line, f.severity]),
    );
  }

  const uiGate = plain(XQ.buildGate(bundle, bundle.diffs.copy, 'fixtures/sample-diff-copy.patch', bundle.now, 'quarantine'));
  const uiOverlay = plain(XQ.buildOverlay(uiCensus, uiGate, bundle.diagram, bundle.now));
  // build the CLI-side overlay straight from core (no temp files)
  const cliOverlay = plain(
    core.buildOverlay({ census: cliCensus, gate: uiGate, diagram: bundle.diagram, now: NOW }),
  );
  assert.deepEqual(
    uiOverlay.overlays.map((o) => [o.target, o.value, o.badge, o.unit]),
    cliOverlay.overlays.map((o) => [o.target, o.value, o.badge, o.unit]),
  );
  assert.deepEqual(uiOverlay.crt_nodes_missing, cliOverlay.crt_nodes_missing);
});

async function listFiles(root, rel = '') {
  const { readdir } = await import('node:fs/promises');
  const out = [];
  for (const entry of await readdir(path.join(root, rel), { withFileTypes: true })) {
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listFiles(root, childRel)));
    else out.push(childRel);
  }
  return out;
}

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortKeysDeep(value[key]);
    return out;
  }
  return value;
}

/* ─────────────────────────────── extra behaviour ─────────────────────────────── */

test('rules override: new ids append, existing ids replace', async () => {
  const doc = cliJson(['census', '--repo', SAMPLE_REPO, '--rules', RULES, '--now', NOW, '--json']);
  assert.equal(doc.patterns.length, 6);
  const consoleLog = patternById(doc, 'console-log');
  assert.equal(consoleLog.instances, 1);
  assert.equal(consoleLog.guarded, false);
  assert.equal(consoleLog.teaching, false, 'one instance is below the teaching threshold');

  await withTemp(async (dir) => {
    const rules = path.join(dir, 'rules.json');
    await writeFile(
      rules,
      JSON.stringify({
        patterns: [
          {
            id: 'unowned-todo',
            regex: 'XXX',
            alternative: 'custom replacement',
          },
        ],
      }),
    );
    const replaced = cliJson(['census', '--repo', SAMPLE_REPO, '--rules', rules, '--now', NOW, '--json']);
    assert.equal(replaced.patterns.length, 5, 'replacement keeps the catalog size');
    assert.equal(patternById(replaced, 'unowned-todo').instances, 0);
    assert.equal(patternById(replaced, 'unowned-todo').alternative, 'custom replacement');
  });

  await withTemp(async (dir) => {
    const bad = path.join(dir, 'bad-rules.json');
    await writeFile(bad, JSON.stringify({ patterns: [{ id: 'broken', regex: '(' }] }));
    const res = runCli(['census', '--repo', SAMPLE_REPO, '--rules', bad, '--json']);
    assert.equal(res.code, 2);
    assert.match(res.stderr, /invalid regex/);
  });
});

test('demo runs the whole chain and reports the fixture numbers', () => {
  const res = runCli(['--demo']);
  assert.equal(res.code, 0, res.stderr);
  assert.match(res.stdout, /13 exemplar instances/);
  assert.match(res.stdout, /4 teaching/);
  assert.match(res.stdout, /VERDICT: QUARANTINE/);
  assert.match(res.stdout, /COMPOUNDING \(last 12 weeks\): \+9 added \/ -3 removed = \+6 net \(\+0\.5\/wk\)/);
  assert.match(res.stdout, /C20=4 teaching patterns/);
  assert.match(res.stdout, /E10=\+0\.5 net exemplars\/week/);
  assert.match(res.stdout, /diagram nodes found: C20, C21, E10, E11/);

  const jsonOut = runCli(['demo', '--json']);
  assert.equal(jsonOut.code, 0);
  const doc = JSON.parse(jsonOut.stdout);
  assert.equal(doc.schema, 'xq.demo.v1');
  assert.equal(doc.census.totals.instances, 13);
  assert.equal(doc.gates.copy.verdict, 'quarantine');
  assert.equal(doc.gates.clean.verdict, 'pass');
  assert.equal(doc.gates.warn.verdict, 'warn');
  assert.equal(doc.overlay.schema, 'xq.overlay.v1');
  assert.deepEqual(doc.overlay.overlays.map((o) => o.target), ['C20', 'C21', 'E10', 'E11']);
});

test('core helpers behave on edge inputs', () => {
  assert.equal(core.extOf('a/b/c.TS'), 'ts');
  assert.equal(core.extOf('Makefile'), '');
  assert.equal(core.basename('a/b/c.ts'), 'c.ts');
  assert.equal(core.dirname('a/b/c.ts'), 'a/b');
  assert.equal(core.dirname('c.ts'), '.');
  assert.deepEqual(core.parseExceptionAnnotation('nothing here'), null);
  assert.deepEqual(core.parseExceptionAnnotation('// xq-allow: loose-any until=2026-02-01'), {
    patternId: 'loose-any',
    until: '2026-02-01',
    reason: '',
  });
  assert.deepEqual(core.parseUnifiedDiff('not a diff'), { files: [] });
  assert.deepEqual(core.parsePatchStream(''), []);
  assert.deepEqual(
    core.parsePatchStream('commit abcdef1234567\nAuthor: X <x@y.z>\nDate:   Wed Nov 5 09:12:44 2025 +0000\n\ndiff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n+// TODO: x\n').length,
    1,
  );
  const parsed = core.parseUnifiedDiff('diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1,2 +7,3 @@\n ctx\n-old\n+new\n ctx2\n');
  assert.equal(parsed.files[0].path, 'a.js');
  assert.deepEqual(
    parsed.files[0].hunks[0].lines.map((l) => [l.type, l.new_line]),
    [
      [' ', 7],
      ['-', null],
      ['+', 8],
      [' ', 9],
    ],
  );
  // trend bands
  assert.equal(core.buildCensus({ files: {}, history: '', now: NOW }).compounding.trend, 'flat');
  // overlay rejects a non-census document
  assert.throws(() => core.buildOverlay({ census: { schema: 'nope' } }), /census/);
  assert.throws(() => core.buildEmitCheck({}), /census/);
});

/* ─────────────────── T18 · repository invariants untouched ─────────────────── */

test('T18 the tool never writes outside its own directory', async () => {
  const repoRoot = path.resolve(HERE, '..', '..');
  const protectedFiles = ['boxes-and-arrows.html', 'index.html', 'GUIDE.html'];
  async function digest(file) {
    return createHash('sha256').update(await readFile(file)).digest('hex');
  }
  const before = {};
  for (const rel of protectedFiles) before[rel] = await digest(path.join(repoRoot, rel));
  const boxesBefore = await listFiles(path.join(repoRoot, 'boxes'));
  const boxesDigestBefore = createHash('sha256')
    .update((await Promise.all(boxesBefore.sort().map(async (f) => f + ':' + (await digest(path.join(repoRoot, 'boxes', f)))))).join('|'))
    .digest('hex');

  const res = runCli(['--demo']);
  assert.equal(res.code, 0, res.stderr);
  assert.equal(runCli(['demo', '--json']).code, 0);

  for (const rel of protectedFiles) {
    assert.equal(await digest(path.join(repoRoot, rel)), before[rel], `${rel} must not change`);
  }
  const boxesAfter = await listFiles(path.join(repoRoot, 'boxes'));
  const boxesDigestAfter = createHash('sha256')
    .update((await Promise.all(boxesAfter.sort().map(async (f) => f + ':' + (await digest(path.join(repoRoot, 'boxes', f)))))).join('|'))
    .digest('hex');
  assert.equal(boxesDigestAfter, boxesDigestBefore, 'boxes/ must not change');

  // the tool ships exactly the documented layout
  assert.deepEqual((await listFiles(HERE)).filter((f) => !f.startsWith('fixtures/')).sort(), [
    'PLAN.md',
    'README.md',
    'cli.mjs',
    'core.mjs',
    'index.html',
    'test.mjs',
  ]);
});
