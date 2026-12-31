import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze } from './src/analysis.mjs';
const root = fileURLToPath(new URL('.', import.meta.url));
const fixture = JSON.parse(readFileSync(root + 'fixtures/pr-events.json'));
const now = '2026-01-04T00:00:00Z';
const cli = (...args) => spawnSync(process.execPath, [root + 'cli.mjs', ...args], { encoding: 'utf8' });
test('bot masking, draft correction, demand split and stale board', () => {
  const r = analyze(fixture, { now });
  assert.equal(r.verdict, 'NAIVE_MISLEADING');
  assert.equal(r.prs[0].naive_minutes, 60);
  assert.equal(r.prs[0].human_minutes, 240);
  assert.equal(r.prs[0].masked_minutes, 180);
  assert.equal(r.prs[1].human_minutes, 180);
  assert.equal(r.summary.prs, 12);
  assert.equal(r.stale_board.open_waiting, 3);
  assert.equal(Object.values(r.human_t1_minutes).reduce((a,b) => a+b,0), r.prs.reduce((sum,p) => sum+(p.human_minutes || 0),0));
});
test('pending drafts do not accumulate ready queue age and closed PRs are excluded', () => {
  const base = fixture[0];
  const r = analyze([{...base,id:1,draft:true,events:[]},{...base,id:2,state:'closed',events:[]}], { now });
  assert.equal(r.stale_board.open_waiting,0);
  assert.equal(r.prs[0].human_minutes,null);
});
test('author events and pre-ready human actions do not stop human clock', () => {
  const p = {...fixture[0], events:[{at:'2026-01-01T01:00:00Z',kind:'review',actor_kind:'author'},{at:'2026-01-01T02:00:00Z',kind:'review',actor_kind:'human'},{at:'2026-01-01T03:00:00Z',kind:'ready_for_review',actor_kind:'author'},{at:'2026-01-01T05:00:00Z',kind:'review',actor_kind:'human'}]};
  const r = analyze([p], {now});
  assert.equal(r.prs[0].naive_minutes,120);
  assert.equal(r.prs[0].human_minutes,120);
});
test('empty input has zero metrics', () => {
  const r = analyze([], {now});
  assert.equal(r.verdict, 'INSUFFICIENT_SAMPLE');
  assert.equal(r.summary.median_human_minutes,0);
  assert.equal(r.summary.masked_share,0);
  assert.equal(r.stale_board.oldest_age_hours,0);
});
test('CLI output is deterministic and excludes logins in both formats', () => {
  for (const format of ['json','md']) {
    const args=['analyze','--events',root+'fixtures/pr-events.json','--now',now,'--format',format];
    const a=cli(...args),b=cli(...args);
    assert.equal(a.status,0,a.stderr); assert.equal(a.stdout,b.stdout); assert.doesNotMatch(a.stdout,/fixture-(author|reviewer|bot)/);
  }
});
test('malformed input exits 2 with PR id and field', () => {
  const r=cli('analyze','--events',root+'fixtures/malformed.json','--now',now);
  assert.equal(r.status,2); assert.match(r.stderr,/101.*opened_at/);
});
test('demo and help run', () => { assert.equal(cli('--demo').status,0); assert.equal(cli('--demo','--json').status,0); assert.match(cli('--help').stdout,/Usage/); });
