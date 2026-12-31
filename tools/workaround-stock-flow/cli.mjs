#!/usr/bin/env node
import {readFileSync, writeFileSync, statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {createDemo} from './fixtures/create-demo.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const week = 7 * 86400000;
class InputError extends Error {}
class GitError extends Error {}
const usage = `Usage: node cli.mjs --repo PATH --signatures FILE --agent-markers FILE [--since DATE] [--until DATE] [--json FILE] [--html FILE] [--overlay-json FILE --crt-map FILE]\n       node cli.mjs --demo [--json FILE] [--html FILE]\n`;
function git(repo, args, encoding = 'utf8') { try { return execFileSync('git', ['-C', repo, ...args], {encoding, maxBuffer: 128*1024*1024, stdio: ['ignore','pipe','pipe']}); } catch { throw new GitError('Unable to read git repository or history'); } }
function read(path) { try { return readFileSync(path); } catch { throw new InputError(`Cannot read ${path}`); } }
function parseJSON(path) { try { return JSON.parse(read(path)); } catch (e) { if (e instanceof InputError) throw e; throw new InputError(`Invalid JSON: ${path}`); } }
function glob(pattern) {
  let s = '^';
  for (let i=0;i<pattern.length;i++) {
    const c=pattern[i];
    if(c==='*' && pattern[i+1]==='*') { i++; if(pattern[i+1]==='/') {i++; s+='(?:.*/)?';} else s+='.*'; }
    else if(c==='*') s+='[^/]*'; else if(c==='?') s+='[^/]'; else s+=c.replace(/[\\^$+?.()|{}\[\]]/g,'\\$&');
  }
  return new RegExp(s+'$');
}
function signatures(path) {
  const bytes=read(path); let data;
  try {data=JSON.parse(bytes);} catch {throw new InputError('Invalid signatures JSON');}
  if (!Array.isArray(data) || !data.length) throw new InputError('Signatures must be a nonempty array');
  const ids=new Set();
  const sigs=data.map((s,i)=>{
    const id=typeof s?.id==='string' ? s.id : `entry ${i+1}`;
    if (!s || !/^[a-zA-Z0-9_-]+$/.test(s.id || '') || ids.has(s.id) || typeof s.label!=='string' || !s.label.trim() || typeof s.pattern!=='string' || !s.pattern || typeof s.file_glob!=='string' || !s.file_glob || !Number.isFinite(s.retire_target_weeks) || s.retire_target_weeks<=0 || (s.agent_share_threshold!==undefined && (!Number.isFinite(s.agent_share_threshold) || s.agent_share_threshold<0 || s.agent_share_threshold>1))) throw new InputError(`Invalid signature: ${id}`);
    ids.add(s.id); let regex; try {regex=new RegExp(s.pattern,'g'); if (regex.test('')) throw Error();} catch {throw new InputError(`Invalid pattern in signature: ${id}`);}
    return {...s, threshold:s.agent_share_threshold ?? 0.5, regex, glob:glob(s.file_glob)};
  });
  return {sigs, hash:createHash('sha256').update(bytes).digest('hex')};
}
function count(s, text) {s.regex.lastIndex=0; return [...text.matchAll(s.regex)].length;}
function dateArg(value, end=false) {if (!value) return null; const d=Date.parse(value); if (!Number.isFinite(d)) throw new InputError(`Invalid date: ${value}`); return d+(end && /^\d{4}-\d\d-\d\d$/.test(value)?86400000-1:0);}
function main() {
  const opts={}; const args=process.argv.slice(2); const allowed=new Set(['repo','signatures','agent-markers','since','until','json','html','overlay-json','crt-map']);
  for(let i=0;i<args.length;i++) {const a=args[i]; if(a==='--help') {process.stdout.write(usage); return;} if(a==='--demo') {opts.demo=true; continue;} const key=a.startsWith('--')?a.slice(2):''; if(!allowed.has(key)||!args[i+1]||args[i+1].startsWith('--')||opts[key]) throw new InputError(`Invalid argument: ${a}`); opts[key]=args[++i];}
  if(opts.demo) {opts.repo=createDemo(); opts.signatures=join(here,'fixtures/signatures.json'); opts['agent-markers']=join(here,'fixtures/agent-markers.json'); opts.since='2024-01-01'; opts.until='2024-01-21';}
  if(!opts.repo||!opts.signatures||!opts['agent-markers']) throw new InputError(usage.trim());
  if(opts['crt-map']&&!opts['overlay-json']) throw new InputError('--crt-map requires --overlay-json');
  const {sigs,hash}=signatures(opts.signatures); const markers=parseJSON(opts['agent-markers']);
  for(const key of ['trailers','branch_prefixes','author_emails']) if(!Array.isArray(markers?.[key])||markers[key].some(v=>typeof v!=='string'||!v.trim())) throw new InputError(`Invalid agent markers: ${key}`);
  const since=dateArg(opts.since), until=dateArg(opts.until,true); if(since!==null&&until!==null&&since>until) throw new InputError('since must not be after until');
  let crtMap=null; if(opts['crt-map']) crtMap=parseJSON(opts['crt-map']);
  const raw=git(opts.repo,['log','--first-parent','--format=%H%x00%cI%x00%ae%x00%B%x00','HEAD']);
  const commits=[]; const re=/([0-9a-f]{40,64})\x00([^\x00]+)\x00([^\x00]+)\x00([\s\S]*?)\x00/g; let m;
  while((m=re.exec(raw))) {const time=Date.parse(m[2]); if((since===null||time>=since)&&(until===null||time<=until)) commits.push({sha:m[1],time,email:m[3],message:m[4]});}
  const end=until??(commits.length?Math.max(...commits.map(c=>c.time)):null); const start=since??(commits.length?Math.min(...commits.map(c=>c.time)):null);
  const duration=start!==null&&end!==null?Math.max((end-start+(opts.until && /^\d{4}-\d\d-\d\d$/.test(opts.until)?1:0))/week,1/7):null;
  const stats=sigs.map(s=>({id:s.id,label:s.label,stock:0,human_inflow:0,agent_inflow:0,value_inflow:0,failure_inflow:0,human_failure_inflow:0,agent_failure_inflow:0,unclassified_inflow:0,outflow:0,last_four_week_inflow:0,last_four_week_outflow:0,last_four_week_agent_inflow:0,retire_target_weeks:s.retire_target_weeks,agent_share_threshold:s.threshold}));
  if(commits.length) {
    const files=git(opts.repo,['ls-tree','-rz','--full-tree','HEAD']);
    for(const item of files.split('\0')) {if(!item)continue; const match=/^\d+ blob [0-9a-f]+\t([\s\S]+)$/.exec(item); if(!match)continue; const path=match[1]; const selected=sigs.map((s,i)=>s.glob.test(path)?i:-1).filter(i=>i>=0); if(!selected.length)continue; const content=git(opts.repo,['show',`HEAD:${path}`],null); if(content.includes(0))continue; for(const i of selected) stats[i].stock+=content.toString('utf8').split('\n').reduce((n,line)=>n+count(sigs[i],line),0);}
  }
  const refs=git(opts.repo,['for-each-ref','--format=%(refname:short)','refs/heads','refs/remotes']).trim().split('\n').filter(Boolean);
  for(const c of commits) {
    const agent=markers.author_emails.some(x=>x.toLowerCase()===c.email.toLowerCase()) || markers.trailers.some(x=>c.message.split(/\r?\n/).some(line=>line.trim().toLowerCase()===x.toLowerCase())) || refs.some(ref=>markers.branch_prefixes.some(prefix=>ref.startsWith(prefix)) && (()=>{try {execFileSync('git',['-C',opts.repo,'merge-base','--is-ancestor',c.sha,ref],{stdio:'ignore'});return true;}catch{return false;}})());
    const failure=/\b(remediat\w*|fix(?:es|ed|ing)?|repair\w*|rework|defect|bug)\b/i.test(c.message.split('\n')[0]);
    const value=/^customer-request:\s*\S/im.test(c.message);
    const patch=git(opts.repo,['show','--first-parent','-m','--format=','--no-ext-diff','--no-renames','--unified=0',c.sha,'--']); let path=null;
    for(const line of patch.split('\n')) {
      if(line.startsWith('diff --git ')) {path=null; continue;}
      if(line.startsWith('+++ ')) {const p=line.slice(4); if(p!=='/dev/null') path=p.startsWith('b/')?p.slice(2):p; continue;}
      if(line.startsWith('--- ')) {const p=line.slice(4); if(p!=='/dev/null') path=p.startsWith('a/')?p.slice(2):p; continue;}
      if(!path||!/^[-+]/.test(line))continue;
      for(let i=0;i<sigs.length;i++) {const s=sigs[i], t=stats[i]; if(!s.glob.test(path))continue; const n=count(s,line.slice(1)); if(!n)continue; const recent=c.time>=(end-4*week); if(line[0]==='+') {t[agent?'agent_inflow':'human_inflow']+=n; t[failure?'failure_inflow':value?'value_inflow':'unclassified_inflow']+=n; if(failure)t[agent?'agent_failure_inflow':'human_failure_inflow']+=n; if(recent){t.last_four_week_inflow+=n;if(agent)t.last_four_week_agent_inflow+=n;}} else {t.outflow+=n;if(recent)t.last_four_week_outflow+=n;}}
    }
  }
  for(const t of stats) {const inflow=t.human_inflow+t.agent_inflow; t.inflow=inflow; t.agent_share=inflow?t.agent_inflow/inflow:null; t.failure_share=inflow?t.failure_inflow/inflow:null; t.residence_weeks=inflow?t.stock/(inflow/duration):null; t.weeks_to_retire=t.outflow?t.stock/(t.outflow/duration):null; const recentShare=t.last_four_week_inflow?t.last_four_week_agent_inflow/t.last_four_week_inflow:0; t.verdict=t.last_four_week_outflow>t.last_four_week_inflow?'draining':t.last_four_week_inflow>t.last_four_week_outflow&&recentShare>=t.agent_share_threshold?'accreting':'stable';}
  const warnings=[]; if(commits.length && statSync(opts.signatures).mtimeMs>Math.min(...commits.map(c=>c.time))) warnings.push('Signature file modification time is later than the earliest window commit; preregistration is not established.');
  const report={preregistration_sha256:hash,window:{since:opts.since??null,until:opts.until??null,duration_weeks:duration},commits:commits.length,warnings,patterns:stats.sort((a,b)=>b.stock-a.stock||a.id.localeCompare(b.id))};
  const json=JSON.stringify(report,null,2)+'\n';
  const html=opts.html?readFileSync(join(here,'index.html'),'utf8').replace('<!-- REPORT_DATA -->',`<script type="application/json" id="embedded-report">${JSON.stringify(report).replace(/</g,'\\u003c')}</script>`):null;
  const overlay=opts['overlay-json']?JSON.stringify({schema_status:'unverified against boxes/model.js',crt_map:crtMap,patterns:stats.map(({id,stock,verdict})=>({id,stock,verdict}))},null,2)+'\n':null;
  if(opts.json)writeFileSync(opts.json,json); if(opts.html)writeFileSync(opts.html,html); if(opts['overlay-json'])writeFileSync(opts['overlay-json'],overlay); if(!opts.json&&!opts.html&&!opts['overlay-json'])process.stdout.write(json);
}
try {main();} catch(e) {console.error(e.message); process.exitCode=e instanceof GitError?3:2;}
