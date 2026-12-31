#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const stop = new Set('the and for that this with from have has had are was were will would should could can not but all any your you our their they them its into use using please must may also only when then than there here how what why where which while after before about more some such each just does did fix add make sure check review code change changes need needs ensure very a an'.split(' '));
export function tokens(s) {
  return [...new Set((s.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, ' ').replace(/https?:\/\/\S+/gi, ' ').toLowerCase().match(/[a-z]{3,}/g) || []).filter(x => !stop.has(x)))].sort();
}
const similarity = (a,b) => { const bs = new Set(b); const n = a.filter(x => bs.has(x)).length; return a.length + b.length - n ? n / (a.length + b.length - n) : 0; };
class ValidationError extends Error {}
function validate(data, type) {
  if (!Array.isArray(data)) throw new ValidationError(`${type}: expected array`);
  return data.map((x,i) => {
    const fail = m => { throw new ValidationError(`${type}[${i}]: ${m}`); };
    if (!x || typeof x !== 'object' || Array.isArray(x)) fail('expected object');
    if (type === 'reviews') {
      if (!(typeof x.pr === 'string' && x.pr.trim()) && !(typeof x.pr === 'number' && Number.isFinite(x.pr))) fail('invalid pr');
      if (typeof x.body !== 'string') fail('invalid body');
      if (x.customer_ref != null && typeof x.customer_ref !== 'string') fail('invalid customer_ref');
    } else for (const key of ['id','path','text']) if (typeof x[key] !== 'string' || (key !== 'text' && !x[key].trim())) fail(`invalid ${key}`);
    const date = type === 'reviews' ? x.created_at : x.merged_at;
    if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(date) || !Number.isFinite(Date.parse(date))) fail('invalid ISO timestamp');
    return type === 'reviews' ? {pr:String(x.pr), date:new Date(date).toISOString(), words:tokens(x.body), customer:!!x.customer_ref?.trim()} : {id:x.id, path:x.path, date:new Date(date).toISOString(), words:tokens(x.text)};
  });
}
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
export function report(reviews, checks, min = .35, checkMin = .25) {
  const rs = validate(reviews,'reviews'); const cs = validate(checks,'checks');
  const customerPRs = new Set(rs.filter(r=>r.customer).map(r=>r.pr));
  rs.sort((a,b)=>cmp(a.date,b.date)||cmp(a.pr,b.pr)||cmp(a.words.join(' '),b.words.join(' ')));
  cs.sort((a,b)=>cmp(a.date,b.date)||cmp(a.id,b.id)||cmp(a.path,b.path));
  const freq = new Map(); for (const c of cs) for (const w of c.words) freq.set(w,(freq.get(w)||0)+1);
  for (const c of cs) c.words = c.words.filter(w=>freq.get(w)/cs.length <= .4);
  const groups=[]; let ignored=0;
  for (const r of rs) {
    if (!r.words.length) { ignored++; continue; }
    let g=groups.find(g=>similarity(g.words,r.words)>=min);
    if (!g) {g={id:`C${String(groups.length+1).padStart(3,'0')}`,words:r.words,items:[]};groups.push(g);} g.items.push(r);
  }
  const classes=groups.map(g=>{
    const match=cs.map(c=>({c,shared:g.words.filter(w=>c.words.includes(w))})).find(({c,shared})=>shared.length>=2 && similarity(g.words,c.words)>=checkMin);
    const repeats=g.items.slice(1); const pre=repeats.filter(r=>!match || r.date<match.c.date); const post=repeats.length-pre.length;
    return {id:g.id,tokens:g.words.slice(0,5),first_seen:g.items[0].date,codification:match?{date:match.c.date,check:match.c.id,path:match.c.path,matched_tokens:match.shared}:null,lag_days:match?(Date.parse(match.c.date)-Date.parse(g.items[0].date))/86400000:null,comment_count:g.items.length,pre_repeats:pre.length,post_repeats:post,bounced_pr_count:new Set(repeats.map(r=>r.pr)).size,customer_linked_repeats:repeats.filter(r=>customerPRs.has(r.pr)).length};
  }).sort((a,b)=>b.pre_repeats-a.pre_repeats||cmp(a.id,b.id));
  const sum=(f)=>classes.reduce((n,c)=>n+f(c),0);
  const inLag=groups.reduce((n,g)=>{const c=classes.find(c=>c.id===g.id);return n+g.items.filter(r=>!c.codification||r.date<c.codification.date).length;},0);
  return {totals:{comments:rs.length,classified_comments:rs.length-ignored,ignored_comments:ignored,repeats:sum(c=>c.pre_repeats+c.post_repeats),pre_repeats:sum(c=>c.pre_repeats),post_repeats:sum(c=>c.post_repeats),uncodified_repeats:sum(c=>c.codification?0:c.pre_repeats),comments_in_lag:inLag,share_comments_in_lag:rs.length?inLag/rs.length:0},classes};
}
function gitChecks(repo,glob) {
  const run=(args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:32*1024*1024});
  const out=[]; let commit,date;
  // Parse records using a sentinel, avoiding line-based assumptions about timestamps.
  const records=run(['log','--diff-filter=A','--format=RECORD%x00%H%x00%cI','--name-only','-z','--',`:(glob)${glob}`]).split('\0');
  for(let i=0;i<records.length;i++) {let s=records[i].replace(/^\n+|\n+$/g,''); if(s==='RECORD'){commit=records[++i];date=records[++i];continue;} if(s && commit) out.push({id:commit,merged_at:date,path:s,text:run(['show',`${commit}:${s}`])});}
  return out;
}
function main() {
  const args=process.argv.slice(2), opt={}; const value=new Set(['--reviews','--checks','--git','--check-glob','--min-jaccard','--check-jaccard','--format','--html']);
  for(let i=0;i<args.length;i++){const a=args[i];if(['--help','--demo','--json'].includes(a)){opt[a]=true;continue;}if(!value.has(a)||i+1>=args.length||args[i+1].startsWith('--'))throw new Error(`bad option: ${a}`);opt[a]=args[++i];}
  if(opt['--help']){console.log('Usage: node cli.mjs --reviews FILE (--checks FILE | --git REPO --check-glob GLOB) [--min-jaccard N] [--check-jaccard N] [--format json|text] [--html FILE]\n       node cli.mjs --demo [--json]');return;}
  if(opt['--demo']){opt['--reviews']=join(dir,'fixtures/reviews.json');opt['--checks']=join(dir,'fixtures/checks.json');}
  if(!opt['--reviews'] || (!!opt['--checks'] === !!opt['--git']) || (!!opt['--git'] !== !!opt['--check-glob']))throw new Error('provide reviews and either checks or git with check-glob');
  const format=opt['--json']?'json':opt['--format']||'json';if(!['json','text'].includes(format))throw new Error('invalid format');
  const number=(key,def)=>{if(opt[key]===undefined)return def;const n=Number(opt[key]);if(!Number.isFinite(n)||n<0||n>1)throw new Error(`invalid ${key}`);return n;};
  const read=p=>JSON.parse(readFileSync(p,'utf8'));const result=report(read(opt['--reviews']),opt['--checks']?read(opt['--checks']):gitChecks(opt['--git'],opt['--check-glob']),number('--min-jaccard',.35),number('--check-jaccard',.25));
  const json=JSON.stringify(result,null,2)+'\n';
  if(opt['--html']) {const template=readFileSync(join(dir,'ui/index.html'),'utf8');writeFileSync(opt['--html'],template.replace('/* EMBED_REPORT */',`window.embeddedReport=${JSON.stringify(result).replace(/</g,'\\u003c')};`));}
  if(format==='json')process.stdout.write(json);else {console.log('Class  Pre  Post  Lag days  Customer repeats  Tokens');for(const c of result.classes)console.log(`${c.id}  ${c.pre_repeats}  ${c.post_repeats}  ${c.lag_days??'uncodified'}  ${c.customer_linked_repeats}  ${c.tokens.join(', ')}`);console.log(`Comments in lag: ${result.totals.comments_in_lag}/${result.totals.comments}`);}
}
if(process.argv[1] && import.meta.url===new URL(`file://${process.argv[1]}`).href) {try{main();}catch(e){console.error(e.message);process.exitCode=e instanceof ValidationError?2:1;}}
