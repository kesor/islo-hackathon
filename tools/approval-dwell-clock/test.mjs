import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze } from './clock.mjs';
const base = fileURLToPath(new URL('.', import.meta.url));
const cli = fileURLToPath(new URL('./cli.mjs',import.meta.url));
const basic = JSON.parse(readFileSync(new URL('./fixtures/events-basic.json',import.meta.url)));
const options = {asOf:'2026-01-10T00:00:00Z'};
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
const item = i => basic.find(p=>p.iid===i);
const one = i => analyze([item(i)],options);
test('approval starts A2 and ends review iteration',()=>{
  const r=one(1); assert.equal(r.states.A2.p50_h,5); assert.equal(r.states.T2.p50_h,1); assert.equal(r.merged_lead_time.p50_h,7);
});
test('a push invalidates approval and preceding idle becomes iteration',()=>{
  const r=one(2); assert.equal(r.states.A2.p50_h,3); assert.equal(r.states.T2.p50_h,4);
});
test('approval after merge is ignored and noted',()=>{
  const r=one(3); assert.equal(r.states.A2.p50_h,0); assert.match(r.notes.join(' '),/1 approval event/);
});
test('draft without a review request remains in T1, and eventless work is unclassified',()=>{
  const draft={...item(4),merged_at:'2026-01-03T00:00:00Z'}; const r=analyze([draft],options);
  assert.equal(r.states.T1.p50_h,48); assert.equal(r.states.T2.p50_h,0); assert.equal(r.unclassified_count,0);
  assert.equal(one(11).unclassified_count,1);
});
test('CI and rework states are exclusive, and stale board responds to threshold',()=>{
  assert.equal(one(6).states.CI.p50_h,2); assert.equal(one(5).states.A1.p50_h,3);
  const r=analyze(basic,options); assert.deepEqual(r.approved_idle_board.map(p=>[p.iid,p.blocker_kind]),[[7,'merge-slot'],[8,'ci']]);
  assert.equal(analyze(basic,{...options,staleHours:200}).approved_idle_board.length,0);
  assert.equal(analyze([{...item(7),closed_at:'2026-01-03T00:00:00Z'}],options).approved_idle_board.length,0);
});
test('shares cover lead time and Little’s Law reconciles days with hours',()=>{
  const r=analyze(basic,options); assert.ok(Math.abs(Object.values(r.states).reduce((s,x)=>s+x.share_pct,0)-100)<0.0001);
  for(const state of Object.keys(r.states)) assert.ok(Math.abs(r.littles_law.avg_wip_by_state[state]-r.littles_law.arrival_rate_per_day*r.littles_law.avg_dwell_h[state]/24)<1e-6);
});
test('empty input and no approvals are well defined',()=>{
  const empty=analyze([],options); assert.equal(empty.approved_idle_board.length,0); assert.equal(empty.littles_law.arrival_rate_per_day,0); assert.ok(Object.values(empty.states).every(s=>s.share_pct===0));
  const input=JSON.parse(readFileSync(new URL('./fixtures/events-no-approvals.json',import.meta.url))); assert.equal(analyze(input,options).states.A2.share_pct,0);
});
test('CLI is deterministic, does not disclose identities, and validates flags',()=>{
  const a=run('--demo'), b=run('--demo'); assert.equal(a.status,0); assert.equal(a.stdout,b.stdout); assert.doesNotMatch(a.stdout,/author|actor|login|email/i);
  const missing=run('--events',base+'fixtures/events-basic.json'); assert.equal(missing.status,2); assert.match(missing.stderr,/Usage:/);
  assert.equal(run('--help').status,0); assert.equal(run('--demo','--window-days','bad').status,2); assert.equal(run('--demo','--format','bogus').status,2);
  assert.match(run('--demo','--format','md').stdout,/# Approval Dwell Clock/); assert.match(run('--demo','--format','html').stdout,/<!doctype html>/);
});
test('event order, roles, and as-of prevent future or automated approvals',()=>{
  const p={iid:100,created_at:'2026-01-01T00:00:00Z',events:[{type:'approved',actor_role:'bot',timestamp:'2026-01-01T01:00:00Z'},{type:'approved',actor_role:'reviewer',timestamp:'2026-01-11T00:00:00Z'}]};
  assert.equal(analyze([p],options).approved_idle_board.length,0);
  assert.throws(()=>analyze([{...p,events:[{...p.events[0],timestamp:'bad'}]}],options),/timestamp/);
  assert.throws(()=>analyze([p,p],options),/unique/);
});
test('offline page is reproducible and includes the shared engine without external scripts',()=>{
  const before=readFileSync(base+'index.html','utf8'); execFileSync(process.execPath,[base+'build-ui.mjs']); const after=readFileSync(base+'index.html','utf8');
  assert.equal(after,before); assert.doesNotMatch(after,/<script[^>]+src=/i); assert.match(after,/function analyze\(/);
});
