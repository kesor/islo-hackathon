#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeFixture } from './fixtures/make-fixture.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs --repo PATH --claims FILE --out DIR [--diagram FILE] [--since YYYY-MM-DD] [--until YYYY-MM-DD] [--json]\n       node cli.mjs --demo [--json]\n`;
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { encoding:'utf8', stdio:['ignore','pipe','pipe'], maxBuffer: 100 * 1024 * 1024 }).trimEnd();
const fail = (message, code = 2) => { const e = new Error(message); e.code = code; throw e; };
const dateValid = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0,10) === s;
const regexes = (a, name) => { if (!Array.isArray(a) || a.some(x => typeof x !== 'string' || !x)) fail(`${name} must be an array of patterns`); try { return a.map(x => new RegExp(x, 'i')); } catch { fail(`Invalid ${name} regex`); } };
const utcDate = value => new Date(value).toISOString().slice(0,10);
const median = a => { a.sort((x,y)=>x-y); const n=a.length; return n%2 ? a[(n-1)/2] : (a[n/2-1]+a[n/2])/2; };
function defaultBranch(repo) { for (const ref of ['refs/remotes/origin/HEAD','refs/heads/main','refs/heads/master','HEAD']) { try { git(repo,'rev-parse','--verify',ref); return ref; } catch {} } fail('Repository has no commits'); }
export function run(opts) {
  if (!opts.repo || !existsSync(opts.repo)) fail('Missing repository');
  try { git(opts.repo,'rev-parse','--git-dir'); } catch { fail('Not a git repository',3); }
  if (!opts.claims || !opts.out) fail('Missing --claims or --out');
  let config; try { config = JSON.parse(readFileSync(opts.claims,'utf8')); } catch { fail('Cannot read claims JSON'); }
  const claims = Array.isArray(config) ? config : config.claims;
  if (!Array.isArray(claims) || !claims.length) fail('Claims must be a nonempty array');
  const customers = regexes(config.customer_patterns || [], 'customer_patterns');
  const branch = defaultBranch(opts.repo);
  let hashes; try { hashes = git(opts.repo,'rev-list','--reverse',branch).split('\n').filter(Boolean); } catch { fail('Repository has no commits'); }
  if (!hashes.length) fail('Repository has no commits');
  const records = hashes.map(hash => { const raw = git(opts.repo,'show','-s','--format=%cI%x00%B',hash); const i=raw.indexOf('\0'); const names=git(opts.repo,'diff-tree','--root','--no-commit-id','--name-only','-r',hash); return {hash,date:utcDate(raw.slice(0,i)), message:raw.slice(i+1), names}; });
  const until=opts.until || utcDate(git(opts.repo,'show','-s','--format=%cI',branch)); const since=opts.since || records.map(r=>r.date).sort()[0];
  if (!dateValid(since) || !dateValid(until) || since > until) fail('Invalid date range');
  const selected=records.filter(r=>r.date>=since && r.date<=until);
  const seen=new Set();
  const nodes=claims.map(c=>{
    if (!c || typeof c.node !== 'string' || !/^[A-Za-z0-9_-]+$/.test(c.node) || seen.has(c.node) || typeof c.metric !== 'string' || c.window !== 'month' || !Number.isInteger(c.min_windows) || c.min_windows < 2 || !['rising','falling'].includes(c.direction) || typeof c.min_slope_per_window !== 'number' || !Number.isFinite(c.min_slope_per_window) || c.min_slope_per_window <= 0 || typeof c.registered_at !== 'string' || !/^[a-f0-9]{40,64}$/i.test(c.registered_at)) fail('Invalid claim');
    seen.add(c.node); const patterns=regexes(c.patterns, 'patterns'); const agents=regexes(c.agent_trailers || c.patterns, 'agent_trailers');
    try { git(opts.repo,'merge-base','--is-ancestor',c.registered_at, hashes[0]); } catch { fail(`Claim ${c.node} was not registered by the first commit`); }
    const base={node:c.node,metric:c.metric, status:'no-data',windows:[],slope_per_window:null,s_statistic:null,reason:'',pre_registered:true, direction:c.direction,min_slope_per_window:c.min_slope_per_window};
    if (!['pattern_share','agent_share','agent_workaround_share'].includes(c.metric)) { base.reason=`Missing export for ${c.metric}; Git history cannot compute this metric.`; return base; }
    if (!patterns.length || ((c.metric === 'agent_share' || c.metric === 'agent_workaround_share') && !agents.length)) fail(`Claim ${c.node} requires patterns`);
    const buckets=new Map();
    for (const r of selected) { const month=r.date.slice(0,7); const b=buckets.get(month)||{month,matched:0,total:0}; const text=r.message+'\n'+r.names; const trailerBlock=r.message.trim().split(/\n\s*\n/).at(-1).split('\n'); const agent=agents.some(p=>trailerBlock.some(line=>/^[A-Za-z0-9-]+:\s*\S/.test(line) && p.test(line))); const match=patterns.some(p=>p.test(text)); b.total++; if (c.metric==='agent_share' ? agent : c.metric==='agent_workaround_share' ? agent && match : match) b.matched++; buckets.set(month,b); }
    base.windows=[...buckets.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(b=>({...b,share:b.matched/b.total}));
    if (base.windows.length<c.min_windows) { base.status='insufficient-data'; base.reason=`Only ${base.windows.length} observed monthly windows; ${c.min_windows} required.`; return base; }
    let s=0; const slopes=[]; const monthIndex=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7));
    for(let i=0;i<base.windows.length;i++) for(let j=i+1;j<base.windows.length;j++){ const d=base.windows[j].share-base.windows[i].share; s+=Math.sign(d); slopes.push(d/(monthIndex(base.windows[j].month)-monthIndex(base.windows[i].month))); }
    base.slope_per_window=median(slopes); base.s_statistic=s;
    const direction=c.direction==='rising'?1:-1; const oriented=base.slope_per_window*direction;
    if (oriented>=c.min_slope_per_window && s*direction>0) { base.status='supported'; base.reason='Trend matches the registered direction and slope threshold.'; }
    else if (oriented<=-c.min_slope_per_window && s*direction<0) { base.status='contradicted'; base.reason='Trend opposes the registered direction beyond the slope threshold; revise the tree.'; }
    else { base.status='insufficient-data'; base.reason='Trend does not meet the registered direction and slope threshold.'; }
    return base;
  }).sort((a,b)=>a.node.localeCompare(b.node));
  const customerMap=new Map(); for(const r of selected) { const month=r.date.slice(0,7), b=customerMap.get(month)||{month,matched:0,total:0}; b.total++; if(customers.some(p=>p.test(r.message+'\n'+r.names))) b.matched++; customerMap.set(month,b); }
  const customer_linked_share=[...customerMap.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(b=>({...b,share:b.matched/b.total}));
  const summary=Object.fromEntries(['supported','contradicted','insufficient-data','no-data'].map(s=>[s,nodes.filter(n=>n.status===s).length]));
  const result={schema:'crt-evidence/1',since,until,nodes,summary,customer_linked_share};
  let diagram; if(opts.diagram) { if (resolve(opts.diagram) === resolve(opts.out, `diagram-evidence-${until}.json`) || resolve(opts.diagram) === resolve(opts.out, 'crt-evidence.json') || resolve(opts.diagram) === resolve(opts.out, 'crt-evidence.md')) fail('Diagram source must not be an output file'); try { diagram=JSON.parse(readFileSync(opts.diagram,'utf8')); if (!Array.isArray(diagram.nodes)) throw Error(); } catch { fail('Invalid diagram JSON'); } for(const n of diagram.nodes) { const labels=[n.label,n.header,n.text].filter(x=>typeof x==='string'); const hit=nodes.find(x=>labels.some(l=>new RegExp(`(^|[^A-Za-z0-9])${x.node}([^A-Za-z0-9]|$)`,'i').test(l))); if(hit) n.evidence=hit; } }
  mkdirSync(opts.out,{recursive:true}); writeFileSync(join(opts.out,'crt-evidence.json'),JSON.stringify(result,null,2)+'\n');
  const lines=['# CRT Evidence Overlay',`Window: ${since} to ${until}`, '',...nodes.flatMap(n=>[`## ${n.node}: ${n.status}`,`Metric: ${n.metric}`,n.reason,`Slope per month: ${n.slope_per_window ?? 'not available'}; Mann-Kendall S: ${n.s_statistic ?? 'not available'}.`,'']), '## Customer-linked share', '', '| Month | Linked commits | Total commits | Share |','| --- | ---: | ---: | ---: |', ...customer_linked_share.map(x=>`| ${x.month} | ${x.matched} | ${x.total} | ${(x.share*100).toFixed(1)}% |`),''];
  writeFileSync(join(opts.out,'crt-evidence.md'),lines.join('\n')); if(diagram) writeFileSync(join(opts.out,`diagram-evidence-${until}.json`),JSON.stringify(diagram,null,2)+'\n'); return result;
}
export function main(args) {
 try { if(args.includes('--help')) { process.stdout.write(usage); return 0; } const opts={}; for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--demo'||a==='--json') opts[a.slice(2)]=true; else if(['--repo','--claims','--out','--diagram','--since','--until'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a.slice(2)]=args[++i]; else fail(`Unknown or incomplete option: ${a}`); }
 if(opts.demo){const fixture=makeFixture(); const dir=mkdtempSync(join(tmpdir(),'crt-demo-')); const data=readFileSync(join(here,'fixtures/claims.json'),'utf8').replaceAll('FIXTURE_FIRST_COMMIT',fixture.first); opts.repo=fixture.repo; opts.claims=join(dir,'claims.json'); writeFileSync(opts.claims,data); opts.out=opts.out||join(dir,'output'); }
 const result=run(opts); if(opts.json) console.log(JSON.stringify(result,null,2)); else console.log(`Evidence written to ${resolve(opts.out)}\n`+Object.entries(result.summary).map(([k,v])=>`${k}: ${v}`).join('\n')); return 0;
 } catch(e) { console.error(e.message); return e.code === 3 ? 3 : 2; }
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) process.exitCode=main(process.argv.slice(2));
