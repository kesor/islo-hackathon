import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { makeFixture } from './fixtures/create-repo.mjs';
import { report } from './cli.mjs';
const here=dirname(fileURLToPath(import.meta.url));
function fixture(fn){const repo=mkdtempSync(join(tmpdir(),'owl-test-'));try{makeFixture(repo);fn(repo)}finally{rmSync(repo,{recursive:true,force:true})}}
const tracker=join(here,'tests/fixtures/tracker-a.json');
test('demo matches golden output and has no identities',()=>{const r=JSON.parse(execFileSync('node',[join(here,'cli.mjs'),'--demo'],{encoding:'utf8'}));assert.deepEqual(r,JSON.parse(readFileSync(join(here,'tests/fixtures/expected-a.json'))));assert.doesNotMatch(JSON.stringify(r),/author|committer/i);assert.deepEqual(r.failure_demand,[{feature:1,fix_commits:1},{feature:2,fix_commits:1}]);});
test('fixes never witness; no deadlines and pre-release closures are not witnesses',()=>fixture(repo=>{const path=join(repo,'tracker.json');writeFileSync(path,JSON.stringify([{number:1,state:'closed',closed_at:'2024-01-03',labels:['verified']},{number:2,state:'closed',closed_at:'2024-01-02',labels:['verified']}]));const r=report({repo,tracker:path,asOf:'2024-02-03'});assert.equal(r.buckets[0].witnessed,0);assert.equal(r.buckets[0].unwitnessed,3);assert.equal(r.buckets[0].no_deadline,3);assert.equal(r.buckets[0].past_sunset_unwitnessed,0);assert.deepEqual(r.failure_demand,[{feature:1,fix_commits:1}]);}));
test('later delivery witnesses and future events are excluded',()=>fixture(repo=>{const r=report({repo,asOf:'2024-03-02'});assert.equal(r.buckets[0].witnessed,1);assert.equal(r.buckets[0].median_days_to_witness,59);assert.equal(r.unvalidated_inventory.items,5);assert.match(r.notes[0],/Changelog-only/);}));
test('CLI rejects invalid inputs and produces markdown and embedded HTML',()=>fixture(repo=>{let p=spawnSync('node',[join(here,'bin/owl.mjs'),'--repo',repo,'--as-of','2024-02-30'],{encoding:'utf8'});assert.equal(p.status,2);const html=join(repo,'report.html');p=spawnSync('node',[join(here,'bin/owl.mjs'),'--repo',repo,'--as-of','2024-05-01','--format','md','--html',html],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.match(p.stdout,/Release/);assert.match(readFileSync(html,'utf8'),/loadReport\(\{"as_of"/);}));
