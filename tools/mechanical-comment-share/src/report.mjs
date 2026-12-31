import fs from 'node:fs';
import path from 'node:path';

export class SchemaError extends Error {}
const validDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d(?:T.*)?$/.test(s) && Number.isFinite(Date.parse(s));
const id = v => (typeof v === 'string' && v.length > 0) || (Number.isSafeInteger(v) && v >= 0);
export function validate(comments, prs, lexicon) {
  if (!Array.isArray(comments) || !Array.isArray(prs)) throw new SchemaError('input must be an array');
  for (const [i,c] of comments.entries()) if (!c || !id(c.id) || !id(c.pr_iid) || !validDate(c.created_at) || typeof c.author_is_bot !== 'boolean' || typeof c.body !== 'string' || !(c.path === null || typeof c.path === 'string') || !id(c.thread_id)) throw new SchemaError(`comments index ${i}`);
  for (const [i,p] of prs.entries()) if (!p || !id(p.iid) || !(p.merged_at === null || validDate(p.merged_at)) || typeof p.body !== 'string' || !Array.isArray(p.labels) || !p.labels.every(x => typeof x === 'string')) throw new SchemaError(`prs index ${i}`);
  if (!lexicon || typeof lexicon.version !== 'string' || !Array.isArray(lexicon.categories)) throw new SchemaError('lexicon schema');
  try { for (const c of lexicon.categories) { if (typeof c.name !== 'string' || typeof c.pattern !== 'string' || !Array.isArray(c.coverage) || !c.coverage.every(x => typeof x === 'string')) throw Error(); new RegExp(c.pattern,'i'); } } catch { throw new SchemaError('lexicon schema'); }
  const seen = new Set(); for (const [i,p] of prs.entries()) { if (seen.has(String(p.iid))) throw new SchemaError(`prs index ${i}`); seen.add(String(p.iid)); }
  for (const [i,c] of comments.entries()) if (!seen.has(String(c.pr_iid))) throw new SchemaError(`comments index ${i}`);
}
export function classify(c, lexicon) { if (c.author_is_bot) return 'mechanical.bot'; return lexicon.categories.find(x => new RegExp(x.pattern,'i').test(c.body))?.name || 'other'; }
export function coverage(dir) {
  const names = ['.editorconfig','.eslintrc','.eslintrc.json','.eslintrc.js','.eslintrc.cjs','eslint.config.js','eslint.config.mjs','eslint.config.cjs','.prettierrc','.prettierrc.json','.prettierrc.js','.prettierrc.cjs','prettier.config.js','prettier.config.cjs','pyproject.toml','setup.cfg','.golangci.yml','.golangci.yaml','rustfmt.toml','.rustfmt.toml','biome.json','biome.jsonc','.pre-commit-config.yaml'];
  const keys = new Set();
  for (const n of names) { let s; try { s=fs.readFileSync(path.join(dir,n),'utf8'); } catch(e) { if(e.code==='ENOENT') continue; throw e; }
    if (/prettier|rustfmt|biome|editorconfig/.test(n)) keys.add('format');
    if (/eslint|golangci|biome/.test(n)) { keys.add('style'); keys.add('naming'); }
    if (/pyproject|setup.cfg/.test(n)) { if (/\[(?:tool\.)?(?:ruff|flake8)(?:[.\]]|\s)/i.test(s)) {keys.add('style'); keys.add('naming');} if (/\[tool\.(?:black|ruff\.format)\]/i.test(s)) keys.add('format'); }
    if (/pre-commit/.test(n)) { if (/prettier|black|ruff-format|rustfmt/i.test(s)) keys.add('format'); if (/eslint|ruff|flake8|golangci|biome/i.test(s)) keys.add('style'); }
  } return keys;
}
const ratio=(n,d)=>d ? n/d : 0;
export function report(comments, prs, lexicon, keys, opts={}) {
  validate(comments,prs,lexicon);
  const days=opts.windowDays??90, min=opts.minN??5;
  const end=comments.length ? Math.max(...comments.map(c=>Date.parse(c.created_at))) : Date.UTC(1970,0,1);
  const start=end-(days*86400000); const selected=comments.filter(c=>{const t=Date.parse(c.created_at);return t>start && t<=end});
  const prMap=new Map(prs.map(p=>[String(p.iid),p]));
  const linked=p=>/(?:\b[A-Z][A-Z0-9]+-\d+\b|(?:^|\s|\()#\d+\b|\b(?:issues|tickets)\/\d+\b)/i.test([p.body,...p.labels].join(' '));
  const names=[...lexicon.categories.map(x=>x.name),'mechanical.bot','other'].filter((v,i,a)=>a.indexOf(v)===i).sort();
  const counts=Object.fromEntries(names.map(n=>[n,0])); const monthly={}; const split={linked:{comments:0,design_correctness:0,cleared_prs:0},unlinked:{comments:0,design_correctness:0,cleared_prs:0}}; let before=0,after=0;
  for (const c of selected) { const cat=classify(c,lexicon); counts[cat]=(counts[cat]||0)+1; const m=c.created_at.slice(0,7); monthly[m]??={}; monthly[m][cat]=(monthly[m][cat]||0)+1; const s=split[linked(prMap.get(String(c.pr_iid)))?'linked':'unlinked']; s.comments++; if(cat==='design'||cat==='correctness') s.design_correctness++; if(opts.codifiedOn) { if(c.created_at.slice(0,10)<opts.codifiedOn) before++; else after++; } }
  const includedPRs=new Set(selected.map(c=>String(c.pr_iid))); for(const p of prs) if(includedPRs.has(String(p.iid)) && p.merged_at && Date.parse(p.merged_at)>start && Date.parse(p.merged_at)<=end) split[linked(p)?'linked':'unlinked'].cleared_prs++;
  const covered=n=>n!=='mechanical.bot' && (lexicon.categories.find(c=>c.name===n)?.coverage||[]).some(k=>keys.has(k));
  const categories=names.filter(n=>counts[n]>=min).map(n=>({category:n,count:counts[n],share:ratio(counts[n],selected.length),covered:n.startsWith('mechanical.')?covered(n):null}));
  const suppressed=names.filter(n=>counts[n]>0&&counts[n]<min); const mechanical=names.filter(n=>n.startsWith('mechanical.')).reduce((a,n)=>a+counts[n],0); const coveredCount=names.filter(n=>n.startsWith('mechanical.')&&covered(n)).reduce((a,n)=>a+counts[n],0);
  const trend=Object.keys(monthly).sort().map(month=>({month,counts:Object.fromEntries(names.filter(n=>counts[n]>=min).map(n=>[n,monthly[month][n]||0])),suppressed_count:suppressed.reduce((a,n)=>a+(monthly[month][n]||0),0)}));
  return {lexicon_version:lexicon.version,window:{start_exclusive:new Date(start).toISOString(),end_inclusive:new Date(end).toISOString(),days},totals:{comments:selected.length,mechanical,mechanical_share:ratio(mechanical,selected.length)},categories,suppressed_categories:{category_count:suppressed.length,comment_count:suppressed.reduce((a,n)=>a+counts[n],0)},covered_share:ratio(coveredCount,selected.length),uncovered_share:ratio(mechanical-coveredCount,selected.length),customer_linked:split,trend,codified_before_after:opts.codifiedOn?{date:opts.codifiedOn,before,after, note:'Observational only; not a controlled comparison.'}:null,coverage_note:'Configuration presence suggests possible coverage, not enabled rules or enforcement. Bot comments are uncovered. Comments are a proxy, not minutes; customer references are heuristic.',no_identities:true};
}
