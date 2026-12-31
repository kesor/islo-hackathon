import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import core from './src/core.js';
const dir = new URL('./', import.meta.url);
const mrs = JSON.parse(readFileSync(new URL('fixtures/mrs.json',dir)));
const policy = JSON.parse(readFileSync(new URL('fixtures/policy.json',dir)));
const copy = x => structuredClone(x);
const cli = (...args) => spawnSync(process.execPath,[new URL('cli.mjs',dir).pathname,...args],{encoding:'utf8'});
test('fixture has low controls, high leak and associated fix; deterministic and private',()=>{
  const a=core.analyze(mrs,policy), b=core.analyze(copy(mrs).reverse(),policy);
  assert.deepEqual(a,b);
  assert.ok(!a.leaks.some(x=>x.tier==='low'));
  assert.ok(a.leaks.find(x=>x.iid===3 && x.tier==='high').followed_by.some(x=>x.iid===4));
  assert.ok(!a.leaks.some(x=>x.iid===12));
  const sensitive=copy(mrs); sensitive[0].author='PRIVATE_PERSON_123'; sensitive[0].events.push({type:'push',at:sensitive[0].merged_at,actor_role:'author',login:'PRIVATE_LOGIN_456'});
  assert.doesNotMatch(JSON.stringify(core.analyze(sensitive,policy)),/PRIVATE_PERSON_123|PRIVATE_LOGIN_456/);
});
test('follow-ups include the 14-day boundary and deduplicate explicit reverts',()=>{
  const make=(iid,time,title,extra={})=>({iid,title,description:'',merged_at:time,labels:[],files:[{path:'security/a',additions:1,deletions:0}],events:[],...extra});
  const x=[make(1,'2026-01-01T00:00:00Z','REQ-1'),make(2,'2026-01-15T00:00:00Z','Revert fix',{reverts_iid:1,events:[{type:'approval',at:'2026-01-15T00:00:00Z',actor_role:'non-author'}]}),make(3,'2026-01-15T00:00:01Z','Fix')];
  const a=core.analyze(x,policy,{windowDays:[90]});
  assert.deepEqual(a.leaks[0].followed_by,[{iid:2,days:14}]);
  assert.equal(a.windows[0].high_tier_follow_ups,1);
});
test('window boundaries and policy replay',()=>{
  const a=core.analyze(mrs,policy,{windowDays:[30]});
  assert.equal(a.windows[0].total,6);
  const p=copy(policy); p.path_rules=[{glob:'**',tier:'low'}]; p.diff_ceilings.standard=1000;
  assert.ok(core.analyze(mrs,p).leaks.length < core.analyze(mrs,policy).leaks.length);
  const early=core.analyze(mrs,policy,{asOf:mrs[2].merged_at});
  assert.deepEqual(early.leaks.find(x=>x.iid===3).followed_by,[]);
});
test('CLI JSON includes hashes and rejects bad policy without output',()=>{
  const result=cli('--demo','--json'); assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout); assert.match(report.source_sha256.mrs,/^[a-f0-9]{64}$/);
  const tmp=mkdtempSync(join(tmpdir(),'gate-')); const invalid=join(tmp,'policy.json'), output=join(tmp,'report.json');
  const p=copy(policy);p.path_rules[0].glob='bad[glob]';
  return import('node:fs').then(({writeFileSync})=>{writeFileSync(invalid,JSON.stringify(p)); const bad=cli('--mrs',new URL('fixtures/mrs.json',dir).pathname,'--policy',invalid,'--out',output);assert.equal(bad.status,1);assert.equal(bad.stdout,'');assert.equal(existsSync(output),false);assert.equal(cli('--wat').status,2);});
});
