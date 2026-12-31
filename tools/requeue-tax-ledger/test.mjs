import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
const {parse,analyze}=createRequire(import.meta.url)('./core.js');
const fixture=name=>parse(readFileSync(new URL(`./fixtures/${name}.jsonl`,import.meta.url),'utf8'));
const opts={now:'2025-01-02T00:00:00Z'};
test('clean first round and three-round requeue',()=>{
 const clean=analyze(fixture('clean-first-round'),opts); assert.equal(clean.aggregate.first_round_yield,1); assert.equal(clean.aggregate.requeue_share,0); assert.equal(clean.prs[0].first_entry_wait_h,2); assert.equal(clean.prs[0].active_review_h,1);
 const bounce=analyze(fixture('three-round-bounce'),opts); assert.equal(bounce.prs[0].requeue_count,2); assert.ok(Math.abs(bounce.prs[0].requeue_wait_h-7)<1e-9); assert.equal(bounce.prs[0].active_review_h,2); assert.equal(bounce.aggregate.first_round_yield,0); assert.equal(bounce.aggregate.requeue_share,7/9); assert.equal(bounce.aggregate.mean_added_lead_days_per_released_pr,7/24);
});
test('bots and censored tail do not contribute completed wait',()=>{
 const bots=analyze(fixture('bot-only-noise'),opts); assert.equal(bots.prs[0].first_entry_wait_h,0); assert.equal(bots.aggregate.censored_wait_h,0);
 const open=analyze(fixture('open-tail'),opts); assert.equal(open.prs[0].censored,true); assert.equal(open.aggregate.censored_wait_h,24); assert.equal(open.aggregate.requeue_share,0); assert.equal(open.prs[0].first_entry_wait_h,0);
});
test('filters, ordering, identity removal, and terminal censoring',()=>{
 const e=fixture('clean-first-round').concat(fixture('open-tail')); e[0].reviewer='secret';
 const all=analyze(e,opts); assert.deepEqual(all.prs.map(p=>p.item),['1','3']); assert.ok(!JSON.stringify(all).includes('secret')); assert.equal(analyze(e,{...opts,area:'API'}).aggregate.pr_count,1); assert.equal(analyze(e,{...opts,since:'2025-01-01T01:00:00Z'}).aggregate.pr_count,0);
 const tail=fixture('open-tail'); tail.push(...parse('{"item":"3","at":"2025-01-01T05:00:00Z","type":"closed","actor_kind":"author"}')); assert.equal(analyze(tail,opts).aggregate.censored_wait_h,5);
});
test('CLI reports malformed line and demo works',()=>{
 const cli=new URL('./cli.mjs',import.meta.url); const demo=spawnSync(process.execPath,[cli.pathname,'--demo','--json'],{encoding:'utf8'}); assert.equal(demo.status,0); assert.equal(JSON.parse(demo.stdout).prs[0].requeue_count,2);
 const dir=mkdtempSync(join(tmpdir(),'requeue-test-')); try { const path=join(dir,'bad.jsonl'); writeFileSync(path,'{}\n'); const malformed=spawnSync(process.execPath,[cli.pathname,path,'--json'],{encoding:'utf8'}); assert.equal(malformed.status,2); assert.match(malformed.stderr,/Line 1/); } finally { rmSync(dir,{recursive:true,force:true}); }
 assert.throws(()=>parse('\n{bad}'),/Line 2/);
});
test('offline HTML uses identical parser and contains no external scripts',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8'); const core=readFileSync(new URL('./core.js',import.meta.url),'utf8'); assert.ok(html.includes(core)); assert.doesNotMatch(html,/<script[^>]+src=/i);
});
