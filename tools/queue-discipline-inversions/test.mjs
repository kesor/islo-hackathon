import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import {analyze} from './src/discipline.mjs';
const sample = JSON.parse(readFileSync(new URL('./fixtures/sample.json', import.meta.url)));
const cli = new URL('./cli.mjs', import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding:'utf8'});
const pr = (id, opened, touched, priority='value') => ({id,area:'a',opened_at:`2026-01-01T${opened}:00:00Z`,first_touch_at:touched === null ? null : `2026-01-01T${touched}:00:00Z`,priority});
test('sample and privacy', () => {
 const r = analyze(sample), [p,w] = r.areas;
 assert.deepEqual([p.comparable_pairs,p.inversions,p.justified_inversions,p.unjustified_inversions,p.head_of_line_wait_hours], [3,3,1,2,31]);
 assert.equal(p.verdict,'insufficient-data'); assert.equal(w.verdict,'order-holds'); assert.equal(w.open_waiting,1); assert.equal(w.inversions,0);
 assert.doesNotMatch(JSON.stringify(r), /author|login|assignee|reviewer/i);
});
test('excludes open, non-overlapping, tied arrivals; handles ties and thresholds', () => {
 const prs=[pr(1,'00','04'),pr(2,'01','03'),pr(3,'05','06'),pr(4,'02',null),pr(5,'00','03')];
 const a=analyze({prs},{minPairs:1,breachRate:0}).areas[0];
 assert.equal(a.comparable_pairs,2); assert.equal(a.inversions,1); assert.equal(a.head_of_line_wait_hours,1); assert.equal(a.verdict,'discipline-breach');
 assert.equal(analyze({prs},{minPairs:2,breachRate:0.5}).areas[0].verdict,'order-holds');
 assert.equal(analyze({prs},{minPairs:3,breachRate:0}).areas[0].verdict,'insufficient-data');
});
test('only higher priority service is justified', () => {
 const prs=[pr(1,'00','05','value'),pr(2,'01','04','failure'),pr(3,'02','03','expedite')];
 const a=analyze({prs}).areas[0]; assert.equal(a.justified_inversions,3); assert.equal(a.head_of_line_wait_hours,0);
});
test('validation and command line', () => {
 assert.throws(()=>analyze({prs:[pr(1,'02','01')]}));
 assert.throws(()=>analyze({prs:[]},{breachRate:2}));
 assert.equal(run('--help').status,0); assert.equal(run('--demo').status,0);
 assert.deepEqual(JSON.parse(run('--demo','--json').stdout),analyze(sample));
 assert.equal(run('--demo','--min-pairs','-1').status,2); assert.equal(run('--demo','--breach-rate','2').status,2); assert.equal(run().status,2);
});
test('offline dashboard uses the same analysis', () => {
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const code=html.match(/<script>\s*([\s\S]*?)\nconst sample = /)[1];
 const browserAnalyze=vm.runInNewContext(`${code}\nanalyze`);
 assert.equal(JSON.stringify(browserAnalyze(sample)),JSON.stringify(analyze(sample)));
 assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=/i);
});
