import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const run = (fixture, extra = []) => spawnSync(process.execPath, [join(root,'src/cli.mjs'),'analyze','--events',join(root,'fixtures',`${fixture}.jsonl`),'--window-hours','24',...(extra.includes('--min-nudges') ? [] : ['--min-nudges','1']),'--salt','fixture',...extra], {encoding:'utf8'});
test('clean relief is reproducible and matches the expected report', () => {
 const a = run('clean-relief'), b = run('clean-relief'); assert.equal(a.status,0); assert.equal(a.stdout,b.stdout); assert.equal(a.stdout,readFileSync(join(root,'fixtures/expected-report.json'),'utf8')); assert.equal(JSON.parse(a.stdout).areas[0].net_relief_h,12);
});
test('same-area control offsets saving and other areas cannot', () => {
 const p = JSON.parse(run('pure-displacement').stdout).areas[0]; assert.equal(p.nudged_wait_saved_h,10); assert.equal(p.displaced_wait_added_h,10); assert.equal(p.net_relief_h,0); assert.equal(p.verdict,'neutral');
 const c = JSON.parse(run('cross-area').stdout).areas; assert.equal(c.find(a => a.nudges).displaced_wait_added_h,0); assert.equal(c.find(a => !a.nudges).displaced_wait_added_h,0);
});
test('insufficient sample writes reports and returns 2 without leaking identifiers', () => {
 const dir = mkdtempSync(join(tmpdir(),'nudge-test-'));
 try { const json = join(dir,'report.json'), html = join(dir,'report.html'); const result = run('few-nudges',['--min-nudges','4','--out',json,'--html',html]); assert.equal(result.status,2); assert.equal(JSON.parse(result.stdout).areas[0].verdict,'insufficient_n'); assert.equal(readFileSync(json,'utf8'),result.stdout); for (const value of [result.stdout,readFileSync(json,'utf8'),readFileSync(html,'utf8')]) { assert.doesNotMatch(value,/fixture_author_secret|fixture_reviewer_secret|small-area/); } assert.doesNotMatch(readFileSync(html,'utf8'),/https?:\/\//); } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('invalid inputs fail, marker filters, and class attribution is retained', () => {
 assert.equal(run('clean-relief',['--marker','other']).status,2); const x=JSON.parse(run('clean-relief').stdout).areas[0]; assert.equal(x.by_class.customer_linked,12); assert.equal(x.by_class.failure_demand,0);
 assert.equal(run('clean-relief',['--window-hours','-1']).status,1);
 const missing=spawnSync(process.execPath,[join(root,'cli.mjs'),'analyze'],{encoding:'utf8'}); assert.equal(missing.status,1);
});
test('demo and standalone interface are available', () => {
 const result=spawnSync(process.execPath,[join(root,'cli.mjs'),'--demo'],{encoding:'utf8'}); assert.equal(result.status,0); assert.equal(JSON.parse(result.stdout).areas[0].net_relief_h,12);
 const ui=readFileSync(join(root,'ui/index.html'),'utf8'); assert.equal(ui,readFileSync(join(root,'index.html'),'utf8')); assert.ok(ui.includes(readFileSync(join(root,'src/model.js'),'utf8'))); assert.doesNotMatch(ui,/https?:\/\//);
});
