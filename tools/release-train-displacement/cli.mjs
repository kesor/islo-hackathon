#!/usr/bin/env node
import './core.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const base = dirname(fileURLToPath(import.meta.url));
const help = `Release Train Displacement Meter\nUsage: node cli.mjs --history <json|git-directory|-> --from-tag <tag> --to-tag <tag> [--changelog <file>] [--format text|json] [--out <file>]\n       node cli.mjs --demo [--json]\nGit commits need an Approved-at: ISO-8601 trailer. JSON input contains tags and prs arrays.\n`;
function gitHistory(dir, from, to) {
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], {encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
  const all = git('rev-list', '--first-parent', '--reverse', to).split('\n');
  const first = git('rev-list', '-n', '1', from), start = all.indexOf(first);
  if (start < 0) throw new Error(`Tag ${from} is not on the first-parent history of ${to}`);
  const line = all.slice(start);
  const tagOutput = git('tag', '--list');
  const tags = tagOutput ? tagOutput.split('\n').flatMap(name => {
    const sha = git('rev-list', '-n', '1', name), idx = line.indexOf(sha);
    return idx < 0 ? [] : [{name, idx, date:git('show','-s','--format=%cI',sha)}];
  }).sort((a,b)=>a.idx-b.idx).map(({name,date})=>({name,date})) : [];
  const records = git('log','--first-parent','--reverse','--format=%x1e%H%x1f%cI%x1f%B',`${from}..${to}`).split('\x1e').filter(Boolean);
  const prs = records.map(record => {
    const [sha,date,...bodyParts] = record.split('\x1f'), body = bodyParts.join('\x1f').trim(), subject = body.split('\n')[0];
    const approved = body.match(/^Approved-at:\s*(.+)$/im)?.[1]?.trim();
    if (!approved) throw new Error(`Missing Approved-at trailer on ${sha}`);
    return {pr:subject.match(/#\d+/)?.[0] || sha.trim(), approved_at:approved, merged_at:date.trim(), subject, trailers:body.split('\n').filter(x=>/^Refs:\s*/i.test(x))};
  });
  return {tags, prs};
}
try {
  const args = process.argv.slice(2), opts = {};
  for (let i=0;i<args.length;i++) {
    const key=args[i];
    if (['--help','--demo','--json'].includes(key)) opts[key]=true;
    else if (['--history','--from-tag','--to-tag','--changelog','--format','--out'].includes(key) && args[i+1] && !args[i+1].startsWith('--')) opts[key]=args[++i];
    else throw new Error(`Unknown or incomplete option: ${key}`);
  }
  if (opts['--help']) { process.stdout.write(help); process.exit(0); }
  if (opts['--demo']) { opts['--history']=join(base,'fixtures/linear-history.json'); opts['--from-tag']='v1'; opts['--to-tag']='v3'; }
  const path=opts['--history'], from=opts['--from-tag'], to=opts['--to-tag'];
  if (!path || !from || !to) throw new Error('--history, --from-tag and --to-tag are required');
  const format=opts['--json'] ? 'json' : (opts['--format'] || 'text');
  if (!['text','json'].includes(format)) throw new Error('Format must be text or json');
  let history;
  if (path === '-') history=JSON.parse(readFileSync(0,'utf8'));
  else { try { history=JSON.parse(readFileSync(path,'utf8')); } catch (err) { if (err.code === 'EISDIR' || path === 'git') history=gitHistory(path === 'git' ? '.' : path,from,to); else throw err; } }
  const result=globalThis.RTD.analyze(history,from,to,opts['--changelog'] ? readFileSync(opts['--changelog'],'utf8') : '');
  const output=format === 'json' ? JSON.stringify(result,null,2)+'\n' : result.map(r => `${r.release}: ${r.displaced_value_items}/${r.linked_value_items} linked value items displaced (${(r.displacement_ratio*100).toFixed(1)}%), ${r.displaced_customer_hours.toFixed(2)} customer-wait hours; ${r.value_items} value, ${r.failure_items} failure; ${r.verdict}`).join('\n')+'\n';
  if (opts['--out']) writeFileSync(opts['--out'],output); else process.stdout.write(output);
  if (!result.some(r=>r.linked_value_items)) process.exitCode=3;
} catch (err) { process.stderr.write(`Error: ${err.message}\n`); process.exitCode=2; }
