import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyze, InputError } from './core.mjs';
const usage = `Usage: node cli.mjs --prs FILE --calendar FILE [--as-of ISO] [--format json|md] [--out FILE]\n       node cli.mjs --demo [--json]\n`;
try {
  const args=process.argv.slice(2), opts={};
  for(let i=0;i<args.length;i++) {
    const a=args[i];
    if (['--help','--demo','--json'].includes(a)) opts[a]=true;
    else if (['--prs','--calendar','--as-of','--format','--out'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i];
    else throw new InputError(`Invalid argument ${a}`);
  }
  if(opts['--help']) { process.stdout.write(usage); process.exit(0); }
  if(opts['--demo']) { const root=new URL('../fixtures/',import.meta.url); opts['--prs']=fileURLToPath(new URL('prs.json',root)); opts['--calendar']=fileURLToPath(new URL('calendar.json',root)); opts['--as-of'] ??= '2024-03-12T18:00:00Z'; }
  if(!opts['--prs'] || !opts['--calendar']) throw new InputError('Both --prs and --calendar are required');
  const format=opts['--json']?'json':(opts['--format']??'json');
  if(!['json','md'].includes(format)) throw new InputError('Invalid format');
  let prs, calendar;
  try { prs=JSON.parse(readFileSync(opts['--prs'],'utf8')); calendar=JSON.parse(readFileSync(opts['--calendar'],'utf8')); } catch(e) { throw new InputError(`Cannot read input: ${e.message}`); }
  const result=analyze(prs,calendar,opts['--as-of']);
  const output=format==='json'?JSON.stringify(result,null,2)+'\n': '# Review Coverage Gap\n\n| Pool | PR | T1 h | Gap h | Queue h | Class |\n| --- | --- | ---: | ---: | ---: | --- |\n'+result.prs.map(r=>`| ${String(r.pool).replaceAll('|','\\|')} | ${String(r.id).replaceAll('|','\\|')} | ${r.t1_wall_h.toFixed(2)} | ${r.t1_gap_h.toFixed(2)} | ${r.t1_queue_h.toFixed(2)} | ${r.class} |`).join('\n')+'\n\n| Pool | n | Median T1 h | Gap share | Customer-linked gap days |\n| --- | ---: | ---: | ---: | ---: |\n'+result.pools.map(p=>`| ${p.pool.replaceAll('|','\\|')} | ${p.n} | ${p.median_t1_h===null?'—':p.median_t1_h.toFixed(2)} | ${p.gap_share.toFixed(2)} | ${p.customer_linked_gap_days.toFixed(2)} |`).join('\n')+'\n';
  if(opts['--out']) writeFileSync(opts['--out'],output); else process.stdout.write(output);
} catch(e) { console.error(e.message); process.exitCode=e instanceof InputError ? 2 : 1; }
