import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { analyze, parseEvents } from './src/kit-rebuild-tax.mjs';
const root = new URL('.', import.meta.url);
const fixture = readFileSync(new URL('fixtures/events.jsonl', root), 'utf8');
const cli = new URL('cli.mjs', root).pathname;
const full = '# Intent\nA\n# Blast radius\nB\n# Verification\nC';
const raw = (body=full) => [
 {pr:1,queue:'q',type:'opened',timestamp:'2026-01-01T00:00:00Z',author:'secret-author',body,paths:['src/a.js']},
 {pr:1,queue:'q',type:'review_requested',timestamp:'2026-01-01T00:01:00Z',reviewer:'secret-reviewer'},
 {pr:1,queue:'q',type:'approved',timestamp:'2026-01-01T00:03:00Z',reviewer:'secret-reviewer'}
];
const parse = a => parseEvents(a.map(e=>JSON.stringify(e)).join('\n'));
test('fixture matches expected report byte for byte', () => {
 const run=spawnSync(process.execPath,[cli,'--demo','--json'],{encoding:'utf8'});
 assert.equal(run.status,0); assert.equal(run.stdout,readFileSync(new URL('fixtures/expected-report.json',root),'utf8'));
});
test('post-request body edits cannot change kit at request',()=>{
 const a=raw('no kit'); a.push({pr:1,queue:'q',type:'body_edited',timestamp:'2026-01-01T00:02:00Z',body:full});
 assert.equal(analyze(parse(a)).overall.kit_coverage,0);
});
test('kitted PR with no context seeks has zero rebuild minutes',()=>{
 const a=raw(); a.push({pr:1,queue:'q',type:'comment',timestamp:'2026-01-01T00:02:00Z',author:'secret-reviewer',minutes:8});
 const r=analyze(parse(a)).overall; assert.equal(r.rebuild_tax.minutes,0); assert.equal(r.rebuild_tax.review_minutes,8);
});
test('small sample produces exit 2',()=>{
 assert.equal(analyze(parse(raw())).verdict,'insufficient-sample');
 const dir=mkdtempSync(join(tmpdir(),'kit-tax-')); try { const file=join(dir,'events.jsonl'); writeFileSync(file,raw().map(e=>JSON.stringify(e)).join('\n')); const run=spawnSync(process.execPath,[cli,'--events',file,'--json'],{encoding:'utf8'});assert.equal(run.status,2); } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('identities are hashed at load and absent from report',()=>{
 const events=parse(raw());assert.notEqual(events[0].author,'secret-author'); assert.notEqual(events[1].reviewer,'secret-reviewer');
 const report=JSON.stringify(analyze(events));assert.doesNotMatch(report,/secret-author|secret-reviewer/);
});
test('blast map and review change requests are counted',()=>{
 const a=raw();a.push({pr:1,queue:'q',type:'comment',timestamp:'2026-01-01T00:02:00Z',author:'secret-reviewer',minutes:4,context_seek:'intent',change_requested:true});
 const r=analyze(parse(a),{blast:{'src/*.js':'high'}}).overall; assert.equal(r.blast_tiers.high,1);assert.equal(r.round_one_yield,0);assert.equal(r.rebuild_tax.percent,100);
});
test('invalid data and options fail with exit 1',()=>{
 assert.throws(()=>parseEvents('{broken')); assert.throws(()=>analyze(parse(raw()),{windowDays:0}));
 assert.equal(spawnSync(process.execPath,[cli,'--window-days','0','--demo']).status,1);
});
test('window uses latest event as reference',()=>{
 const r=analyze(parseEvents(fixture),{windowDays:1});assert.ok(r.overall.prs<40);assert.ok(r.overall.prs>0);
});

test('empty kit sections do not count as complete',()=>{ assert.equal(analyze(parse(raw('# Intent\n# Blast radius\nB\n# Verification\nC'))).overall.kit_coverage,0); });
