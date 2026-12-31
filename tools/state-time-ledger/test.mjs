import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ledger, intervalsFor } from './lib/ledger.mjs';
const input = JSON.parse(readFileSync(new URL('./fixtures/prs.json', import.meta.url)));
const window = {from:'2026-01-01T00:00:00Z',to:'2026-01-03T00:00:00Z'};
test('state transitions and rework commits', () => {
 const i = intervalsFor(input.prs[0]).intervals;
 assert.deepEqual(i.map(x=>x.state), ['awaiting_first_touch','awaiting_review','awaiting_author','awaiting_review','approved_unmerged']);
 assert.equal((i[1].end-i[1].start)/3600000,2);
 assert.equal(i[3].state,'awaiting_review');
 const postApproval = intervalsFor(input.prs[4]).intervals;
 assert.deepEqual(postApproval.map(x=>x.state), ['awaiting_first_touch','approved_unmerged','awaiting_review','approved_unmerged']);
});
test('fixture throughput, censoring and privacy', () => {
 const r=ledger(input,window);
 assert.deepEqual(r.throughput,{merged:5,customer_linked:4,closed_unmerged:1,open_at_end:2});
 assert.ok(r.states.find(s=>s.name==='draft').edge_hours>0);
 assert.ok(r.states.find(s=>s.name==='awaiting_first_touch').edge_hours>0);
 assert.ok(r.hidden_wip_hours>0);
 assert.doesNotMatch(JSON.stringify(r), /by_author|actor|login|author.id/i);
});
test('complete dwell obeys Little accounting without edge hours', () => {
 const r=ledger({prs:[{created_at:'2026-01-01T01:00:00Z',events:[{at:'2026-01-01T03:00:00Z',type:'closed'}]}]},window);
 const s=r.states.find(s=>s.name==='awaiting_first_touch');
 assert.equal(s.hours,2); assert.equal(s.edge_hours,0); assert.equal(s.littles_gap_hours,0);
});
test('invalid dates and CLI errors', () => {
 assert.throws(()=>ledger({prs:[{created_at:'bad',events:[]}]},window),/timestamp/);
 assert.throws(()=>ledger(input,{...window,from:'2026-02-30T00:00:00Z'}),/timestamp/);
 const cli=new URL('./bin/state-time-ledger.mjs',import.meta.url);
 assert.equal(spawnSync(process.execPath,[cli.pathname]).status,2);
 assert.equal(spawnSync(process.execPath,[cli.pathname,'--demo','--format','json']).status,0);
});
