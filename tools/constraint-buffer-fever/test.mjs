import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import './core.js';
const base=dirname(fileURLToPath(import.meta.url)), F=globalThis.Fever, asOf='2026-01-29T00:00:00Z';
const fixture=name=>F.parse(readFileSync(join(base,'fixtures',name+'.jsonl'),'utf8'));
const run=(...args)=>spawnSync(process.execPath,[join(base,'cli.mjs'),...args],{encoding:'utf8'});
test('fixture regimes and actions',()=>{
 const starve=F.calculate(fixture('starve-week'),asOf);assert.equal(starve.zone,'starve');assert.ok(starve.release_new_starts>=0 && starve.release_new_starts<=3*starve.merge_rate_per_day-starve.queue_now);assert.equal(starve.freeze_open_items,0);
 const green=F.calculate(fixture('green-steady'),asOf);assert.equal(green.zone,'green');assert.equal(green.queue_now,3);assert.equal(green.customer_linked_share,.5);assert.equal(green.value_bearing_signal,true);
 const flood=F.calculate(fixture('flood-burst'),asOf);assert.equal(flood.zone,'flood');assert.equal(flood.open_items,240);assert.equal(flood.freeze_open_items,60);assert.equal(flood.release_new_starts,0);
 const empty=F.calculate(fixture('empty'),asOf);assert.equal(empty.buffer_days,null);assert.equal(empty.queue_now,0);assert.equal(empty.zone,'empty');
 const no=F.calculate(fixture('no-merges-window'),asOf);assert.equal(no.buffer_days,null);assert.equal(no.reason,'no_throughput');assert.equal(no.zone,'flood');assert.equal(no.freeze_open_items,1);
});
test('freeze rounds up for every requested open count',()=>{for(const n of [1,2,3,4,10,11]){const rows=Array.from({length:n},(_,i)=>({id:i,opened:0,requested:0,action:null,merged:null,closes_outcome:false}));assert.equal(F.calculate(rows,asOf).freeze_open_items,Math.ceil(.25*n));}});
test('time boundaries and strict zone and value thresholds',()=>{
 const rows=F.parse([JSON.stringify({id:1,opened_at:'2026-01-01T00:00:00Z',review_requested_at:'2026-01-02T00:00:00Z',first_human_action_at:'2026-01-03T00:00:00Z',merged_at:'2026-01-04T00:00:00Z',closes_outcome:true})].join('\n'));
 assert.equal(F.calculate(rows,'2026-01-02T00:00:00Z').queue_now,1);assert.equal(F.calculate(rows,'2026-01-03T00:00:00Z').queue_now,0);assert.equal(F.calculate(rows,'2026-01-04T00:00:00Z',{threshold:1}).value_bearing_signal,false);assert.equal(F.calculate(rows,'2026-02-01T00:00:00Z').merge_rate_per_day,0);
});
test('CLI demo deterministic, JSON contains no person fields',()=>{const a=run('--demo','--json'),b=run('--demo');assert.equal(a.status,0,a.stderr);assert.equal(a.stdout,b.stdout);const result=JSON.parse(a.stdout);assert.equal(result.zone,'green');assert.doesNotMatch(a.stdout,/author|reviewer|login/i);});
test('CLI rejects bad input and emits standalone HTML',()=>{assert.equal(run('--bad').status,2);assert.equal(run('--events','/missing','--as-of',asOf).status,2);assert.equal(run('--demo','--target-buffer-days','0').status,2);const html=run('--demo','--format','html');assert.equal(html.status,0,html.stderr);assert.match(html.stdout,/CLI_DATA =/);assert.doesNotMatch(html.stdout,/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);});
test('parser rejects bad rows and event order',()=>{assert.throws(()=>F.parse('{'));assert.throws(()=>F.parse(JSON.stringify({id:1,opened_at:'2026-01-01',first_human_action_at:'2026-01-02',closes_outcome:false})));assert.throws(()=>F.parse(JSON.stringify({id:1,opened_at:'2026-01-01',closes_outcome:'true'})));});
