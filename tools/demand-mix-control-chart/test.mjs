import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { analyze, classify, isoWeek, reportHtml } from './core.mjs';
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
const cli = new URL('./cli.mjs',import.meta.url).pathname;
const wrapper = new URL('./mix-chart.mjs',import.meta.url).pathname;
test('classifies demand and customer outcome independently', () => {
  for (const c of [{subject:'Revert "change"'}, {subject:'feature',body:'This reverts commit abc'}, {subject:'fix(scope): repair'}, {subject:'fix typo'}]) assert.equal(classify(c).demand,'failure');
  assert.deepEqual(classify({subject:'prefix fix later',body:'Customer-Outcome: faster checkout'}),{demand:'value',outcomeLinked:true});
  assert.deepEqual(classify({subject:'fix: repair',body:'Customer-Outcome: yes'}),{demand:'failure',outcomeLinked:true});
});
test('weeks follow UTC across year and offset boundaries', () => {
  assert.equal(isoWeek('2026-01-04'),'2025-12-29');
  assert.equal(isoWeek('2026-01-05T00:30:00+02:00'),'2025-12-29');
});
test('fixture verdicts and baseline guards', () => {
  const shift=fixture('shift-after-check');
  assert.equal(analyze(shift,'2026-04-27').verdict,'shift_detected');
  assert.equal(analyze(fixture('stable-noise'),'2026-04-27').verdict,'no_detectable_shift');
  assert.equal(analyze(fixture('thin-baseline'),'2026-01-26').verdict,'insufficient_baseline');
  assert.equal(analyze(shift,'2026-12-21').verdict,'too_early');
  assert.equal(analyze(shift.map(c=>({...c,subject:'fix: all'})),'2026-04-27').verdict,'baseline_unstable');
  assert.throws(()=>analyze(shift)); assert.throws(()=>analyze(shift,'2026-02-30'));
});
test('eight consecutive weeks signal, gaps break runs and change week is excluded when partial', () => {
  const records=[]; for(let w=0;w<24;w++){let date=new Date(Date.UTC(2026,0,5+w*7)).toISOString(); for(let i=0;i<100;i++) records.push({date,subject:i<(w<16?20:25)?'fix: x':'feat: x'});}
  assert.equal(analyze(records,'2026-04-27').verdict,'shift_detected');
  assert.equal(analyze(records.filter(c=>!c.date.startsWith('2026-05-18')),'2026-04-27').verdict,'too_early');
  assert.equal(analyze(records,'2026-04-29').weeks.find(w=>w.week==='2026-04-27').period,'transition');
});
test('HTML reports aggregate data without private history fields', () => {
  const records=fixture('shift-after-check'); records[0].author='Secret Name'; records[0].sha='secret-sha';
  const html=reportHtml(analyze(records,'2026-04-27'));
  assert.match(html,/Verdict: shift_detected/); assert.match(html,/<svg/); assert.doesNotMatch(html,/Secret Name|secret-sha/);
});
test('CLI, compatibility entry point, error status, HTML, and actual git history', () => {
  assert.match(execFileSync('node',[cli,'--demo'],{encoding:'utf8'}),/^shift_detected:/);
  assert.equal(JSON.parse(execFileSync('node',[wrapper,'--demo','--json'],{encoding:'utf8'})).verdict,'shift_detected');
  assert.equal(spawnSync('node',[cli,'--demo','--change','2026-02-30']).status,2);
  assert.equal(spawnSync('node',[cli,'--history','missing.json']).status,2);
  const dir=mkdtempSync(join(tmpdir(),'demand-chart-')); execFileSync('git',['init','-q',dir]);
  writeFileSync(join(dir,'a'),'a'); execFileSync('git',['-C',dir,'add','a']);
  execFileSync('git',['-C',dir,'-c','user.name=Private Name','-c','user.email=p@example.org','commit','-qm','fix: repair']);
  const output=JSON.parse(execFileSync('node',[cli,'--git',dir,'--change','2026-04-27','--json','--html',join(dir,'report.html')],{encoding:'utf8'}));
  assert.equal(output.weeks[0].failure,1); assert.doesNotMatch(readFileSync(join(dir,'report.html'),'utf8'),/Private Name/);
});
