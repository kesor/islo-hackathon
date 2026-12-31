import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ledger, parseCommits, parseSpend, parseRequests } from './src/ledger.mjs';
const dir = dirname(fileURLToPath(import.meta.url));
const file = p => readFileSync(join(dir, 'fixtures', p), 'utf8');
const commits = parseCommits(file('2026-11/commits.jsonl') + file('2026-12/commits.jsonl'));
const spend = parseSpend(file('spend.csv')), requests = parseRequests(file('requests.json'));
const run = (cs = commits, p = '2026-12', comp = '2026-11', req = requests, s = spend) => ledger(cs, s, req, p, comp);
test('demo matches fixture and clears distinct requests', () => { const r = run(); assert.deepEqual(r, JSON.parse(file('expected-2026-12.json'))); assert.equal(r.cleared_requests, 2); assert.deepEqual(r.commits, {value:3,failure:1,unlinked:1}); assert.equal(r.late_requests, 1); assert.equal(r.cleared_value_minus_oe_usd, 800); assert.equal(r.overproduction_index, 1.5); });
test('reverts and in-window fixes take precedence over value; unrelated fixes do not', () => { const cs = parseCommits([
  {sha:'aaaa',date:'2026-12-01',subject:'Feature',files_changed:1,lines_changed:1,trailers:{'Customer-Request':'A'}},
  {sha:'bbbb',date:'2026-12-02',subject:'Revert feature',files_changed:1,lines_changed:1,trailers:{'Customer-Request':'B'}},
  {sha:'cccc',date:'2026-12-03',subject:'Fix',files_changed:1,lines_changed:1,trailers:{Fixes:'aaaa', 'Customer-Request':'C'}},
  {sha:'dddd',date:'2026-12-04',subject:'Repair',files_changed:1,lines_changed:1,trailers:{Fixes:'ffff', 'Customer-Request':'D'}},
  {sha:'eeee',date:'2026-12-04',subject:'Reversal',files_changed:1,lines_changed:1,trailers:{Reverts:'aaaa'}},
  {sha:'ffff',date:'2026-11-01',subject:'Old',files_changed:1,lines_changed:1,trailers:{}}
].map(x=>JSON.stringify(x)).join('\n')); const r=run(cs,'2026-12',null,null); assert.deepEqual(r.commits,{value:2,failure:3,unlinked:0}); assert.equal(r.cleared_requests,2); });
test('allocation conserves cents, including no lines or no commits', () => { for (const cs of [commits, commits.map(c=>({...c,lines_changed:0})), []]) { const r=run(cs,'2026-12',null); assert.equal(Math.round(Object.values(r.oe_by_bucket_usd).reduce((a,b)=>a+b,0)*100),20000); } assert.equal(run([], '2026-12', null).unlinked_oe_share,1); });
test('empty requests and non-growing comparisons yield null ratios', () => { const r=run([], '2026-12',null); assert.equal(r.cost_per_cleared_request_usd,null); assert.equal(r.overproduction_index,null); assert.equal(run(commits.filter(c=>c.date.startsWith('2026-11')), '2026-12','2026-11').overproduction_index,null); assert.equal(run(commits.filter(c=>c.date.startsWith('2026-12')), '2026-12','2026-11').overproduction_index,null); });
test('zero spend has undefined shares and missing values remain unknown', () => { const r=run(commits,'2026-12',null,parseRequests('[{"id":"REQ-2","due_date":"2026-12-01"}]'),parseSpend('period,ci_usd,ai_usd,other_usd\n2026-12,0,0,0\n')); assert.equal(r.failure_oe_share,null); assert.equal(r.unlinked_oe_share,null); assert.equal(r.cleared_value_minus_oe_usd,null); assert.equal(r.late_requests,1); });
test('missing spend and malformed input fail', () => { assert.throws(()=>run(commits,'2026-10',null),/Missing spend row for 2026-10/); assert.throws(()=>parseSpend('period,ci_usd,ai_usd,other_usd\n2026-12,-1,2,3'),/Invalid/); assert.throws(()=>parseCommits('{}'),/Invalid/); assert.throws(()=>parseRequests('[{"id":"x","due_date":"2026-02-30"}]'),/Invalid/); });
test('CLI contract, demo, privacy, and error status', () => { const cli=join(dir,'cli.mjs'); const out=execFileSync(process.execPath,[cli,'--demo','--json'],{encoding:'utf8'}); assert.deepEqual(JSON.parse(out),run()); assert.doesNotMatch(out,/author|email|per.person/i); const bad=spawnSync(process.execPath,[cli,'--commits',join(dir,'fixtures/2026-12/commits.jsonl'),'--spend',join(dir,'fixtures/spend.csv'),'--period','2027-01'],{encoding:'utf8'}); assert.equal(bad.status,2); assert.match(bad.stderr,/2027-01/); assert.match(execFileSync(process.execPath,[cli,'--help'],{encoding:'utf8'}),/Usage/); });
test('git exporter produces parseable, non-personal commits', () => { const out=execFileSync(process.execPath,[join(dir,'src/git-export.mjs'),'-1'],{cwd:dir,encoding:'utf8'}); assert.equal(parseCommits(out).length,1); assert.doesNotMatch(out,/"author"|"email"/i); });
