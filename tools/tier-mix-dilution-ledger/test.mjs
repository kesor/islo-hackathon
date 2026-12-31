import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze } from './tier-mix.mjs';
const dir = fileURLToPath(new URL('.', import.meta.url));
const prs = JSON.parse(readFileSync(new URL('./fixtures/merged-prs.json', import.meta.url)));
const rules = JSON.parse(readFileSync(new URL('./tier-rules.json', import.meta.url)));
const cli = (...args) => spawnSync(process.execPath, [dir + 'cli.mjs', ...args], { encoding: 'utf8' });
test('fixture totals and ceiling', () => {
 const a = analyze(prs, rules), b = analyze(prs, rules, .3);
 assert.deepEqual([a.overall.human_gated_lines,a.overall.diluted_lines,a.overall.freed_value_linked_lines,a.overall.freed_failure_demand_lines,a.overall.mixed_prs],[790,295,230,65,4]);
 assert.equal(a.overall.verdict,'WITHIN_CEILING'); assert.equal(b.overall.verdict,'DILUTED'); assert.equal(a.overall.diluted_lines,b.overall.diluted_lines);
});
test('first matching rule and no gate load', () => {
 const items = [{id:1,merged_at:'2026-01-01T00:00:00Z',customer_linked:true,hunks:[{path:'docs/a',lines:7}]}];
 assert.equal(analyze(items,{default_tier:'high',rules:[{pattern:'^docs',tier:'low'},{pattern:'.',tier:'high'}]}).overall.verdict,'NO_GATE_LOAD');
 assert.equal(analyze(items,{default_tier:'low',rules:[{pattern:'.',tier:'high'},{pattern:'^docs',tier:'low'}]}).overall.human_gated_lines,7);
});
test('deterministic and does not disclose authors', () => {
 const a = analyze(prs,rules); const reversed = structuredClone(prs).reverse(); for(const p of reversed) p.hunks.reverse();
 assert.deepEqual(analyze(reversed,rules),a); assert.doesNotMatch(JSON.stringify(a),/ignored-/);
 const result=cli('--demo'); assert.equal(result.status,0); assert.doesNotMatch(result.stdout,/ignored-/); assert.match(result.stdout,/PR 101:.*docs\/a.md/);
});
test('invalid data and ceiling rejected', () => {
 for(const date of ['nope','2026-02-30T00:00:00Z']) {const p=structuredClone(prs);p[0].merged_at=date;assert.throws(()=>analyze(p,rules),/merged_at/)}
 const p=structuredClone(prs);p[0].hunks[0].lines=-1;assert.throws(()=>analyze(p,rules),/hunk/);
 assert.throws(()=>analyze(prs,{...rules,default_tier:'unknown'}),/tier/);
 for(const ceiling of [-1,1.1,NaN]) assert.throws(()=>analyze(prs,rules,ceiling),/Ceiling/);
 assert.equal(cli('--demo','--ceiling','1.1').status,1); assert.equal(cli('--demo','--ceiling','oops').status,1);
});
test('CLI JSON, help, and specified entry point', () => {
 const r=cli('--demo','--json'); assert.equal(r.status,0); assert.equal(JSON.parse(r.stdout).overall.diluted_lines,295);
 assert.equal(cli('--help').status,0);
 const direct=spawnSync(process.execPath,[dir+'tier-mix.mjs','--prs',dir+'fixtures/merged-prs.json','--json'],{encoding:'utf8'});assert.equal(direct.status,0);assert.deepEqual(JSON.parse(direct.stdout),JSON.parse(r.stdout));
});
