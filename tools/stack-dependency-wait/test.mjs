import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildLedger } from './src/ledger.mjs';
const dir=fileURLToPath(new URL('.',import.meta.url));
const sample=JSON.parse(readFileSync(dir+'fixtures/sample-mrs.json'));
const until='2026-01-10T00:00:00Z';
const run=(...args)=>spawnSync(process.execPath,[dir+'cli.mjs',...args],{encoding:'utf8'});
const by=(report,id)=>report.mrs.find(x=>x.iid===id);
test('golden report, stack depth, body and branch links, open and merged upstream',()=>{
 const r=buildLedger(sample,{until});
 assert.deepEqual(r,JSON.parse(readFileSync(dir+'fixtures/expected-report.json')));
 assert.equal(by(r,3).depth,3); assert.equal(by(r,3).root_iid,1);
 assert.equal(by(r,5).upstream_iid,4); assert.equal(by(r,9).dependency_hold_hours,0);
 assert.equal(by(r,7).upstream_open,true); assert.equal(by(r,7).dependency_hold_hours,168);
 for(const x of r.mrs) assert.ok(Math.abs(x.review_cycle_hours-x.dependency_hold_hours-x.t1_queue_hours-x.t2_rework_hours)<1e-9);
});
test('10 hour hold and two hour queue do not overlap',()=>{
 const rows=structuredClone(sample.slice(0,2)); rows[0].merged_at='2026-01-02T10:00:00Z';rows[1].first_non_author_action_at='2026-01-02T12:00:00Z';rows[1].approved_at='2026-01-02T14:00:00Z';
 const r=buildLedger(rows,{until});assert.equal(by(r,2).dependency_hold_hours,10);assert.equal(by(r,2).t1_queue_hours,2);assert.equal(by(r,2).t2_rework_hours,2);assert.equal(by(r,1).dependency_hold_hours,0);
});
test('cycles, missing dependencies, contradictory timelines fail without partial CLI output',()=>{
 const result=run('--input',dir+'fixtures/cycle-mrs.json','--until',until);assert.equal(result.status,1);assert.equal(result.stdout,'');assert.match(result.stderr,/cycle/i);
 const invalid=structuredClone(sample);invalid[1].body='Depends on #999';assert.throws(()=>buildLedger(invalid,{until}),/missing dependency/);
 invalid[1].body='';invalid[1].first_non_author_action_at='2026-01-02T00:00:00Z';assert.throws(()=>buildLedger(invalid,{until}),/precedes dependency release/);
});
test('CLI deterministic output, filtering, usage and HTML export',()=>{
 const a=run('--demo','--json'), b=run('--demo','--json'); assert.equal(a.status,0); assert.equal(a.stdout,b.stdout);assert.equal(run('--bad').status,2);assert.equal(run('--help').status,0);
 const filtered=buildLedger(sample,{since:'2026-01-05T00:00:00Z',until});assert.deepEqual(filtered.mrs.map(x=>x.iid),[9]);
 const file=join(mkdtempSync(join(tmpdir(),'stack-ledger-')),'report.html');const out=run('--demo','--html',file);assert.equal(out.status,0);assert.match(readFileSync(file,'utf8'),/const embeddedReport =/);
});
test('input identities are ignored and never included in report',()=>{
 const rows=structuredClone(sample);rows[0].author={username:'secret'};rows[0].assignee='secret';rows[0].reviewer='secret';
 const output=JSON.stringify(buildLedger(rows,{until}));assert.doesNotMatch(output,/secret|author|assignee|reviewer|username/i);
});
