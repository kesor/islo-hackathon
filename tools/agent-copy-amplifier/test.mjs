import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {analyze} from './cli.mjs';
const sample=JSON.parse(await readFile(new URL('./fixtures/sample.json',import.meta.url)));
test('sample counts and ranks corrected copies',()=>{
 const r=analyze(sample), any=r.rows.find(x=>x.signature==='any-cast'), sleep=r.rows.find(x=>x.signature==='sleep-retry');
 assert.deepEqual([any.source,any.agent_copies,any.human_copies,any.amplification,any.corrected_agent_copies,any.failure_demand_units],['b2',1,1,2,1,1]);
 assert.deepEqual([sleep.source,sleep.agent_copies,sleep.human_copies,sleep.amplification,sleep.corrected_agent_copies],['a1',1,0,1,1]);
 assert.equal(r.agent_copy_correction_rate,1); assert.equal(r.totals.failure_demand_units,2); assert.equal(r.rows.length,2);
});
test('commit order and duplicate correction records do not change results',()=>{
 const altered=structuredClone(sample); altered.commits.reverse(); altered.corrections.push(altered.corrections[0]); assert.deepEqual(analyze(altered),analyze(sample));
});
test('validates signatures and derives agent kind without outputting names',()=>{
 for(const signature of [{pattern:'x'},{id:'x'}]) assert.throws(()=>analyze({...sample,signatures:[signature]}),/id and pattern/);
 const input=structuredClone(sample); input.commits[2].message='Generated with Claude Code'; input.commits[0].author='Private Person';
 const result=analyze(input); assert.equal(result.totals.agent_copies,2); assert.ok(!JSON.stringify(result).includes('Private Person'));
 assert.equal(analyze({...sample,commits:sample.commits.slice(0,1)}).agent_copy_correction_rate,null);
});
test('CLI JSON, TSV and usage exit status',()=>{
 const cli=new URL('./cli.mjs',import.meta.url).pathname;
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
 assert.equal(JSON.parse(run('--demo','--json').stdout).schema,'agent-copy-amplifier/v1');
 assert.match(run('--demo').stdout,/any-cast\tb2\t1\t1\t2\t1/);
 assert.equal(run('--bad').status,2); assert.equal(run('--help').status,0);
});
