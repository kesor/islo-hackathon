#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const dir = dirname(fileURLToPath(import.meta.url));
const usage = `Gate Rubber-Stamp Audit\nUsage: node cli.mjs --prs FILE --reviews FILE [--postmerge FILE] [--tiers FILE] [--sampling FILE] [--min-n 30] [--stamp-seconds 60] [--stamp-share 0.8] [--format json|md|html] [--out FILE]\n       node cli.mjs --demo [--json] | --help\n`;
function fail(message) { throw new Error(message); }
function rows(path) {
  let data; try { data = readFileSync(path, 'utf8'); } catch (e) { fail(`${path}: ${e.message}`); }
  return data.split(/\r?\n/).flatMap((line, i) => {
    if (!line.trim()) return [];
    try { const v = JSON.parse(line); if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('expected object'); return [{v, where: `${path}:${i + 1}`}]; }
    catch (e) { fail(`${path}:${i + 1}: ${e.message}`); }
  });
}
function need(ok, where, text) { if (!ok) fail(`${where}: ${text}`); }
function id(x) { return (typeof x === 'string' && x.length > 0) || (typeof x === 'number' && Number.isSafeInteger(x)); }
function str(x) { return typeof x === 'string' && x.trim().length > 0; }
function num(x) { return typeof x === 'number' && Number.isFinite(x) && x >= 0; }
function date(x, where, field) { need(str(x) && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x) && Number.isFinite(Date.parse(x)), where, `invalid ${field}`); return Date.parse(x); }
function median(a) { if (!a.length) return null; a.sort((x,y)=>x-y); let m = Math.floor(a.length/2); return a.length % 2 ? a[m] : (a[m-1]+a[m])/2; }
const round = n => n === null ? null : Math.round(n * 1e6) / 1e6;
function build(opts) {
  const prs = new Map(), overrides = new Map(), groups = new Map();
  if (opts.tiers) for (const {v,where} of rows(opts.tiers)) { need(id(v.pr_id) && str(v.risk_tier),where,'expected pr_id and risk_tier'); need(!overrides.has(String(v.pr_id)),where,'duplicate tier mapping'); overrides.set(String(v.pr_id),v.risk_tier); }
  for (const {v,where} of rows(opts.prs)) {
    need(id(v.id),where,'invalid id'); const key = String(v.id); need(!prs.has(key),where,'duplicate PR id');
    const opened = date(v.opened_at,where,'opened_at'), merged = date(v.merged_at,where,'merged_at'); need(merged >= opened,where,'merged_at precedes opened_at');
    need(str(v.author_team) && num(v.changed_lines) && Array.isArray(v.files) && v.files.every(str),where,'invalid author_team, changed_lines or files');
    const tier = overrides.get(key) ?? v.risk_tier; need(str(tier),where,'missing risk_tier');
    prs.set(key,{tier, merged, opened, lines:v.changed_lines});
  }
  need(prs.size > 0,opts.prs,'no PR rows');
  for (const key of overrides.keys()) need(prs.has(key),opts.tiers,`unknown PR id ${key}`);
  for (const p of prs.values()) if (!groups.has(p.tier)) groups.set(p.tier,{approvals:0, stamps:0, changes:0, effort:[], escapes:0});
  for (const {v,where} of rows(opts.reviews)) {
    need(id(v.pr_id) && prs.has(String(v.pr_id)),where,'invalid or unknown pr_id'); const p=prs.get(String(v.pr_id));
    const request=date(v.request_at,where,'request_at'), first=date(v.first_human_action_at,where,'first_human_action_at'), approval=date(v.approval_at,where,'approval_at');
    need(request >= p.opened && request <= first && first <= approval && approval <= p.merged,where,'review timestamps out of order');
    need(Number.isInteger(v.change_request_count) && v.change_request_count >= 0 && Number.isInteger(v.comment_count) && v.comment_count >= 0 && Number.isInteger(v.review_round) && v.review_round >= 1 && str(v.reviewer_team),where,'invalid review counts, round or reviewer_team');
    const g=groups.get(p.tier), seconds=(approval-first)/1000; g.approvals++; if (seconds <= opts.stampSeconds && v.comment_count === 0 && v.change_request_count === 0) g.stamps++; if (v.change_request_count > 0) g.changes++; if (p.lines > 0) g.effort.push(seconds * 100 / p.lines);
  }
  if (opts.postmerge) for (const {v,where} of rows(opts.postmerge)) {
    need(id(v.source_pr_id) && prs.has(String(v.source_pr_id)),where,'invalid or unknown source_pr_id'); need(v.type === 'revert' || v.type === 'hotfix',where,'type must be revert or hotfix');
    const p=prs.get(String(v.source_pr_id)), at=date(v.occurred_at,where,'occurred_at'); need(at >= p.merged,where,'escape precedes merge'); if (at-p.merged <= 14*86400000) groups.get(p.tier).escapes++;
  }
  let sampling = null;
  if (opts.sampling) { let checked=0, disagreements=0; for (const {v,where} of rows(opts.sampling)) { need(id(v.pr_id) && prs.has(String(v.pr_id)) && str(v.risk_tier),where,'invalid sampling pr_id or risk_tier'); checked++; if (prs.get(String(v.pr_id)).tier !== v.risk_tier) disagreements++; } sampling={records:checked,tier_disagreements:disagreements}; }
  const tiers=[...groups.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([tier,g])=>{
    const share=g.approvals ? g.stamps/g.approvals : null;
    const verdict=g.approvals < opts.minN ? 'INSUFFICIENT_EVIDENCE' : share >= opts.stampShare ? (g.escapes ? 'INSUFFICIENT_EVIDENCE' : 'RUBBER_STAMP') : 'CONTROL_WORKING';
    return {tier, approvals:g.approvals, stamp_share:round(share), change_request_rate:round(g.approvals ? g.changes/g.approvals : null), median_effort_seconds_per_100_lines:round(median(g.effort)), effort_approvals:g.effort.length, escapes:g.escapes, verdict};
  });
  return {thresholds:{min_n:opts.minN,stamp_seconds:opts.stampSeconds,stamp_share:opts.stampShare,escape_days:14},tiers,sampling};
}
function markdown(report) {
  const t=report.thresholds; const lines=[`# Gate Rubber-Stamp Audit`,``,`Thresholds: min N ${t.min_n}; stamp seconds ${t.stamp_seconds}; stamp share ${t.stamp_share}; escape window ${t.escape_days} days.`,``,`| Tier | Approvals | Stamp share | Change-request rate | Median seconds / 100 lines | Escapes | Verdict |`,`| --- | ---: | ---: | ---: | ---: | ---: | --- |`];
  const esc = x => String(x ?? '—').replace(/[|\r\n]/g,' ');
  for (const x of report.tiers) lines.push(`| ${esc(x.tier)} | ${x.approvals} | ${esc(x.stamp_share)} | ${esc(x.change_request_rate)} | ${esc(x.median_effort_seconds_per_100_lines)} | ${x.escapes} | ${x.verdict} |`);
  if (report.sampling) lines.push('',`Sampling cross-check: ${report.sampling.records} records; ${report.sampling.tier_disagreements} tier disagreements.`);
  return lines.join('\n')+'\n';
}
try {
  const args=process.argv.slice(2), opts={minN:30,stampSeconds:60,stampShare:0.8,format:'json'}; let demo=false;
  for (let i=0;i<args.length;i++) { const a=args[i]; if (a==='--help') { process.stdout.write(usage); process.exit(0); } if (a==='--demo') { demo=true; continue; } if (a==='--json') {opts.format='json'; continue;} const names={'--prs':'prs','--reviews':'reviews','--postmerge':'postmerge','--tiers':'tiers','--sampling':'sampling','--min-n':'minN','--stamp-seconds':'stampSeconds','--stamp-share':'stampShare','--format':'format','--out':'out'}; need(names[a] && i+1<args.length && !args[i+1].startsWith('--'),'arguments',`unknown or incomplete option ${a}`); opts[names[a]]=args[++i]; }
  if (demo) { opts.prs ??= join(dir,'fixtures','tier_working.jsonl'); opts.reviews ??= join(dir,'fixtures','reviews_working.jsonl'); }
  for (const k of ['minN','stampSeconds','stampShare']) opts[k]=Number(opts[k]);
  need(opts.prs && opts.reviews,'arguments','--prs and --reviews are required'); need(Number.isInteger(opts.minN) && opts.minN>0 && Number.isFinite(opts.stampSeconds) && opts.stampSeconds>=0 && Number.isFinite(opts.stampShare) && opts.stampShare>=0 && opts.stampShare<=1,'arguments','invalid thresholds'); need(['json','md','html'].includes(opts.format),'arguments','invalid format');
  const report=build(opts); let output;
  if (opts.format==='json') output=JSON.stringify(report,null,2)+'\n'; else if (opts.format==='md') output=markdown(report); else { const html=readFileSync(join(dir,'index.html'),'utf8'); output=html.replace('/* REPORT_DATA */ null',`/* REPORT_DATA */ ${JSON.stringify(report).replace(/</g,'\\u003c')}`); }
  if (opts.out) writeFileSync(opts.out,output); else process.stdout.write(output);
  process.exitCode=report.tiers.some(x=>x.verdict==='RUBBER_STAMP') ? 2 : 0;
} catch (e) { process.stderr.write(`${e.message}\n`); process.exitCode=1; }
