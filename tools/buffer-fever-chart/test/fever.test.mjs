import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import {analyze, InputError, EmptyWindowError} from '../src/fever.mjs';
const root = new URL('../', import.meta.url);
const fixture = name => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, root)));
const cli = (...args) => spawnSync(process.execPath, [new URL('../cli.mjs', import.meta.url).pathname, ...args], {encoding:'utf8'});
const path = name => new URL(`fixtures/${name}.json`, root).pathname;
const mkItem = (id, released, hours, ref = null, shipped = null) => { const r=Date.parse(released), review=r+hours*3600000; return {id,released_at:new Date(r).toISOString(),reached_review_at:new Date(review).toISOString(),merged_at:new Date(review).toISOString(),shipped_at:shipped,changelog_ref:ref}; };

test('steady flow is green; batch spiral holds starts', () => {
  const steady = analyze(fixture('steady-flow'));
  assert.ok(steady.items_penetration.every(i => i.zone === 'green'));
  assert.ok(steady.windows.every(w => w.red_share === 0));
  assert.equal(steady.recommendation, 'release_one_permit');
  const batch = analyze(fixture('batch-spiral'));
  assert.ok(batch.windows.slice(-2).every(w => w.red_share >= .33));
  assert.equal(batch.recommendation, 'hold_starts');
});
test('offset, thresholds, and p80 denominator', () => {
  const items=[mkItem('zero','2026-01-01T00:00:00Z',1), mkItem('one','2026-01-02T00:00:00Z',12), mkItem('edge','2026-01-03T00:00:00Z',4)];
  const r=analyze(items,{bufferHours:9,plannedOffsetHours:3});
  assert.deepEqual(r.items_penetration.map(({id,penetration,zone}) => [id,penetration,zone]),[['edge',1/9,'green'],['one',1,'red'],['zero',0,'green']]);
  assert.equal(analyze(items).buffer_hours,12);
  assert.equal(analyze([mkItem('a','2026-01-01T00:00:00Z',1)],{bufferHours:3}).items_penetration[0].zone,'green');
  assert.equal(analyze([mkItem('a','2026-01-01T00:00:00Z',2)],{bufferHours:3}).items_penetration[0].zone,'yellow');
});
test('value share uses linked items; shipped entries use shipment windows and deduplicate references', () => {
  const r=analyze(fixture('value-leak'),{bufferHours:10});
  assert.equal(r.windows[0].red_share, 2/3);
  assert.equal(r.windows[0].value_red_share, 1/2);
  const list=[mkItem('a','2026-01-01T00:00:00Z',8,'entry','2026-01-16T00:00:00Z'),mkItem('b','2026-01-02T00:00:00Z',8,'entry','2026-01-16T00:00:00Z')];
  const delayed=analyze(list,{bufferHours:10});
  assert.equal(delayed.windows[0].shipped_value_from_red,0);
  assert.equal(delayed.windows[1].shipped_value_from_red,1);
  assert.equal(delayed.windows[1].red_share,null);
  assert.equal(delayed.recommendation,'hold_steady');
});
test('invalid inputs and empty windows have distinct CLI exit codes', () => {
  assert.throws(() => analyze([]), EmptyWindowError);
  assert.throws(() => analyze([{id:'bad',reached_review_at:'2026-01-01T00:00:00Z'}]), InputError);
  assert.throws(() => analyze(fixture('batch-spiral'),{bufferHours:0}), InputError);
  assert.throws(() => analyze([mkItem('x','2026-01-02T00:00:00Z',0),mkItem('x','2026-01-02T00:00:00Z',0)]), InputError);
  assert.equal(cli(path('empty-window')).status,2);
  const dir=mkdtempSync(join(tmpdir(),'fever-test-'));
  try { const file=join(dir,'bad.json'); const bad=JSON.stringify([{id:'x',reached_review_at:'2026-01-01T00:00:00Z'}]); writeFileSync(file,bad); assert.equal(cli(file).status,1); } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('CLI is deterministic, private, and supports both entry points', () => {
  const a=cli(path('batch-spiral'),'--json'); const b=cli(path('batch-spiral'),'--format','json');
  assert.equal(a.status,0); assert.equal(a.stdout,b.stdout);
  assert.equal(cli('--demo').status,0); assert.equal(cli('--help').status,0);
  const entry=spawnSync(process.execPath,[new URL('../bin/fever.mjs',import.meta.url).pathname,path('batch-spiral'),'--format','json'],{encoding:'utf8'});
  assert.equal(entry.stdout,a.stdout);
  const obj=JSON.parse(a.stdout);
  assert.doesNotMatch(JSON.stringify(obj), /"(?:author|reviewer|login|assignee)"\s*:/i);
});
function browser(html) {
  class Element {
    constructor(){this.children=[];this.listeners={};this.value='';this.hidden=false;this.files=[];this.textContent='';}
    setAttribute(){} append(...x){this.children.push(...x)} replaceChildren(...x){this.children=x} addEventListener(name,fn){this.listeners[name]=fn}
  }
  const elements=Object.fromEntries(['file','buffer','offset','days','sample','error','results','chart-section','table-section','recommendation','rule','buffer-label','rows','chart'].map(x=>[x,new Element()]));
  elements.offset.value='0'; elements.days.value='14';
  const document={getElementById:id=>elements[id],createElement:()=>new Element(),createElementNS:()=>new Element()};
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script,{document,console});
  return elements;
}
test('standalone UI calculates the same shares as CLI and HTML export embeds only sanitized data', async () => {
  const html=readFileSync(new URL('../ui/index.html',import.meta.url),'utf8');
  assert.equal(html,readFileSync(new URL('../index.html',import.meta.url),'utf8'));
  const el=browser(html);
  el.file.files=[{text:async()=>JSON.stringify(fixture('batch-spiral'))}];
  await el.file.listeners.change({target:el.file});
  const report=JSON.parse(cli(path('batch-spiral'),'--json').stdout);
  assert.deepEqual(el.rows.children.map(row=>row.children[4].textContent),report.windows.map(w => (100*w.red_share).toFixed(1)+'%'));
  assert.equal(el.recommendation.textContent,'hold starts');
  const dir=mkdtempSync(join(tmpdir(),'fever-html-'));
  try {
    const out=join(dir,'report.html'); const result=cli(path('batch-spiral'),'--json','--html',out); assert.equal(result.status,0);
    const exported=readFileSync(out,'utf8'); const embedded=browser(exported);
    assert.deepEqual(embedded.rows.children.map(row=>row.children[4].textContent),report.windows.map(w=>(100*w.red_share).toFixed(1)+'%'));
    assert.doesNotMatch(exported,/"(?:author|reviewer|login|assignee)"\s*:/i);
    const malicious=fixture('batch-spiral'); malicious[0].id='</script><script>throw 1</script>'; malicious[0].author={login:'private'};
    const input=join(dir,'input.json'); writeFileSync(input,JSON.stringify(malicious));
    assert.equal(cli(input,'--html',out).status,0);
    const safe=readFileSync(out,'utf8'); assert.doesNotMatch(safe,/private|<\/script><script>throw/); assert.doesNotThrow(()=>browser(safe));
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('source and UI are offline and shared logic is current', () => {
  const html=readFileSync(new URL('../ui/index.html',import.meta.url),'utf8');
  const source=readFileSync(new URL('../src/fever.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
  assert.ok(html.includes('// BEGIN SHARED ANALYSIS\n'+source+'// END SHARED ANALYSIS'));
  for (const f of ['src/fever.mjs','cli.mjs','ui/index.html']) assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/\b(?:fetch\s*\(|XMLHttpRequest|https?:\/\/)/);
});
