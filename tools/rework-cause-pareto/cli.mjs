#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {analyze} from './lib.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const help=`Usage: node cli.mjs --items FILE --causes FILE --from DATE --to DATE [--top N] [--format json|md|html] [--html FILE] [--strict]\n       node cli.mjs --demo [--json]\nDates are UTC; date-only --to includes the whole day.\n`;
function escape(s) {return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(r, format) {
 if(format==='json') return JSON.stringify(r,null,2)+'\n';
 if(format==='md') return `# Rework Cause Pareto\n\nLanded: ${r.landed}; starts: ${r.starts_total}; starts per landing: ${r.starts_per_landing ?? 'n/a'}; non-landing starts: ${r.non_landing_starts}.\n\n| Cause | Starts | Share | Review hours |\n|---|---:|---:|---:|\n${r.causes.map(c=>`| ${c.code.replace(/[|\n\r]/g,' ')} | ${c.starts} | ${c.share} | ${c.review_hours} |`).join('\n')}\n\nRelief: ${r.relief_projection ? `${r.relief_projection.code}, ${r.relief_projection.starts_removed} starts, ${r.relief_projection.review_hours_returned} hours (estimated)` : 'none'}.\n\n${r.warnings.join('\n\n')}\n`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Rework Cause Pareto</title><body><pre>${escape(render(r,'md'))}</pre></body></html>\n`;
}
try {
 const args=process.argv.slice(2), opts={};
 for(let i=0;i<args.length;i++){const k=args[i]; if(['--help','--demo','--json','--strict'].includes(k)) opts[k]=true; else if(['--items','--causes','--from','--to','--top','--format','--html'].includes(k) && args[i+1] && !args[i+1].startsWith('--')) opts[k]=args[++i]; else throw Error(`Unknown or incomplete option: ${k}`);}
 if(opts['--help']) {process.stdout.write(help); process.exit(0);}
 if(opts['--demo']) {opts['--items'] ??= join(root,'fixtures/tracker-small.jsonl'); opts['--causes'] ??= join(root,'fixtures/causes.json'); opts['--from'] ??= '2026-01-01'; opts['--to'] ??= '2026-01-31';}
 if(!opts['--items'] || !opts['--causes'] || !opts['--from'] || !opts['--to']) throw Error('Missing required options. Use --help.');
 const top=opts['--top']===undefined ? Infinity : Number(opts['--top']); if(top!==Infinity && (!Number.isSafeInteger(top) || top<1)) throw Error('Invalid top');
 const format=opts['--json'] ? 'json' : (opts['--format'] || 'json'); if(!['json','md','html'].includes(format)) throw Error('Invalid format');
 const items=readFileSync(opts['--items'],'utf8').split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));
 const report=analyze(items,JSON.parse(readFileSync(opts['--causes'],'utf8')),opts['--from'],opts['--to'],top);
 if(opts['--html']) writeFileSync(opts['--html'],render(report,'html'));
 process.stdout.write(render(report,format));
 if(opts['--strict'] && report.warnings.some(w=>w.startsWith('More than 20%'))) process.exitCode=2;
} catch(e) {console.error(`Error: ${e.message}`); process.exitCode=1;}
