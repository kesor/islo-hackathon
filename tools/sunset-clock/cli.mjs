#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs (--repo DIR | --git-log FILE --sources FILE.json | --demo) --as-of YYYY-MM-DD [--changelog FILE] [--due-window DAYS] [--json] [--fail-on-breach]\nOffline git log format: git log --no-merges --date=short --format='commit %H%nDate: %ad%nSubject: %s' --name-only`;
function date(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '') || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw Error('Expected a valid YYYY-MM-DD date');
  return Date.parse(s);
}
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer: 50 * 1024 * 1024}); }
export function parseLog(text) {
  const commits = [];
  // Accept the documented git format and standard git log headers.
  for (const block of text.split(/(?=^commit [0-9a-f]{7,40}\b)/mi)) {
    const lines = block.split(/\r?\n/); const head = lines.shift()?.match(/^commit ([0-9a-f]{7,40})\b/i);
    if (!head) { if (block.trim()) throw Error('Invalid git log: expected commit headers'); continue; }
    let day, subject, files = [], body = false;
    for (const line of lines) {
      if (/^Date:\s*/i.test(line)) day = line.match(/\d{4}-\d{2}-\d{2}/)?.[0];
      else if (/^Subject:\s*/i.test(line)) subject = line.replace(/^Subject:\s*/i, '');
      else if (/^    \S/.test(line) && !subject) subject = line.trim();
      else if (line.trim() && !/^\s/.test(line) && !/^(Author|Merge):/.test(line)) files.push(line.trim());
    }
    if (!day || !subject) throw Error('Invalid git log: each commit needs a short date and subject');
    date(day); commits.push({sha:head[1].toLowerCase(), date:day, subject, files});
  }
  return commits;
}
export function report({sources, log, changelog='', asOf, dueWindowDays=30}) {
  const now = date(asOf);
  if (!Number.isSafeInteger(dueWindowDays) || dueWindowDays < 0) throw Error('due-window must be a non-negative integer');
  if (!Array.isArray(sources) || sources.some(s => !s || typeof s.path !== 'string' || typeof s.text !== 'string')) throw Error('Sources must be an array of {path,text}');
  const features = new Map();
  for (const source of sources) {
    for (const m of source.text.matchAll(/@sunset\s+(\S+)\s+\[([^\]\r\n]+)\]/g)) {
      date(m[1]); const label = m[2].trim(); if (!label) throw Error('Sunset label cannot be empty');
      const f = features.get(label) || {label, sunset:m[1], footprint:[]};
      if (m[1] < f.sunset) f.sunset = m[1];
      if (!f.footprint.includes(source.path)) f.footprint.push(source.path);
      features.set(label, f);
    }
  }
  const commits = parseLog(log).filter(c => c.date <= asOf);
  const citations = new Set([...changelog.matchAll(/(?:^|[^\w#])#(\d+)\b/g)].map(m => m[1]));
  const hashes = [...changelog.matchAll(/\b[0-9a-f]{7,40}\b/gi)].map(m => m[0].toLowerCase());
  for (const f of features.values()) {
    f.footprint.sort(); const matched = commits.filter(c => c.files.some(p => f.footprint.includes(p)));
    const repair = c => /^(?:revert\b|(?:fix|bugfix|hotfix)(?:\([^)]*\))?[!:]?\b)/i.test(c.subject);
    const visible = c => { const prs = [...c.subject.matchAll(/#(\d+)\b/g)].map(m => m[1]); return prs.some(n => citations.has(n)) || hashes.some(h => c.sha.startsWith(h)); };
    const values = matched.filter(c => !repair(c)); f.valueMerges = values.length; f.repairMerges = matched.length - values.length;
    f.visibleValueCount = values.filter(visible).length; f.repairShare = matched.length ? f.repairMerges / matched.length : 0;
    f.repairHeavy = matched.length >= 2 && f.repairShare >= 0.5;
    f.daysToSunset = Math.round((date(f.sunset)-now)/86400000); f.lastMerge = matched.map(c => c.date).sort().at(-1) || null;
    f.status = f.daysToSunset < 0 ? (f.visibleValueCount ? 'PAST_SUNSET_REALIZED' : 'PAST_SUNSET_UNTRACED') : f.daysToSunset <= dueWindowDays ? 'DUE_SOON' : 'OPEN';
  }
  const order = {PAST_SUNSET_UNTRACED:0, DUE_SOON:1, PAST_SUNSET_REALIZED:2, OPEN:3};
  const list = [...features.values()].sort((a,b) => order[a.status]-order[b.status] || a.daysToSunset-b.daysToSunset || a.label.localeCompare(b.label));
  const summary = {breachedWithoutTrace:list.filter(f => f.status === 'PAST_SUNSET_UNTRACED').length, dueSoon:list.filter(f => f.status === 'DUE_SOON').length, repairHeavy:list.filter(f => f.repairHeavy).length, valueMerges:list.reduce((n,f)=>n+f.valueMerges,0), repairMerges:list.reduce((n,f)=>n+f.repairMerges,0)};
  return {tool:'sunset-clock', asOf, dueWindowDays, summary, features:list};
}
export function main(args) {
  let opts = {}; const flags = new Set(['json','demo','help','fail-on-breach']);
  for (let i=0; i<args.length; i++) {
    const key = args[i].replace(/^--/, ''); if (!args[i].startsWith('--') || !['repo','git-log','sources','as-of','changelog','due-window',...flags].includes(key) || key in opts) throw Error('Unknown or repeated option: '+args[i]);
    if (flags.has(key)) opts[key]=true; else { if (!args[i+1] || args[i+1].startsWith('--')) throw Error('Missing value for --'+key); opts[key]=args[++i]; }
  }
  if (opts.help) { console.log(usage); return; }
  if (opts.demo) { if (opts.repo || opts['git-log'] || opts.sources) throw Error('--demo cannot be combined with input options'); opts['git-log']=resolve(here,'fixtures/git-log.txt'); opts.sources=resolve(here,'fixtures/sources.json'); opts.changelog ||= resolve(here,'fixtures/CHANGELOG.md'); opts['as-of'] ||= '2026-06-15'; }
  if ((!opts.repo && !(opts['git-log'] && opts.sources)) || (opts.repo && (opts['git-log'] || opts.sources)) || !opts['as-of']) throw Error(usage);
  let log, sources, changelog = '';
  if (opts.repo) {
    const repo = resolve(opts.repo); log = git(repo,['log','--no-merges','--date=short','--format=commit %H%nDate: %ad%nSubject: %s','--name-only']);
    const paths = git(repo,['ls-files','-z']).split('\0').filter(Boolean); sources=[];
    for (const path of paths) { try { const data = readFileSync(resolve(repo,path)); if (!data.includes(0)) sources.push({path,text:data.toString('utf8')}); } catch (e) { if (e.code !== 'ENOENT' && e.code !== 'EISDIR') throw e; } }
    try { changelog = readFileSync(opts.changelog || resolve(repo,'CHANGELOG.md'),'utf8'); } catch(e) { if (e.code !== 'ENOENT' || opts.changelog) throw e; }
  } else { log=readFileSync(opts['git-log'],'utf8'); sources=JSON.parse(readFileSync(opts.sources,'utf8')); if (opts.changelog) changelog=readFileSync(opts.changelog,'utf8'); }
  if (opts['due-window'] !== undefined && !/^\d+$/.test(opts['due-window'])) throw Error('due-window must be a non-negative integer');
  const result = report({sources,log,changelog,asOf:opts['as-of'],dueWindowDays:opts['due-window'] === undefined ? 30 : Number(opts['due-window'])});
  if (opts.json) console.log(JSON.stringify(result,null,2)); else { console.log(`Sunset Clock — ${result.asOf}\n${JSON.stringify(result.summary)}\n`); for (const f of result.features) console.log(`${f.status}\t${f.label}\t${f.sunset}\tvalue ${f.valueMerges}, repair ${f.repairMerges}, visible ${f.visibleValueCount}`); }
  if (opts['fail-on-breach'] && result.summary.breachedWithoutTrace) process.exitCode=1;
}
export function run() { try { main(process.argv.slice(2)); } catch(e) { console.error(e.message); process.exitCode=2; } }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
