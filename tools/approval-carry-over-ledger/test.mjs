import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const dir = new URL('.', import.meta.url);
const { analyze } = createRequire(import.meta.url)('./core.js');
const fixture = JSON.parse(readFileSync(new URL('fixtures/demo.json',dir)));
const row = (result,id) => result.prs.find(p=>p.pr_id===id);

test('classifies rebase, whitespace, conflict, rewrite, and unapproved', () => {
  const r=analyze(fixture);
  assert.equal(row(r,'clean').status,'clean'); assert.equal(row(r,'clean').delta_lines,0);
  assert.equal(row(r,'rebase').status,'carried'); assert.equal(row(r,'rebase').re_review_lines,0);
  assert.equal(row(r,'whitespace').status,'carried'); assert.equal(row(r,'whitespace').whitespace_only,true);
  assert.equal(row(r,'conflict').status,'partial-carry'); assert.equal(row(r,'conflict').hunks_needing_review.length,1);
  assert.equal(row(r,'rewrite').status,'re-review-full'); assert.equal(row(r,'unapproved').status,'unapproved');
  assert.deepEqual(analyze(fixture),r);
});
test('tier totals and window share a deterministic population', () => {
 const r=analyze(fixture,{windowDays:3,linesPerHour:120});
 assert.equal(r.window.pr_count,4);
 for(const t of r.tiers) { const ps=r.prs.filter(p=>p.tier===t.tier); assert.equal(t.avoidable_review_lines,ps.reduce((n,p)=>n+p.avoidable_review_lines,0)); assert.equal(t.avoidable_review_hours,t.avoidable_review_lines/120); assert.equal(t.customer_linked_share,ps.filter(p=>p.linked_customer_outcome).length/ps.length); }
});
test('does not expose approval identity or mutate input', () => {
 const data=structuredClone(fixture); data[0].approvals[0].reviewer_name='Jane Example'; const before=JSON.stringify(data); const output=JSON.stringify(analyze(data));
 assert(!output.includes('Jane Example')); assert(!output.includes(data[0].approvals[0].reviewer_key)); assert.equal(JSON.stringify(data),before);
});
test('invalid schema identifies PR and exits 2', () => {
 const bad=structuredClone(fixture); bad[2].tier=null;
 assert.throws(()=>analyze(bad),/PR whitespace/);
 const temp=mkdtempSync(join(tmpdir(),'ledger-'));
 try { const path=join(temp,'bad.json'); writeFileSync(path,JSON.stringify(bad)); const result=spawnSync(process.execPath,[new URL('cli.mjs',dir).pathname,'--events',path],{encoding:'utf8'}); assert.equal(result.status,2); assert.match(result.stderr,/PR whitespace/); } finally { rmSync(temp,{recursive:true,force:true}); }
});
test('CLI demo is deterministic and markdown and help work', () => {
 const cli=new URL('cli.mjs',dir).pathname; const run=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8'});
 assert.equal(run('--demo','--json'),run('--demo','--json')); assert.match(run('--demo','--format','md'),/Customer-linked share/); assert.match(run('--help'),/--events/);
});
test('unmatched removed hunks cannot silently carry approval', () => {
 const data=structuredClone(fixture[0]); data.merged_diff=data.merged_diff.replace('@@ -20 +20 @@\n-x\n+y\n','');
 const r=analyze([data]).prs[0]; assert.notEqual(r.status,'carried'); assert(r.delta_lines>0);
});
test('embedded engine stays in sync with CLI engine', () => {
 const html=readFileSync(new URL('index.html',dir),'utf8'); const core=readFileSync(new URL('core.js',dir),'utf8'); assert(html.includes(core));
});
