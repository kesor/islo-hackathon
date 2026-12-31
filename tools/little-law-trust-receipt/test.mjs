import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import './src/logic.js';
const base = fileURLToPath(new URL('.', import.meta.url));
const start = '2026-01-01T00:00:00Z', end = '2026-02-01T00:00:00Z';
function cli(name, extra=[]) { return spawnSync(process.execPath,[base+'cli.mjs','--events',base+'fixtures/'+name,'--start',start,'--end',end,'--json',...extra],{encoding:'utf8'}); }
function run(name) { const p=cli(name); return [p,JSON.parse(p.stdout)]; }
test('clean cohort passes and releases numbers',()=>{const [p,r]=run('clean-window.csv');assert.equal(p.status,0);assert.equal(r.verdict,'TRUSTED');assert.ok(r.little_residual<=.01);assert.equal(r.censored_share,0);assert.equal(r.downstream_gate,'open');assert.ok(r.released_numbers.WIP_avg>0);});
test('censoring closes gate and exposes completed-case bias',()=>{const [p,r]=run('censored-window.csv');assert.equal(p.status,2);assert.ok(r.failed_checks.includes('censored_share'));assert.equal(r.downstream_gate,'closed');assert.equal(r.released_numbers,null);assert.equal(r.daily_wip,null);assert.notEqual(r.W_closed_days,r.W_days);});
test('integrity failures are separately counted',()=>{const [p,r]=run('inconsistent.csv');assert.equal(p.status,2);assert.equal(r.integrity_failures.duplicate_pr_id,1);assert.equal(r.integrity_failures.order_violation,1);assert.equal(r.integrity_failures.opened_after_lifecycle,1);});
test('small sample closes gate',()=>{const [p,r]=run('small-sample.csv');assert.equal(p.status,2);assert.ok(r.failed_checks.includes('min_sample'));});
test('all linked WIP share is one',()=>{const [,r]=run('all-linked.csv');assert.equal(r.customer_linked.linked_wip_share,1);assert.equal(r.customer_linked.little_residual,0);});
test('no person data appears in result',()=>{const [,r]=run('clean-window.csv');assert.doesNotMatch(JSON.stringify(r),/author|reviewer|assignee|login/i);});
test('usage errors write stderr only',()=>{const p=spawnSync(process.execPath,[base+'cli.mjs','--json'],{encoding:'utf8'});assert.equal(p.status,1);assert.equal(p.stdout,'');assert.match(p.stderr,/--events/);});
test('window boundaries and quoted CSV are handled',()=>{const csv='pr_id,opened_at,first_human_action_at,approved_at,merged_at,closed_at,customer_link\n"a,1",2026-01-01T00:00:00Z,,,2026-01-02T00:00:00Z,,"customer, 1"\n2,2026-02-01T00:00:00Z,,,,,\n';const r=TrustReceipt.receipt(csv,{start,end,minSample:1});assert.equal(r.arrivals,1);assert.equal(r.W_days,1);assert.equal(r.customer_linked.arrivals,1);});
test('invalid timestamps and malformed CSV fail safely',()=>{const text=readFileSync(base+'fixtures/clean-window.csv','utf8').replace('2026-01-01T00:00:00Z','garbage');const r=TrustReceipt.receipt(text,{start,end});assert.equal(r.integrity_failures.invalid_timestamp,1);assert.equal(r.downstream_gate,'closed');assert.throws(()=>TrustReceipt.parseCSV('a,b\n"unterminated'));});
test('embedded browser logic matches shared logic and has no network dependencies',()=>{const html=readFileSync(base+'index.html','utf8'), logic=readFileSync(base+'src/logic.js','utf8');assert.ok(html.includes(logic));assert.doesNotMatch(html,/<script[^>]+src=|\bfetch\s*\(|XMLHttpRequest|https?:\/\//i);});
