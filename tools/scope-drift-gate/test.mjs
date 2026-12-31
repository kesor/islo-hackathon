import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {analyze, history} from './src/gate.mjs';
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
const cli = (...args) => spawnSync(process.execPath, [new URL('./cli.mjs', import.meta.url).pathname, ...args], {encoding:'utf8'});
const path = name => new URL(`./fixtures/${name}.json`, import.meta.url).pathname;
test('fixture verdicts, exact pull-outs and CLI parity', () => {
  for (const [name, verdict, exit] of [['mr-ready','ready',0],['mr-split','split',1],['mr-needs-intent','needs-intent',2]]) {
    const result=analyze(fixture(name)), run=cli(path(name)); assert.equal(result.verdict, verdict); assert.equal(run.status,exit); assert.deepEqual(JSON.parse(run.stdout),result);
  }
  assert.equal(analyze(fixture('mr-ready')).undeclared_share,0);
  const split=analyze(fixture('mr-split')); assert.deepEqual(split.pull_out_candidates,['billing/invoice.js','billing/tax.js']); assert.equal(split.undeclared_share,6/16);
});
test('matching, prefix maps, and empty changes', () => {
  const mr={title:'PAYMENT and api',linked_issues:[],commits:[],files:[{path:'src/pay/file',added:1,deleted:0},{path:'api/foo',added:0,deleted:0}],area_map:{src:'payments','src/pay':'payments'}};
  assert.equal(analyze(mr).verdict,'ready');
  mr.title='pay api'; assert.equal(analyze(mr).verdict,'split');
  mr.title='anything'; mr.files=[]; assert.equal(analyze(mr).undeclared_share,0);
  mr.title='the'; mr.linked_issues=[{id:2,title:''}]; assert.equal(analyze(mr).verdict,'ready');
});
test('person fields rejected recursively with path and CLI status', () => {
  const mr=fixture('mr-ready'); mr.commits[0].reviewer_name='x'; assert.throws(()=>analyze(mr),/\$\.commits\[0\]\.reviewer_name/);
  const dir=mkdtempSync(join(tmpdir(),'scope-drift-')); try { const file=join(dir,'mr.json'); writeFileSync(file,JSON.stringify(mr)); const run=cli(file); assert.equal(run.status,3); assert.match(run.stderr,/reviewer_name/); } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('history is deterministic and line weighted by UTC week', () => {
  const input=fixture('batch-history'), rows=history(input); assert.equal(rows[0].week,'2026-01-05'); assert.equal(rows[0].undeclared_share,6/26); assert.equal(rows[1]['needs-intent'],1); assert.deepEqual(history([...input].reverse()),rows);
  const args=[path('mr-ready'),'--history',path('batch-history')]; assert.equal(cli(...args).stdout,cli(...args).stdout);
  assert.throws(()=>history([{...input[0],merged_at:'yesterday'}]),/merged_at/);
});
test('bad data, help, demo and markdown',()=>{
  assert.equal(cli('--demo').status,0); assert.equal(cli('--help').status,0); assert.equal(cli('--wat').status,3); assert.equal(cli(path('mr-ready'),'--format','md').status,0);
  assert.throws(()=>analyze({...fixture('mr-ready'),files:[{path:'x',added:-1,deleted:0}]}),/nonnegative/);
});
