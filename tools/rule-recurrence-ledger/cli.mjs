#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, relative, isAbsolute, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const base = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs --demo [--json] | --repo PATH --rules FILE [--since DATE] [--window-merges N] [--out FILE] [--overlay FILE] [--format json|text] [--fail-on-leak]\n`;
function inside(root, p) { const path = resolve(root, p), rel = relative(root, path); if (!p || rel.startsWith('..') || isAbsolute(rel)) throw Error('Paths must be inside the repository'); return path; }
export function gitHistory(repo) {
  const data = execFileSync('git', ['-C', repo, 'log', '--reverse', '--no-merges', '--format=%x1e%H%x00%cI%x00%s', '-p', '--no-ext-diff', '--no-color', '--'], {encoding:'utf8', maxBuffer: 100*1024*1024});
  return data.split('\x1e').slice(1).map(record => { const [sha, date, rest] = record.split('\0'); const lines = rest.split('\n'); const subject = lines.shift(); return {sha, date, subject, added: lines.filter(x => x.startsWith('+') && !x.startsWith('+++ ')).map(x => x.slice(1))}; });
}
export function analyze(history, rules, repo, window = 50, since = null) {
  if (!Array.isArray(rules) || !Array.isArray(history)) throw Error('Rules and history must be arrays');
  const seen = new Set();
  const eligible = c => !since || Date.parse(c.date) >= Date.parse(since);
  const selected = history.filter(eligible);
  const results = rules.map(rule => {
    for (const field of ['id','title','pattern','introduced_by','enforcement_path','ci_config']) if (typeof rule[field] !== 'string' || !rule[field]) throw Error(`Missing rule ${field}`);
    if (seen.has(rule.id)) throw Error('Duplicate rule id'); seen.add(rule.id);
    const regex = new RegExp(rule.pattern);
    const indices = history.map((c,i) => c.sha.startsWith(rule.introduced_by) ? i : -1).filter(i => i >= 0);
    if (indices.length !== 1) throw Error(`Introduction commit for ${rule.id} is missing or ambiguous`);
    const i = indices[0], pre = history.slice(0,i).filter(eligible).slice(-window), post = history.slice(i+1).filter(eligible).slice(0,window);
    const matches = c => c.added.some(line => regex.test(line));
    const rate = commits => commits.length ? Number((100 * commits.filter(matches).length / commits.length).toFixed(2)) : null;
    const preRate = rate(pre), postRate = rate(post);
    const check = inside(repo, rule.enforcement_path), ci = inside(repo, rule.ci_config);
    const enforced = existsSync(check) && existsSync(ci) && readFileSync(ci, 'utf8').includes(rule.enforcement_path);
    const verdict = !enforced ? 'UNENFORCED' : post.length < 10 || !pre.length ? 'INSUFFICIENT_DATA' : postRate < preRate ? 'CONTAINED' : 'LEAKING';
    return {id:rule.id, title:rule.title, verdict, pre_rate_per_100_merges:preRate, post_rate_per_100_merges:postRate, post_merges:post.length, enforced, enforcement_path:rule.enforcement_path, matching_commits_post:post.filter(matches).map(c => c.sha)};
  });
  const postMatches = new Set(results.flatMap(r => r.matching_commits_post));
  return {rules:results, flow:{merged_changes:selected.length, customer_visible_releases:selected.filter(c => /^(release|changelog|feat)/i.test(c.subject)).length, recurrence_rework_share:selected.length ? Number((postMatches.size / selected.length).toFixed(4)) : null}};
}
export function overlay(report) {
  const statuses = report.rules.map(r => r.verdict);
  const status = ['UNENFORCED','LEAKING','INSUFFICIENT_DATA','CONTAINED'].find(s => statuses.includes(s)) || 'INSUFFICIENT_DATA';
  return {nodes:[{id:10,type:'card',header:'E10',text:`Pattern recurrence: ${status}`,status,x:0,y:0},{id:11,type:'card',header:'E11',text:`Defect escape risk: ${status}`,status,x:240,y:0}],links:[]};
}
export function main(args) {
  try {
    let opt = {format:'json',window:50};
    for (let i=0;i<args.length;i++) { const a=args[i]; if (a==='--help') {process.stdout.write(usage); return 0;} if (a==='--demo') opt.demo=true; else if (a==='--json') opt.format='json'; else if (a==='--fail-on-leak') opt.fail=true; else if (['--repo','--rules','--since','--window-merges','--out','--overlay','--format'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(`Missing value for ${a}`); opt[{'--window-merges':'window'}[a] || a.slice(2)]=args[++i]; } else throw Error(`Unknown option ${a}`); }
    if (!['json','text'].includes(opt.format) || !/^\d+$/.test(String(opt.window)) || Number(opt.window)<1 || (opt.since && !Number.isFinite(Date.parse(opt.since)))) throw Error('Invalid format, window, or date');
    let history, repo, rules;
    if (opt.demo) { repo=resolve(base,'fixtures'); rules=JSON.parse(readFileSync(resolve(repo,'rules.json'),'utf8')); history=readFileSync(resolve(repo,'history.jsonl'),'utf8').trim().split('\n').map(JSON.parse); }
    else { if (!opt.repo || !opt.rules) throw Error('--repo and --rules are required'); repo=resolve(opt.repo); rules=JSON.parse(readFileSync(opt.rules,'utf8')); history=gitHistory(repo); }
    const report=analyze(history,rules,repo,Number(opt.window),opt.since);
    const output=opt.format==='json' ? JSON.stringify(report,null,2)+'\n' : report.rules.map(r=>`${r.id}: ${r.verdict} (pre ${r.pre_rate_per_100_merges ?? 'n/a'}, post ${r.post_rate_per_100_merges ?? 'n/a'} per 100 changes; ${r.post_merges} post)`).join('\n')+'\n'+JSON.stringify(report.flow)+'\n';
    if (opt.out) writeFileSync(opt.out,output); else process.stdout.write(output);
    if (opt.overlay) writeFileSync(opt.overlay,JSON.stringify(overlay(report),null,2)+'\n');
    return opt.fail && report.rules.some(r=>['LEAKING','UNENFORCED'].includes(r.verdict)) ? 2 : 0;
  } catch(e) { process.stderr.write(`Error: ${e.message}\n${usage}`); return 1; }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) process.exitCode=main(process.argv.slice(2));
