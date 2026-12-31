import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { evaluate } from './cli.mjs';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/snapshot.json', import.meta.url)));
const cli = new URL('./cli.mjs', import.meta.url).pathname;
const bin = new URL('./bin/fullkit.mjs', import.meta.url).pathname;
const snapshot = new URL('./fixtures/snapshot.json', import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, args, { encoding: 'utf8' });
test('ready, thin, and stale queue with safe rollup', () => {
  const input = structuredClone(fixture); input.prs[0].author = { login: 'private' }; input.prs[0].assignee = 'private';
  const result = evaluate(input);
  assert.deepEqual(result.rollup, { total: 3, ready: 1, valueLinked: 1 });
  assert.equal(result.prs[0].ready, true); assert.equal(result.prs[0].valueLinked, true);
  assert.match(result.prs[1].reasons.join(' '), /Thin intent/); assert.match(result.prs[1].reasons.join(' '), /Missing test delta/);
  assert.match(result.prs[1].reasons.join(' '), /Missing passing check on head/);
  assert.match(result.prs[2].reasons.join(' '), /Stale evidence/);
  assert.doesNotMatch(JSON.stringify(result), /author|login|assignee|private/);
});
test('docs-only test delta and head-specific fresh evidence', () => {
  const pr = structuredClone(fixture.prs[0]); pr.files = [{ path: 'docs/guide.md' }];
  assert.equal(evaluate({ prs: [pr] }).prs[0].checks.testDelta, true);
  pr.checks[0].head_sha = 'old'; const result = evaluate({ prs: [pr] }).prs[0];
  assert.equal(result.ready, false); assert.match(result.reasons.join(' '), /Missing passing check on head/);
});
test('invalid and missing timestamps cannot establish evidence', () => {
  const pr = structuredClone(fixture.prs[0]); pr.commits = [];
  assert.equal(evaluate({ prs: [pr] }).prs[0].checks.evidence, false);
  pr.commits = [{ committed_at: 'bad' }]; assert.equal(evaluate({ prs: [pr] }).prs[0].checks.evidence, false);
  assert.throws(() => evaluate({}), /prs array/);
});
test('CLI contracts and JSON output', () => {
  assert.equal(run(cli, '--demo').status, 0);
  assert.equal(run(cli, '--demo', '--strict').status, 1);
  const json = run(bin, snapshot, '--format=json'); assert.equal(json.status, 0); assert.equal(JSON.parse(json.stdout).rollup.ready, 1);
  assert.equal(run(cli, '--help').status, 0); assert.equal(run(cli).status, 2); assert.equal(run(cli, '--wat').status, 2);
});
test('offline interface embeds the same evaluator', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const core = readFileSync(new URL('./core.js', import.meta.url), 'utf8');
  assert.ok(html.includes(core)); assert.doesNotMatch(html, /<script\s+src=|\bfetch\s*\(/i);
});
