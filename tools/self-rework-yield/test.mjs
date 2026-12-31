import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './engine.js';
const dir = fileURLToPath(new URL('.', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, [dir + 'cli.mjs', ...args], {encoding:'utf8'});
const input = () => JSON.parse(readFileSync(dir + 'fixtures/pr-timeline-basic.json', 'utf8'));
const analyze = x => globalThis.SelfReworkYield.analyze(x);
const patch = (hunk) => `diff --git a/f b/f\n--- a/f\n+++ b/f\n${hunk}\n`;
test('fixture separates pre-request, post-request, and base-only changes', () => {
  const r = analyze(input());
  assert.deepEqual(r.prs.map(p => [p.pre_request,p.post_request,p.reviewed_commits,p.yield_at_review]), [[1,0,0,1],[0,1,1,0],[0,0,1,1]]);
  assert.equal(r.repositories[0].share_of_reviewed_commits, .5);
  assert.equal(r.repositories[0].customer_linked_share, 2/3);
  assert.equal(r.repositories[0].other.post_request, 1);
});
test('tracks multiple removed lines and shifted lines across hunks and commits', () => {
  const d = input(); d.prs = [d.prs[1]];
  d.prs[0].commits = [
    {timestamp:'2026-01-01Z',patch:patch('@@ -1,2 +1,4 @@\n base\n+one\n+two\n tail')},
    {timestamp:'2026-01-03Z',patch:patch('@@ -1,4 +1,2 @@\n base\n-one\n-two\n tail')},
    {timestamp:'2026-01-04Z',patch:patch('@@ -1,2 +1,2 @@\n-base\n+new\n tail')}
  ];
  const row = analyze(d).prs[0]; assert.equal(row.post_request,1); assert.equal(row.reviewed_commits,2); assert.equal(row.yield_at_review,.5);
});
test('preserves provenance across separated hunks and excludes same-commit additions', () => {
  const d=input(); d.prs=[d.prs[1]]; d.prs[0].commits=[
    {timestamp:'2026-01-01Z', patch:patch('@@ -1,0 +2 @@\n+one\n@@ -5,0 +7 @@\n+two')},
    {timestamp:'2026-01-03Z', patch:patch('@@ -2 +2 @@\n-one\n+replacement\n@@ -7 +7 @@\n-two\n+replacement2')}
  ]; assert.equal(analyze(d).prs[0].post_request,1);
});
test('window filters counted events but retains prior provenance', () => {
 const d=input(); const r=globalThis.SelfReworkYield.analyze(d,{window:1}); assert.equal(r.prs.find(p=>p.id===2).post_request,1); assert.equal(r.prs.find(p=>p.id===1).reviewed_commits,0);
});
test('no person fields survive analysis or generated html', () => {
 const d=input(); d.prs[0].author={login:'secret-person',email:'secret@example.test'}; d.prs[0].commits[0].author='secret-person';
 const out=JSON.stringify(analyze(d)); assert.doesNotMatch(out,/author|login|email|secret-person|secret@example/);
 const html=cli('analyze','--pr-timeline',dir+'fixtures/pr-timeline-basic.json','--format','html'); assert.equal(html.status,0); assert.match(html.stdout,/initialResult/); assert.doesNotMatch(html.stdout,/secret-person|secret@example/);
});
test('CLI demo, help, JSON and malformed input contract', () => {
 assert.equal(cli('--help').status,0); const demo=cli('--demo','--json'); assert.equal(demo.status,0); assert.equal(JSON.parse(demo.stdout).prs.length,3);
 const bad=cli('analyze','--pr-timeline',dir+'fixtures/pr-timeline-malformed.json'); assert.equal(bad.status,2); assert.match(bad.stderr,/line \d+.*commits/);
 assert.equal(cli('analyze','--pr-timeline',dir+'fixtures/pr-timeline-basic.json','--window','0').status,2);
});
test('malformed hunks and unsupported binary fail closed', () => {
 const d=input(); d.prs[0].commits[0].patch=patch('@@ -1,2 +1 @@\n-x'); assert.throws(()=>analyze(d),/hunk/);
 d.prs[0].commits[0].patch='diff --git a/f b/f\nBinary files a/f and b/f differ'; assert.throws(()=>analyze(d),/binary/);
});
