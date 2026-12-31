import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import './engine.js';
const analyze = globalThis.StarvationClock.analyze;
const fixture = readFileSync(new URL('./fixtures/events.ndjson', import.meta.url), 'utf8');
const event = (pr, hour, event, state) => JSON.stringify({pr, at:`2026-01-01T${String(hour).padStart(2,'0')}:00:00Z`, event, ...(state === undefined ? {} : {state})});
const cli = new URL('./cli.mjs', import.meta.url).pathname;
test('fixture partitions queue time and reports merge throughput', () => {
  const r = analyze(fixture);
  assert.equal(r.idle_constraint_hours, 20); assert.equal(r.starved_hours, 5); assert.equal(r.starvation_ratio, .25); assert.equal(r.merged_prs, 1);
  assert.deepEqual(r.blocker_breakdown, {ci_red:4, author_rework:1, kit_missing:0, none:15});
  assert.equal(JSON.stringify(r).includes('author_id'), false);
});
test('overlapping blocked PRs count once and busy masks starvation', () => {
  const r = analyze([event(1,0,'opened'),event(1,1,'ci_red',true),event(2,2,'opened'),event(2,2,'kit_missing',true),event(1,3,'review_requested'),event(1,4,'review_completed'),event(1,5,'ci_red',false),event(2,6,'kit_missing',false),event(2,7,'closed')].join('\n'));
  assert.equal(r.idle_constraint_hours, 6); assert.equal(r.starved_hours, 4); assert.deepEqual(r.blocker_breakdown,{ci_red:3,author_rework:0,kit_missing:1,none:2});
});
test('window clipping replays prior state and excludes end events', () => {
  const r = analyze(fixture, {start:'2026-01-01T04:00:00Z',end:'2026-01-01T12:00:00Z'});
  assert.equal(r.idle_constraint_hours, 4); assert.equal(r.starved_hours, 2); assert.equal(r.merged_prs, 0);
  assert.equal(r.intervals[0].start, '2026-01-01T04:00:00.000Z'); assert.equal(r.intervals.at(-1).end, '2026-01-01T12:00:00.000Z');
});
test('idle without blocked work is not starvation, including an empty window', () => {
  const r = analyze([event(1,0,'opened'),event(1,1,'closed')].join('\n'), {start:'2025-12-31T23:00:00Z',end:'2026-01-01T02:00:00Z'});
  assert.equal(r.idle_constraint_hours, 3); assert.equal(r.starved_hours, 0); assert.equal(r.blocker_breakdown.none, 3);
});
test('bad data and ordering fail with line numbers and CLI status 2', () => {
  const dir = mkdtempSync(join(tmpdir(),'starvation-')); const path=join(dir,'events.ndjson');
  try {
    for (const [input, message] of [[event(1,2,'opened')+'\n'+event(1,1,'closed'),/line 2: events are out of order/],[event(1,0,'opened')+'\n{bad',/line 2: invalid JSON/],[event(1,0,'ci_red','yes'),/line 1: blocker state must be boolean/]]) {
      writeFileSync(path,input); const r=spawnSync(process.execPath,[cli,'--events',path],{encoding:'utf8'}); assert.equal(r.status,2); assert.match(r.stderr,message);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('CLI demo JSON and help work without identifiers', () => {
  const r=spawnSync(process.execPath,[cli,'--demo','--json'],{encoding:'utf8'}); assert.equal(r.status,0); assert.equal(JSON.parse(r.stdout).starved_hours,5); assert.doesNotMatch(r.stdout,/reviewer|author_id|author_name/);
  assert.equal(spawnSync(process.execPath,[cli,'--help']).status,0);
});
test('offline page embeds the same engine', () => {
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8'); const engine=readFileSync(new URL('./engine.js',import.meta.url),'utf8'); assert.ok(html.includes(engine)); assert.doesNotMatch(html, /<script[^>]+src=/);
});
