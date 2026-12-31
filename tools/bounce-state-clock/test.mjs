import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {report,STATES} from './clock.mjs';
const start='2026-01-01T00:00:00Z',end='2026-01-20T00:00:00Z';
const fixture=name=>JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`,import.meta.url)));
const run=(name,bots=[])=>report(fixture(name),start,end,bots);
const cli=(...args)=>spawnSync(process.execPath,[new URL('./cli.mjs',import.meta.url).pathname,...args],{encoding:'utf8'});
test('clean review and author and reviewer bottlenecks',()=>{assert.equal(run('clean-single-round').dwell_days_by_state.AWAITING_AUTHOR,0);let a=run('three-round-author-bound');assert.equal(a.dominant_side,'author');assert.equal(a.bounce_rounds_histogram['3'],1);assert.equal(run('reviewer-bound').dominant_side,'reviewer')});
test('draft intervals pause the clock, including overlapping intervals',()=>{let a=fixture('draft-paused');a[0].draft_intervals.push({start:'2026-01-04T00:00:00Z',end:'2026-01-06T00:00:00Z'});assert.equal(report(a,start,end).dwell_days_by_state.AWAITING_AUTHOR,2)});
test('bot reviews are ignored and no login is exposed',()=>{let r=run('bot-only-reviews',['ci-bot']);assert.equal(r.dwell_days_by_state.AWAITING_FIRST_TOUCH,19);assert.equal(r.loops_closed,0);assert.ok(!JSON.stringify(r).includes('ci-bot'))});
test('same tree push does not release author queue',()=>{let r=run('force-push-same-tree');assert.equal(r.dwell_days_by_state.AWAITING_AUTHOR,2);assert.equal(r.failure_demand_fixup_pushes,1);assert.equal(r.bounce_rounds_histogram['1'],1)});
test('open loops are censored and omitted from closed cycle average',()=>{let r=run('open-loop-censored');assert.equal(r.loops_open_censored,1);assert.equal(r.loops_closed,0);assert.equal(r.closed_loop_cycle_days,0)});
test('Little law identity and reproducible output',()=>{let r=run('three-round-author-bound');for(let s of STATES){let v=r.little_law[s];assert.ok(Math.abs(v.wip-v.throughput_per_day*v.cycle_days)<1e-9)}assert.equal(JSON.stringify(r),JSON.stringify(run('three-round-author-bound')))});
test('window clipping and customer reference extraction',()=>{let f=fixture('reviewer-bound');f[0].customer_key=null;f[0].branch='feature/ABC-42';let r=report(f,'2026-01-05T00:00:00Z','2026-01-10T00:00:00Z');assert.equal(r.dwell_days_by_state.AWAITING_REVIEWER,5);assert.equal(r.customer_linked.pr_count,1);assert.equal(r.loops_open_censored,1)});
test('CLI errors, deterministic JSON, offline HTML output',()=>{let path=new URL('./fixtures/reviewer-bound.json',import.meta.url).pathname;let args=['--input',path,'--window-start',start,'--window-end',end,'--format','json'];let a=cli(...args);assert.equal(a.status,0);assert.equal(a.stdout,cli(...args).stdout);assert.equal(cli('--input',path,'--window-start',end,'--window-end',start).status,3);let bad=fixture('reviewer-bound');bad[0].events[0].type='nonsense';let f=join(mkdtempSync(join(tmpdir(),'bounce-')),'bad.json');writeBad(f,bad);let err=cli('--input',f,'--window-start',start,'--window-end',end);assert.equal(err.status,2);assert.match(err.stderr,/events\[0\]\.type/);let html=join(mkdtempSync(join(tmpdir(),'bounce-')),'report.html');assert.equal(cli(...args,'--html',html).status,0);let contents=readFileSync(html,'utf8');assert.match(contents,/"dominant_side":"reviewer"/);assert.doesNotMatch(contents,/https?:\/\//);});
import {writeFileSync} from 'node:fs';
function writeBad(file,data){writeFileSync(file,JSON.stringify(data))}

test('offline embedded dashboard renders its fixture',async()=>{
 const {runInNewContext}=await import('node:vm');
 let html=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/https?:\/\//);
 class Element {constructor(){this.textContent='';this.style={};this.children=[]} append(c){this.children.push(c)} replaceChildren(){this.children=[]} matches(){return false}}
 let nodes={};let document={getElementById:id=>nodes[id]??=new Element(),createElement:()=>new Element(),addEventListener(){}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document,Number,Math,Object,JSON});
 assert.match(nodes.banner.textContent,/author/);assert.equal(nodes.weeks.children.length,3);
});

test('window end is exclusive for verdicts',()=>{let f=fixture('reviewer-bound');let r=report(f,start,'2026-01-12T00:00:00Z');assert.equal(r.loops_closed,0);assert.equal(r.loops_open_censored,1)});
