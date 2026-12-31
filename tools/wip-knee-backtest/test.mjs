import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import './src/core.js';
const {analyze}=globalThis.WipKnee;
const fixture=n=>JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`,import.meta.url),'utf8'));
const asOf='2025-02-17T00:00:00Z';
const run=(...args)=>spawnSync(process.execPath,[new URL('./cli.mjs',import.meta.url).pathname,...args],{encoding:'utf8'});
const path=n=>new URL(`./fixtures/${n}.json`,import.meta.url).pathname;
test('steady, overload and unsupported evidence',()=>{
 let a=analyze(fixture('steady-flow'),{asOf});assert.equal(a.cap,6);assert.equal(a.past_knee_weeks,0);
 a=analyze(fixture('overload'),{asOf});assert.equal(a.cap,7);assert.ok(a.past_knee_weeks>=3);assert.equal(a.starts_to_hold,3);
 const r=run('--input',path('too-few-weeks'),'--as-of','2025-01-20T00:00:00Z','--json');assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).cap,null);
});
test('failure demand is separate and a different pattern changes the knee',()=>{
 const items=fixture('rework-heavy'); const a=analyze(items,{asOf});const b=analyze(items,{asOf,failurePattern:'never-matches'});
 assert.equal(a.cap,10);assert.equal(b.cap,6);assert.equal(a.weeks[0].failure_merges,3);assert.equal(a.weeks[0].value_merges,3);
});
test('personal fields are ignored byte for byte',()=>{
 const args=['--as-of',asOf,'--json'];const a=run('--input',path('steady-flow'),...args),b=run('--input',path('with-authors'),...args);
 assert.equal(a.status,0);assert.equal(a.stdout,b.stdout);assert.doesNotMatch(b.stdout,/SECRET_PERSON|PRIVATE_REVIEWER|author/i);
});
test('UTC boundaries, midnight samples and closed-unmerged work',()=>{
 const p=(number,createdAt,mergedAt=null,closedAt=null)=>({number,title:'feature',createdAt,mergedAt,closedAt});
 const items=[p(1,'2025-01-06T12:00:00Z','2025-01-08T09:00:00Z'),p(2,'2025-01-06T00:00:00Z','2025-01-12T23:59:00Z'),p(3,'2025-01-06T00:00:00Z','2025-01-13T00:00:00Z'),p(4,'2025-01-06T00:00:00Z',null,'2025-01-08T00:00:00Z')];
 const r=analyze(items,{asOf:'2025-01-20T00:00:00Z'});assert.equal(r.weeks[0].value_merges,2);assert.equal(r.weeks[1].value_merges,1);assert.equal(r.weeks[0].average_wip,18/7);assert.equal(r.weeks[1].average_wip,0);
});
test('bad chronology identifies item and CLI exits 1',()=>{
 const dir=mkdtempSync(join(tmpdir(),'wip-knee-'));try {const f=join(dir,'bad.json');const data=fixture('steady-flow');data[0].mergedAt='2024-01-01T00:00:00Z';importWrite(f,data);const r=run('--input',f);assert.equal(r.status,1);assert.match(r.stderr,/#1/);}finally{rmSync(dir,{recursive:true,force:true})}
});
import {writeFileSync} from 'node:fs';
function importWrite(f,v){writeFileSync(f,JSON.stringify(v))}
test('offline HTML and exported report contain no remote dependencies or personal fields',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/<script\s+src|https?:\/\/|author/i);
 const dir=mkdtempSync(join(tmpdir(),'wip-html-'));try{const f=join(dir,'report.html');const r=run('--input',path('with-authors'),'--as-of',asOf,'--html',f);assert.equal(r.status,0);const report=readFileSync(f,'utf8');assert.doesNotMatch(report,/<script\s+src|https?:\/\/|author|SECRET_PERSON|PRIVATE_REVIEWER/i);assert.match(report,/window.EMBEDDED_RESULT =/)}finally{rmSync(dir,{recursive:true,force:true})}
});
