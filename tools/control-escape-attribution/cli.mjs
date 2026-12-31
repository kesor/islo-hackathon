#!/usr/bin/env node
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const names = ['tier_rule','approval_gate','drift_unreviewed','conflict_unreviewed','sampling_gap','rule_gap'];
class Invalid extends Error {}
class GitError extends Error {}
function bad(path, reason) { throw new Invalid(`${path}: ${reason}`); }
function git(repo, ...args) { try { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', stdio:['ignore','pipe','pipe']}); } catch { throw new GitError(`git ${args[0]} failed`); } }
function read(path) { try { return JSON.parse(readFileSync(path,'utf8')); } catch { bad(path, 'cannot read valid JSON'); } }
function obj(x,p) { if (!x || typeof x !== 'object' || Array.isArray(x)) bad(p,'expected object'); }
function arr(x,p) { if (!Array.isArray(x)) bad(p,'expected array'); }
function str(x,p) { if (typeof x !== 'string' || !x.trim()) bad(p,'expected nonempty string'); }
function date(x,p) { str(x,p); if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x) || !Number.isFinite(Date.parse(x))) bad(p,'expected ISO timestamp'); }
function bool(x,p) { if (typeof x !== 'boolean') bad(p,'expected boolean'); }
function tier(x,p) { if (!Number.isInteger(x) || x < 0) bad(p,'expected nonnegative integer tier'); return x; }
function glob(s,p) { str(s,p); if (/[\[\]{}!\\]/.test(s)) bad(p,'unsupported glob rule'); let out='^'; for(let i=0;i<s.length;i++){ let c=s[i]; if(c==='*'){ if(s[i+1]==='*'){i++; if(s[i+1]==='/'){i++;out+='(?:.*/)?';}else out+='.*';} else out+='[^/]*'; } else if(c==='?') out+='[^/]'; else out+=c.replace(/[.+^$()|]/g,'\\$&'); } return new RegExp(out+'$'); }
function validate(controls,policy) {
 arr(controls,'controls'); arr(policy,'policy'); if(!policy.length) bad('policy','must not be empty');
 const rules=policy.map((r,i)=>{const p=`policy[${i}]`; obj(r,p); for(const key of Object.keys(r)) if(!['tier','path_globs'].includes(key) && !/author|login|email/i.test(key)) bad(p+'.'+key,'unknown rule'); tier(r.tier,p+'.tier'); arr(r.path_globs,p+'.path_globs'); if(!r.path_globs.length) bad(p+'.path_globs','must not be empty'); return {tier:r.tier, patterns:r.path_globs.map((g,j)=>glob(g,`${p}.path_globs[${j}]`))};});
 const seen=new Set();
 controls.forEach((c,i)=>{const p=`controls[${i}]`; obj(c,p); if(!Number.isSafeInteger(c.pr)||c.pr<1) bad(p+'.pr','expected positive integer'); if(seen.has(c.pr)) bad(p+'.pr','duplicate'); seen.add(c.pr); str(c.merge_sha,p+'.merge_sha'); if(!/^[a-f0-9]{7,64}$/i.test(c.merge_sha)) bad(p+'.merge_sha','expected commit SHA'); date(c.merged_at,p+'.merged_at'); str(c.release,p+'.release'); tier(c.assigned_tier,p+'.assigned_tier'); if(!rules.some(r=>r.tier===c.assigned_tier)) bad(p+'.assigned_tier','unknown tier'); arr(c.approvals,p+'.approvals'); c.approvals.forEach((a,j)=>{obj(a,`${p}.approvals[${j}]`); str(a.sha,`${p}.approvals[${j}].sha`); if(!/^[a-f0-9]{7,64}$/i.test(a.sha)) bad(`${p}.approvals[${j}].sha`,'expected commit SHA'); date(a.at,`${p}.approvals[${j}].at`); if(Date.parse(a.at)>Date.parse(c.merged_at)) bad(`${p}.approvals[${j}].at`,'after merge');}); bool(c.sampled,p+'.sampled'); arr(c.conflict_resolved_files,p+'.conflict_resolved_files'); c.conflict_resolved_files.forEach((f,j)=>str(f,`${p}.conflict_resolved_files[${j}]`)); bool(c.customer_linked,p+'.customer_linked'); }); return rules;
}
export function analyze({repo, branch, controls, policy, windowDays}) {
 const rules=validate(controls,policy); str(repo,'repo'); str(branch,'branch'); if(windowDays!==undefined && (!Number.isInteger(windowDays)||windowDays<1)) bad('window-days','expected positive integer');
 const log=git(repo,'log','--first-parent','--format=%H%x00%ct%x00%B%x00%x1e',branch).split('\x1e').map(s=>s.trim()).filter(Boolean).map(s=>{const [sha,seconds,...body]=s.split('\0'); return {sha,seconds:Number(seconds),body:body.join('\0')};});
 if(!log.length) bad('branch','empty history'); const commits=new Map(log.map(c=>[c.sha,c]));
 const rows=controls.map((c,i)=>{let full=git(repo,'rev-parse','--verify',`${c.merge_sha}^{commit}`).trim(); if(!commits.has(full)) bad(`controls[${i}].merge_sha`,'not in first-parent history'); return {...c,full};});
 const duplicate=new Set(); for(const c of rows) {if(duplicate.has(c.full)) bad('controls','duplicate merge_sha'); duplicate.add(c.full);}
 const origins=new Set(); for(const c of log) { for(const m of c.body.matchAll(/^Fixes-PR:\s*#?(\d+)\s*$/gim)) { const found=rows.find(r=>r.pr===Number(m[1])); if(found && found.full!==c.sha) origins.add(found.pr); } for(const m of c.body.matchAll(/This reverts commit\s+([a-f0-9]{7,64})\.?/gi)) {const found=rows.find(r=>r.full.startsWith(m[1].toLowerCase())); if(found && found.full!==c.sha) origins.add(found.pr); } }
 const cutoff=windowDays===undefined ? -Infinity : log[0].seconds-windowDays*86400;
 const selected=rows.filter(c=>Date.parse(c.merged_at)/1000>=cutoff).sort((a,b)=>a.pr-b.pr);
 const counts=names.map(control=>({control,exposures:0,escapes:0,escape_rate:null})); const releases=new Map(); const attribution=[]; const low=Math.min(...rules.map(r=>r.tier));
 for(const c of selected) {
  const parent=git(repo,'rev-list','--parents','-n','1',c.full).trim().split(/\s+/)[1]; if(!parent) bad('controls.merge_sha','root commit has no first parent');
  const paths=git(repo,'diff','--name-only','-z',parent,c.full).split('\0').filter(Boolean);
  const matching=paths.map(path=>{const matches=rules.filter(r=>r.patterns.some(re=>re.test(path))); return matches.length ? Math.max(...matches.map(r=>r.tier)) : null;});
  const missing=matching.some(t=>t===null) || !paths.length; const required=matching.filter(t=>t!==null).reduce((a,b)=>Math.max(a,b),low);
  const relevant=c.approvals.filter(a=>a.sha); let drift=false;
  if(relevant.length) { const latest=[...relevant].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0]; const approved=git(repo,'rev-parse','--verify',`${latest.sha}^{commit}`).trim(); drift=git(repo,'diff','--name-only','-z',approved,c.full).length>0; }
  const failure=c.assigned_tier<required ? 0 : relevant.length<c.assigned_tier ? 1 : drift ? 2 : c.conflict_resolved_files.length>0 ? 3 : c.assigned_tier===low && !c.sampled ? 4 : 5;
  const escaped=origins.has(c.pr); counts[1].exposures++; for(let i=0;i<names.length;i++){if(i===1) continue; if(i<=failure && (i!==4 || c.assigned_tier===low)) counts[i].exposures++;} if(escaped) counts[failure].escapes++;
  const rel=releases.get(c.release)||{release:c.release,escapes:0,customer_linked_merges:0,attribution:Object.fromEntries(names.map(n=>[n,0]))}; rel.customer_linked_merges+=Number(c.customer_linked); if(escaped){rel.escapes++;rel.attribution[names[failure]]++;} releases.set(c.release,rel);
  if(escaped) attribution.push({pr:c.pr,release:c.release,control:names[failure],unmatched_paths:missing});
 }
 for(const c of counts) c.escape_rate=c.exposures ? c.escapes/c.exposures : null;
 const stripped=new Set(); function scan(x){if(!x||typeof x!=='object')return; for(const [k,v] of Object.entries(x)){if(/author|login|email/i.test(k)) stripped.add(k); else scan(v);}} scan(controls); scan(policy);
 return {controls:counts,releases:[...releases.values()].sort((a,b)=>a.release.localeCompare(b.release,'en')),attribution,stripped_fields:[...stripped].sort()};
}
function demo() { const dir=mkdtempSync(join(tmpdir(),'escape-demo-')); try { const run=(...a)=>git(dir,...a); run('init','-q'); run('config','user.name','Demo'); run('config','user.email','demo@invalid'); writeFileSync(join(dir,'demo.txt'),'before\n'); run('add','.'); run('commit','-qm','initial'); writeFileSync(join(dir,'demo.txt'),'after\n'); run('commit','-qam','change'); const sha=run('rev-parse','HEAD').trim(); const at=new Date(Number(run('show','-s','--format=%ct','HEAD').trim())*1000).toISOString(); writeFileSync(join(dir,'demo.txt'),'fix\n'); run('commit','-qam','Fixes-PR: 1'); return analyze({repo:dir,branch:'HEAD',controls:[{pr:1,merge_sha:sha,merged_at:at,release:'demo',assigned_tier:0,approvals:[],sampled:false,conflict_resolved_files:[],customer_linked:true}],policy:[{tier:0,path_globs:['**']}]}); } finally {rmSync(dir,{recursive:true,force:true});} }
function main(args) { if(args.includes('--help')) {console.log('Usage: node cli.mjs --repo PATH --branch REF --controls FILE --policy FILE [--window-days N] [--format json|text] [--json] | --demo');return;} let opts={}; for(let i=0;i<args.length;i++){let key=args[i]; if(!key.startsWith('--')) bad('arguments','unexpected argument'); if(['--demo','--json'].includes(key)){if(opts[key])bad(key,'duplicate');opts[key]=true;continue;} if(!['--repo','--branch','--controls','--policy','--window-days','--format'].includes(key)) bad(key,'unknown option'); if(opts[key]!==undefined)bad(key,'duplicate'); if(!args[i+1]||args[i+1].startsWith('--')) bad(key,'missing value'); opts[key]=args[++i];} const format=opts['--json']?'json':(opts['--format']||'json'); if(!['json','text'].includes(format))bad('--format','expected json or text'); let result;if(opts['--demo']) result=demo(); else {for(const k of ['--repo','--branch','--controls','--policy']) if(!opts[k]) bad(k,'required'); const days=opts['--window-days']; if(days!==undefined&&!/^\d+$/.test(days))bad('--window-days','expected positive integer'); result=analyze({repo:opts['--repo'],branch:opts['--branch'],controls:read(opts['--controls']),policy:read(opts['--policy']),windowDays:days===undefined?undefined:Number(days)}); } if(format==='json') console.log(JSON.stringify(result,null,2)); else {for(const c of result.controls) console.log(`${c.control}: ${c.escapes}/${c.exposures} (${c.escape_rate===null?'n/a':(100*c.escape_rate).toFixed(1)+'%'})`); for(const r of result.releases) console.log(`${r.release}: ${r.escapes} escapes, ${r.customer_linked_merges} customer-linked merges`);} }
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {try {main(process.argv.slice(2));} catch(e) {console.error(e instanceof Invalid||e instanceof GitError?e.message:'Unexpected error');process.exitCode=e instanceof GitError?3:2;}}
