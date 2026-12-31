#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const die = (message, code = 2) => { console.error(message); process.exit(code); };
const usage = `Usage: node cli.mjs [--demo | --repo PATH | --log FILE] [--tags GLOB] [--ci FILE] [--tokens FILE] [--rates FILE] [--revenue FILE] [--since ISO] [--until ISO] [--format json|md|html] [--out FILE] [--json] [--help]`;
const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw Error(`${file}: ${e.message}`); } };
const fail = (file, field, detail = 'invalid or missing') => { throw Error(`${file}: ${field}: ${detail}`); };
const arr = (v, f, field) => { if (!Array.isArray(v)) fail(f, field, 'expected array'); return v; };
const str = (v, f, field) => { if (typeof v !== 'string' || !v.trim()) fail(f, field, 'expected nonempty string'); return v; };
const num = (v, f, field) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) fail(f, field, 'expected nonnegative number'); return v; };
const date = (v, f, field) => { str(v, f, field); const n = Date.parse(v); if (!Number.isFinite(n) || !/^\d{4}-\d\d-\d\dT/.test(v)) fail(f, field, 'expected ISO timestamp'); return n; };
const round = n => n == null ? null : Math.round((n + Number.EPSILON) * 10000) / 10000;
const median = a => { a = a.filter(x => x != null).sort((x,y) => x-y); return a.length ? round(a.length % 2 ? a[(a.length-1)/2] : (a[a.length/2-1]+a[a.length/2])/2) : null; };
const trend = a => { a = a.filter(x => x != null); return a.length < 2 ? null : round(a.at(-1)-a[0]); };
const ids = text => [...text.matchAll(/^(?:Customer(?:-Request)?|Request|Hypothesis):\s*([^\s,;]+)/gim)].map(m => m[1]);
const matches = (text, id) => { const escaped=id.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'); return new RegExp('(^|[^A-Za-z0-9_-])' + escaped + '(?=$|[^A-Za-z0-9_-])').test(text); };
const glob = s => new RegExp('^' + s.split('*').map(x => x.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('.*') + '$');
function git(repo, ...args) { try { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', stdio:['ignore','pipe','pipe']}); } catch(e) { throw Error(`${repo}: git ${args[0]}: ${e.stderr?.toString().trim() || e.message}`); } }
function gitLog(repo, pattern) {
  const tags = git(repo,'tag','-l',pattern).trim().split('\n').filter(Boolean).filter(tag => git(repo,'cat-file','-t',`refs/tags/${tag}`).trim() === 'tag').map(tag => ({tag, at:git(repo,'log','-1','--format=%cI',tag).trim(), oid:git(repo,'rev-list','-n','1',tag).trim()})).sort((a,b) => Date.parse(a.at)-Date.parse(b.at) || a.tag.localeCompare(b.tag));
  return { releases: tags.map((t,i) => {
    const range = i ? `${tags[i-1].oid}..${t.oid}` : t.oid;
    const raw = git(repo,'log','--first-parent','--format=%H%x00%cI%x00%P%x00%B%x00%x1e',range);
    const changes = raw.split('\x1e').filter(x=>x.trim()).map(x=>{const [id,at,parents,message]=x.trim().split('\x00'); return {id,at,subject:message.split('\n')[0],message,merged:parents.trim().split(/\s+/).length > 1};});
    let changelog=''; try { changelog=git(repo,'show',`${t.tag}:CHANGELOG.md`); } catch {}
    return {tag:t.tag,at:t.at,changelog,changes};
  })};
}
function calculate(data, paths, options) {
 const releases = arr(data.releases, paths.log, 'releases');
 let last = -Infinity;
 const selected = [];
 for (const [i,r] of releases.entries()) {
  const p = `releases[${i}]`; str(r.tag,paths.log,`${p}.tag`); const at = date(r.at,paths.log,`${p}.at`); if (at <= last) fail(paths.log,`${p}.at`,'release dates must be strictly increasing');
  if (typeof r.changelog !== 'string') fail(paths.log,`${p}.changelog`,'expected string');
  arr(r.changes,paths.log,`${p}.changes`).forEach((c,j) => { const q=`${p}.changes[${j}]`; str(c.id,paths.log,`${q}.id`); date(c.at,paths.log,`${q}.at`); str(c.subject,paths.log,`${q}.subject`); if(typeof c.message !== 'string') fail(paths.log,`${q}.message`,'expected string'); if(typeof c.merged !== 'boolean') fail(paths.log,`${q}.merged`,'expected boolean'); });
  const start=last; last=at; if (glob(options.tags).test(r.tag) && (!options.since || at>=options.since) && (!options.until || at<=options.until)) selected.push({r,start,at});
 }
 if (!selected.length) { const e=Error('No release windows'); e.code=3; throw e; }
 const ci = paths.ci ? arr(read(paths.ci),paths.ci,'root') : null;
 ci?.forEach((c,i)=>{const p=`[${i}]`; for(const k of ['id','ref','trigger_commit','status']) str(c[k],paths.ci,`${p}.${k}`); date(c.started_at,paths.ci,`${p}.started_at`); num(c.duration_seconds,paths.ci,`${p}.duration_seconds`); num(c.billed_minutes,paths.ci,`${p}.billed_minutes`);});
 const tokens = paths.tokens ? arr(read(paths.tokens),paths.tokens,'root') : [];
 tokens.forEach((t,i)=>{ const p=`[${i}]`; const a=date(t.period_start,paths.tokens,`${p}.period_start`), b=date(t.period_end,paths.tokens,`${p}.period_end`); if(b<=a) fail(paths.tokens,`${p}.period_end`,'must follow period_start'); num(t.usd,paths.tokens,`${p}.usd`); });
 const rates = paths.rates ? read(paths.rates) : {}; if (!rates || Array.isArray(rates) || typeof rates !== 'object') fail(paths.rates,'root','expected object');
 if(rates.default_usd_per_ci_minute !== undefined) num(rates.default_usd_per_ci_minute,paths.rates,'default_usd_per_ci_minute');
 if(rates.usd_per_ci_minute !== undefined && (typeof rates.usd_per_ci_minute !== 'object' || !rates.usd_per_ci_minute || Array.isArray(rates.usd_per_ci_minute))) fail(paths.rates,'usd_per_ci_minute','expected object of ref rates');
 for(const [k,v] of Object.entries(rates.usd_per_ci_minute || {})) num(v,paths.rates,`usd_per_ci_minute.${k}`);
 const revenue = paths.revenue ? read(paths.revenue) : null; if(revenue && (typeof revenue !== 'object' || Array.isArray(revenue))) fail(paths.revenue,'root','expected ID-to-USD object'); for(const [k,v] of Object.entries(revenue || {})) num(v,paths.revenue,k);
 const notes = new Set(); if(!ci) notes.add('CI data absent; operating expense and yield are unknown.'); if(!paths.tokens) notes.add('Token spend absent; operating expense excludes agent spend.');
 let allMerge=0, allUnlinked=0;
 const result = selected.map(({r,start,at})=>{
  const linked=[], unlinked=[], reverts=[], repair = new Set();
  const valueChanges = r.changes.filter(c=>c.merged && ids(c.message).some(id=>matches(r.changelog,id)));
  for(const c of r.changes){
   const isRevert=/^revert\b/i.test(c.subject); if(isRevert) reverts.push(c.id);
   const isRepair=/^repairs:\s*\S/im.test(c.message) || (/^(?:revert|fix|hotfix)\b/i.test(c.subject) && (isRevert || valueChanges.length>0));
   if(isRepair) repair.add(c.id);
   if(c.merged) { const found=ids(c.message).filter(id=>matches(r.changelog,id)); if(found.length && !isRevert) linked.push({change:c.id,ids:[...new Set(found)]}); else unlinked.push(c.id); }
  }
  allMerge += linked.length + unlinked.length; allUnlinked += unlinked.length;
  let ciCost=0, repairCost=0, unknownRate=false;
  for(const run of ci || []) { const when=Date.parse(run.started_at); if(when<=start || when>at) continue; const rate=rates.usd_per_ci_minute?.[run.ref] ?? rates.default_usd_per_ci_minute; if(rate===undefined){unknownRate=true; continue;} const cost=run.billed_minutes*rate; ciCost+=cost; if(repair.has(run.trigger_commit)) repairCost+=cost; }
  let tokenCost=0; for(const t of tokens){const a=Date.parse(t.period_start), b=Date.parse(t.period_end); tokenCost += t.usd * Math.max(0,Math.min(b,at)-Math.max(a,start))/(b-a);}
  if(unknownRate) notes.add('CI rate missing for one or more runs; affected release expense is unknown.');
  if(paths.tokens) notes.add('Token spend is allocated by time overlap; repair token spend is unavailable and excluded from repair expense.');
  const total=ci && !unknownRate ? round(ciCost+tokenCost) : null, repairUsd=ci && !unknownRate ? round(repairCost) : null;
  const rev = revenue ? linked.reduce((s,item)=>s+item.ids.reduce((a,id)=>a+(revenue[id] ?? 0),0),0) : null;
  if(revenue && linked.some(item=>item.ids.some(id=>revenue[id]===undefined))) notes.add('Revenue is missing for some linked IDs; revenue yield treats them as zero.');
  return {tag:r.tag,window_start:Number.isFinite(start)?new Date(start).toISOString():null,window_end:new Date(at).toISOString(),linked_items:linked,unlinked_merges:unlinked,reverts,oe_usd:total,repair_oe_usd:repairUsd,repair_share:total>0?round(repairUsd/total):null,items_per_kusd:total>0?round(linked.length*1000/total):null,revenue_usd:rev===null?null:round(rev),revenue_yield:total>0 && rev!==null?round(rev/total):null};
 });
 return {schema_version:1,releases:result,summary:{median_items_per_kusd:median(result.map(x=>x.items_per_kusd)),yield_trend:trend(result.map(x=>x.items_per_kusd)),unlinked_share:allMerge?round(allUnlinked/allMerge):null,repair_trend:trend(result.map(x=>x.repair_share)),data_quality_notes:[...notes]}};
}
function markdown(report) { return ['# Throughput-Dollar Yield','','| Release | Linked value | Unlinked | Reverts | OE USD | Repair USD | Repair share | Items / kUSD |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',...report.releases.map(r=>`| ${r.tag.replaceAll('|','\\|')} | ${r.linked_items.length} | ${r.unlinked_merges.length} | ${r.reverts.length} | ${r.oe_usd ?? '—'} | ${r.repair_oe_usd ?? '—'} | ${r.repair_share ?? '—'} | ${r.items_per_kusd ?? '—'} |`),'',...report.summary.data_quality_notes.map(n=>`- ${n}`)].join('\n')+'\n'; }
function main() {
 const args=process.argv.slice(2), opts={tags:'v*',format:'json'}, paths={};
 const valued=new Set(['repo','log','tags','ci','tokens','rates','revenue','since','until','format','out']);
 for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--help'){console.log(usage);return;} if(a==='--demo'){opts.demo=true;continue;} if(a==='--json'){opts.format='json';continue;} if(!a.startsWith('--') || !valued.has(a.slice(2)) || !args[i+1] || args[i+1].startsWith('--')) throw Error(`Unknown option or missing value: ${a}\n${usage}`); const k=a.slice(2),v=args[++i]; if(['repo','log','ci','tokens','rates','revenue'].includes(k)) paths[k]=v; else opts[k]=v; }
 if(opts.demo){if(paths.repo||paths.log) throw Error('--demo cannot be combined with --repo or --log'); for(const k of ['log','ci','tokens','rates','revenue']) paths[k] ||= join(root,'fixtures',`${k}.json`);}
 if(!!paths.repo===!!paths.log) throw Error(`Choose exactly one of --repo, --log, or --demo.\n${usage}`);
 if(!['json','md','html'].includes(opts.format)) throw Error('--format: expected json, md, or html');
 if(opts.since) opts.since=date(opts.since,'command line','--since'); if(opts.until) opts.until=date(opts.until,'command line','--until'); if(opts.since && opts.until && opts.since>opts.until) throw Error('--since must not follow --until');
 const data=paths.repo ? gitLog(paths.repo,opts.tags) : read(paths.log); if(paths.repo) paths.log=paths.repo;
 const report=calculate(data,paths,opts); let output=JSON.stringify(report,null,2)+'\n'; if(opts.format==='md') output=markdown(report); if(opts.format==='html') {const escaped=markdown(report).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); output=`<!doctype html><meta charset="utf-8"><title>Throughput-Dollar Yield</title><pre>${escaped}</pre>\n`;}
 if(opts.out) writeFileSync(opts.out,output); else process.stdout.write(output);
}
try { main(); } catch(e) { die(e.message,e.code===3?3:2); }
