import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import './src/core.js';
const fixture = JSON.parse(await readFile(new URL('./fixtures/prs.json',import.meta.url)));
const analyze = globalThis.BlockedBehind.analyze;
const cli = new URL('./cli.mjs',import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
test('splits T1 and groups transitive chains',()=>{
 const r=analyze(fixture), p=n=>r.prs.find(x=>x.number===n);
 assert.equal(p(102).T1_hours,23); assert.equal(p(102).T1_dependency,20); assert.equal(p(102).T1_queue,3);
 assert.equal(p(103).T1_dependency,0); assert.equal(p(103).T1_queue,6);
 assert.equal(p(104).chain_root,101); assert.equal(r.prs[0].number,101); assert.equal(p(101).dependent_count,2);
 assert.equal(r.customer_blocked_hours['CUST-7'],p(101).T1_dependency+p(102).T1_dependency);
 assert.equal(p(104).status,'open-waiting'); assert.equal(p(104).T1_hours,71); assert.equal(r.averages.completed_count,3); assert.equal(r.averages.T1_hours,11);
 for(const row of r.prs) assert.equal(row.T1_hours,row.T1_dependency+row.T1_queue);
});
test('supports multiple roots and unsettled upstream dependencies without double counting',()=>{
 const f=structuredClone(fixture); f.prs[3].depends_on=[102,103]; const r=analyze(f), p=r.prs.find(x=>x.number===104);
 assert.deepEqual(p.chain_roots,[101,103]); assert.equal(p.T1_dependency,p.T1_hours); assert.equal(p.T1_queue,0);
});
test('closure releases dependency and a later action is clipped to T1',()=>{
 const f=structuredClone(fixture); f.prs[0].merged_at=null; f.prs[0].closed_at='2026-12-02T08:00:00Z'; assert.equal(analyze(f).prs.find(x=>x.number===102).T1_dependency,20);
 f.prs[0].closed_at='2026-12-03T08:00:00Z'; assert.equal(analyze(f).prs.find(x=>x.number===102).T1_dependency,23);
});
test('rejects unknown dependencies, cycles, and invalid chronology',()=>{
 const f=structuredClone(fixture);f.prs[1].depends_on=[999];assert.throws(()=>analyze(f),/PR 102.*PR 999/);
 f.prs[1].depends_on=[104];assert.throws(()=>analyze(f),/cycle.*PR 102.*PR 104.*PR 102/i);
 f.prs[1].depends_on=[101];f.prs[1].first_human_action_at='2026-11-01T00:00:00Z';assert.throws(()=>analyze(f),/chronology.*102/);
});
test('CLI validates input without stack traces and strips identities',async()=>{
 const d=await mkdtemp(join(tmpdir(),'blocked-chain-')); const f=structuredClone(fixture);f.prs[0].author='secret name';f.prs[0].reviewer='other secret';const path=join(d,'prs.json');await writeFile(path,JSON.stringify(f));
 let r=run('--input',path,'--json','--html',join(d,'report.html'));assert.equal(r.status,0);assert.doesNotMatch(r.stdout,/secret|author|reviewer/i);assert.doesNotMatch(await readFile(join(d,'report.html'),'utf8'),/secret name|other secret/);
 f.prs[0].depends_on=[999];await writeFile(path,JSON.stringify(f));r=run('--input',path);assert.equal(r.status,2);assert.match(r.stderr,/PR 101.*PR 999/);assert.doesNotMatch(r.stderr,/\n\s+at /);
});
test('demo, help, compatibility CLI and standalone HTML export',async()=>{
 assert.equal(run('--demo').status,0);assert.equal(run('--help').status,0);
 const d=await mkdtemp(join(tmpdir(),'blocked-html-')), out=join(d,'report.html');const r=run('--demo','--html',out);assert.equal(r.status,0);const html=await readFile(out,'utf8');assert.match(html,/id="embedded-data"/);assert.doesNotMatch(html,/<script[^>]+src=/);
 const compat=spawnSync(process.execPath,[new URL('./src/cli.mjs',import.meta.url).pathname,'--demo','--json'],{encoding:'utf8'});assert.equal(compat.status,0);assert.equal(JSON.parse(compat.stdout).prs.length,4);
});
