import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from './src/cli.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const fixture=name=>JSON.parse(readFileSync(join(root,'fixtures',name)));
const options={now:'2026-12-31T00:00:00Z',fraction:.25,perturbations:500,seed:7};
const run=(...args)=>spawnSync(process.execPath,[join(root,'cli.mjs'),...args],{encoding:'utf8'});
const base=()=>fixture('wip-small.json');
test('demo is byte deterministic and reports pace, protection and slots',()=>{
 const a=run('--demo'), b=run('--demo'); assert.equal(a.status,0);assert.equal(a.stdout,b.stdout);
 const r=JSON.parse(a.stdout);assert.equal(r.freeze_count,1);assert.equal(r.stable_core[0].id,'PR-1');assert.equal(r.pace_per_week,1);assert.equal(r.rope_ceiling,1);assert.equal(r.customer_linked_share_before,.5);assert.equal(r.customer_linked_share_after,null);assert(r.keep_set.find(x=>x.id==='PR-3').protected);assert.deepEqual(r.batch_spiral_candidates,['PR-1','PR-3']);
});
test('ties rank by ascending id and complete linked work is protected',()=>{
 const rows=fixture('wip-tie.json');let r=analyze(rows,[],{...options,fraction:.5});assert.equal(r.stable_core[0].id,'A');
 rows[1].customer_links=['request'];r=analyze(rows,[],{...options,fraction:.5});assert.equal(r.stable_core[0].id,'B');rows[1].kit_complete=false;r=analyze(rows,[],{...options,fraction:.5});assert.equal(r.stable_core[0].id,'A');
});
test('noise rates, expected noise slots and rank histograms agree',()=>{
 const rows=fixture('wip-tie.json');rows[0].lines_changed=100;rows[0].review_wait_hours=0;rows[1].lines_changed=0;rows[1].review_wait_hours=100;
 const r=analyze(rows,[],{...options,fraction:.5});assert.equal(r.noise_band.length,2);assert.equal(r.noise_band_share,1);assert(r.noise_band.every(x=>x.freeze_rate>.1&&x.freeze_rate<.9));assert(r.items.every(x=>x.rank_counts.reduce((a,b)=>a+b,0)===500));
});
test('invalid and empty inputs have distinct exit codes',()=>{
 const common=['--merged',join(root,'fixtures/merged-window.json'),'--now',options.now];
 let r=run('--wip',join(root,'fixtures/wip-with-author-field.json'),...common);assert.equal(r.status,2);assert.match(r.stderr,/author/);
 const dir=mkdtempSync(join(tmpdir(),'freeze-test-'));const empty=join(dir,'empty.json');writeFileSync(empty,'[]');r=run('--wip',empty,...common);assert.equal(r.status,3);assert.match(r.stderr,/empty WIP/);
 assert.equal(run('--demo','--fraction','nope').status,2);assert.equal(run('--demo','--perturbations','0').status,2);
});
test('output never contains person-identifying keys and rejects nested ones',()=>{
 const r=JSON.parse(run('--demo').stdout);const walk=x=>{if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){assert.doesNotMatch(k,/^(author|assignee|owner|user)(?:$|_)/i);walk(v)}};walk(r);
 const rows=base();rows[0].extra={assignee:'x'};assert.throws(()=>analyze(rows,[],options),/assignee/);
});
test('formats and output files are supported',()=>{
 const dir=mkdtempSync(join(tmpdir(),'freeze-out-'));const path=join(dir,'out.json');let r=run('--demo','--out',path);assert.equal(r.status,0);assert.equal(r.stdout,'');assert.equal(JSON.parse(readFileSync(path)).freeze_count,1);
 assert.match(run('--demo','--format','html').stdout,/<!doctype html>/);assert.match(run('--demo','--format','text').stdout,/Freeze 1/);assert.match(run('--help').stdout,/--wip/);
});
