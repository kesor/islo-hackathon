#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs (--repo DIR | --git-log FILE | --demo) [--changelog FILE] [--version VERSION] [--from REF --to REF] [--min-claim-yield 0..1] [--max-invisible-share 0..1] [--paths N] [--json [FILE]] [--html FILE]\nOffline log: one JSON object per line with hash, subject, paths (array of strings).\n`;
const read = p => readFileSync(p, 'utf8');
function args(argv) {
  const o = {}; const flags = new Set(['demo','help']); const optional = new Set(['json']);
  const values = new Set(['repo','git-log','changelog','version','from','to','min-claim-yield','max-invisible-share','html','paths']);
  for (let i=0;i<argv.length;i++) {
    const key = argv[i].startsWith('--') ? argv[i].slice(2) : '';
    if (flags.has(key)) o[key]=true;
    else if (optional.has(key)) o[key]=argv[i+1] && !argv[i+1].startsWith('--') ? argv[++i] : true;
    else if (values.has(key) && argv[i+1] && !argv[i+1].startsWith('--')) o[key]=argv[++i];
    else throw Error(`Unknown or incomplete option: ${argv[i]}`);
  }
  return o;
}
function commitsFromLog(text) {
  const out=[]; const ids=new Set();
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    let c; try { c=JSON.parse(line); } catch { throw Error(`Malformed git log line ${i+1}: expected JSON object`); }
    if (!c || typeof c.hash!=='string' || !/^[a-fA-F0-9]{4,64}$/.test(c.hash) || typeof c.subject!=='string' || !c.subject.trim() || !Array.isArray(c.paths) || c.paths.some(p=>typeof p!=='string' || !p || /[\r\n]/.test(p)) || ids.has(c.hash)) throw Error(`Malformed git log line ${i+1}: invalid or duplicate commit`);
    ids.add(c.hash); out.push({hash:c.hash,subject:c.subject,paths:[...new Set(c.paths)].sort()});
  }
  return out;
}
function gitCommits(o) {
  const git = (...a)=>execFileSync('git',['-C',o.repo,...a],{encoding:'utf8',maxBuffer:50*1024*1024});
  const rev = o.from ? `${o.from}..${o.to || 'HEAD'}` : (o.to || 'HEAD');
  if (rev.startsWith('-')) throw Error('Invalid revision');
  const hashes=git('rev-list','--no-merges',rev,'--').trim().split('\n').filter(Boolean);
  return hashes.map(hash=>({hash,subject:git('show','-s','--format=%s',hash).trim(),paths:git('diff-tree','--root','--no-commit-id','--name-only','-r',hash,'--').split('\n').filter(Boolean).sort()}));
}
function claimsFromChangelog(text, version) {
  const lines=text.split(/\r?\n/); const headings=[];
  for (let i=0;i<lines.length;i++) { const m=lines[i].match(/^##\s+\[?([^\]\s]+)\]?(?:\s|$)/); if(m) headings.push({version:m[1],line:i}); }
  const h=version ? headings.find(x=>x.version===version) : headings.find(x=>x.version.toLowerCase()!=='unreleased');
  if (!h) throw Error(version ? `Version not found: ${version}` : 'No release heading found');
  const end=headings.find(x=>x.line>h.line)?.line ?? lines.length; const claims=[];
  for(let i=h.line+1;i<end;i++) {
    const line=lines[i]; const m=line.match(/^\s*[-*+]\s+(.+?)\s*$/);
    if(m) claims.push({line:i+1,text:m[1]});
    else if(line.trim() && !/^\s*###\s+\S/.test(line) && !/^\s*<!--.*-->\s*$/.test(line)) throw Error(`Malformed changelog line ${i+1}: expected section heading or bullet`);
  }
  return {version:h.version,claims};
}
const refs = s => new Set([...s.matchAll(/#(\d+)\b/g)].map(m=>m[1]));
const tokens = s => new Set(s.toLowerCase().replace(/#\d+\b/g,' ').replace(/\b(?:feat|fix)(?:\([^)]*\))?!?:/g,' ').match(/[a-z0-9]+/g) || []);
function score(a,b) { const x=tokens(a),y=tokens(b); let n=0; for(const t of x) if(y.has(t)) n++; return x.size+y.size-n ? n/(x.size+y.size-n) : 0; }
export function reconcile(changelog, commits, options={}) {
  const {version,claims}=claimsFromChangelog(changelog, options.version);
  const min=options.min ?? 0.9, max=options.max ?? 0.2, depth=options.depth ?? 1;
  const values=[], excluded=[], unknown=[];
  for(const c of commits) { const m=c.subject.match(/^([a-zA-Z]+)(?:\([^)]*\))?!?:\s*\S/); (m ? (/^(feat|fix)$/i.test(m[1]) ? values : excluded) : unknown).push(c); }
  values.sort((a,b)=>a.hash.localeCompare(b.hash));
  const edges=[];
  for(const [i,claim] of claims.entries()) for(const [j,c] of values.entries()) {
    const a=refs(claim.text),b=refs(c.subject); const explicit=[...a].some(x=>b.has(x)); const overlap=score(claim.text,c.subject);
    if(explicit || overlap>=0.5) edges.push({i,j,explicit,overlap});
  }
  edges.sort((a,b)=>Number(b.explicit)-Number(a.explicit) || b.overlap-a.overlap || claims[a.i].line-claims[b.i].line || values[a.j].hash.localeCompare(values[b.j].hash));
  const matchedClaims=new Map(), matchedCommits=new Set();
  for(const e of edges) if(!matchedClaims.has(e.i) && !matchedCommits.has(e.j)) { matchedClaims.set(e.i,e); matchedCommits.add(e.j); }
  const receipts=claims.map((c,i)=>{const e=matchedClaims.get(i); return {...c,status:e?'traced':'phantom',...(e?{commit:values[e.j].hash,match:e.explicit?'reference':'tokens',score:e.overlap}: {})};});
  const invisible=values.filter((_,i)=>!matchedCommits.has(i)); const groups=new Map();
  for(const c of invisible) for(const p of new Set(c.paths.length ? c.paths.map(p=>p.split('/').slice(0,depth).join('/')) : ['(no paths)'])) groups.set(p,(groups.get(p)||0)+1);
  const byPath=[...groups].map(([path,count])=>({path,count})).sort((a,b)=>b.count-a.count || a.path.localeCompare(b.path));
  const yieldValue=claims.length ? matchedClaims.size/claims.length : null, invisibleShare=values.length ? invisible.length/values.length : 0;
  const verdict=!claims.length?'NO_CLAIMS':yieldValue<min || invisibleShare>max ? 'UNTRACED_VALUE':'CLEAR';
  return {version,verdict,thresholds:{minClaimYield:min,maxInvisibleShare:max},stats:{claims:claims.length,traced:matchedClaims.size,phantom:claims.length-matchedClaims.size,claimYield:yieldValue,valueCommits:values.length,invisible:invisible.length,invisibleShare,excluded:excluded.length,unknown:unknown.length},claims:receipts,invisible, invisibleByPath:byPath,excluded:excluded.sort((a,b)=>a.hash.localeCompare(b.hash)),unknown:unknown.sort((a,b)=>a.hash.localeCompare(b.hash))};
}
export function run(argv) {
  const o=args(argv); if(o.help){process.stdout.write(usage);return 0;}
  if(Number(!!o.demo)+Number(!!o.repo)+Number(!!o['git-log'])!==1) throw Error('Choose exactly one of --repo, --git-log, or --demo');
  if(o.demo && (o.changelog || o.version || o.from || o.to)) throw Error('--demo cannot be combined with release selection');
  if(!o.repo && (o.from || o.to)) throw Error('--from/--to require --repo');
  const threshold=(key,def)=>{if(o[key]===undefined)return def; const n=Number(o[key]); if(!Number.isFinite(n)||n<0||n>1)throw Error(`Invalid --${key}`);return n;};
  const depth=o.paths===undefined?1:Number(o.paths); if(!Number.isInteger(depth)||depth<1)throw Error('--paths must be a positive prefix depth');
  const changelog=o.demo?join(root,'fixtures/clean-release/CHANGELOG.md'):o.changelog || (o.repo ? join(o.repo,'CHANGELOG.md') : null);
  if(!changelog) throw Error('--changelog is required with --git-log');
  const commits=o.repo?gitCommits(o):commitsFromLog(read(o.demo?join(root,'fixtures/clean-release/git-log.jsonl'):o['git-log']));
  const report=reconcile(read(changelog),commits,{version:o.version,min:threshold('min-claim-yield',0.9),max:threshold('max-invisible-share',0.2),depth});
  const json=JSON.stringify(report,null,2)+'\n';
  if(typeof o.json==='string') writeFileSync(o.json,json);
  if(o.html) { const template=read(join(root,'index.html')); writeFileSync(o.html,template.replace('/* EMBEDDED_REPORT */ null',`/* EMBEDDED_REPORT */ ${JSON.stringify(report).replace(/</g,'\\u003c')}`)); }
  process.stdout.write(o.json===true || !o.html && typeof o.json!=='string' ? json : `${report.verdict}\n`);
  return report.verdict==='CLEAR'?0:report.verdict==='NO_CLAIMS'?3:1;
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {try{process.exitCode=run(process.argv.slice(2));}catch(e){console.error(`Error: ${e.message}`);process.exitCode=2;}}
