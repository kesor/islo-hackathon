#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import core from './core.js';
const base=dirname(fileURLToPath(import.meta.url));
const help=`Variant Escape Census\nUsage: node cli.mjs --demo [--json] | --corrections FILE --checks FILE --history FILE [--window-days N] [--format json|md] [--out FILE]\nExit: 0 success, 2 invalid input, 3 insufficient in-scope recurrence sample.\n`;
function markdown(r) {
  const pct=x=>x===null?'insufficient sample':`${(x*100).toFixed(1)}%`;
  const lines=['# Variant Escape Census','',`Window: ${r.window_days} days after codification`,''];
  for(const c of r.checks) { lines.push(`## ${c.id}`,`Escape ratio: ${pct(c.escape_ratio)} (n=${c.sample_size}); caught ${c.caught.length}, escaped ${c.escaped.length}, out of scope ${c.out_of_scope.length}.`); for(const [label,items] of [['Escape',c.escaped],['Out of scope',c.out_of_scope]]) for(const i of items) lines.push(`- ${label}: ${i.commit_id} ${i.path}:${i.line_number} — ${i.line.replace(/[\r\n]/g,' ')}`); lines.push(''); }
  lines.push('## Releases'); for(const x of r.releases) lines.push(`- ${x.release}: escaped rework ${pct(x.escaped_rework_share)} (n=${x.merged_lines} merged added lines); gate hours ${x.gate_hours} (${x.gate_hours_missing} commits missing); customer-linked commits ${x.customer_linked_commits}/${x.merged_commits}.`);
  return lines.join('\n')+'\n';
}
try {
  const args=process.argv.slice(2), opts={};
  for(let i=0;i<args.length;i++) { const a=args[i]; if(['--help','--demo','--json'].includes(a)) { if(opts[a]) throw Error(`duplicate ${a}`); opts[a]=true; } else if(['--corrections','--checks','--history','--window-days','--format','--out'].includes(a)) { if(opts[a]!==undefined||!args[i+1]||args[i+1].startsWith('--')) throw Error(`missing or duplicate value for ${a}`); opts[a]=args[++i]; } else throw Error(`unknown option ${a}`); }
  if(opts['--help']) { process.stdout.write(help); process.exit(0); }
  if(opts['--demo'] && ['--corrections','--checks','--history'].some(k=>opts[k])) throw Error('demo cannot be combined with input files');
  const names=['corrections','checks','history'];
  const input=Object.fromEntries(names.map(n=>{const p=opts['--demo']?join(base,'fixtures',n==='history'?'git-history.json':`${n}.json`):opts[`--${n}`]; if(!p) throw Error(`missing --${n}`); return [n,JSON.parse(readFileSync(p,'utf8'))];}));
  const w=opts['--window-days']??'90'; if(!/^\d+$/.test(w)) throw Error('invalid window-days');
  const format=opts['--json']?'json':opts['--format']??'md'; if(!['json','md'].includes(format)) throw Error('invalid format');
  const result=core.census(input,Number(w)); const output=format==='json'?JSON.stringify(result,null,2)+'\n':markdown(result);
  if(opts['--out']) writeFileSync(opts['--out'],output); else process.stdout.write(output);
  if(!result.checks.length||result.checks.some(c=>!c.sample_size)) process.exitCode=3;
} catch(e) { console.error(`Error: ${e.message}`); process.exitCode=2; }
