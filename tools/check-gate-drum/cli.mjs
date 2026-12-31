#!/usr/bin/env node
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import './core.js';
const dir=path.dirname(fileURLToPath(import.meta.url));
const usage=`Usage: node cli.mjs --ci FILE --prs FILE [--rules FILE] [--window-days N --now ISO8601] [--format json|md] [--html OUT]\n       node cli.mjs --demo [--json] | --help`;
function markdown(r) { return `# Check Gate Drum\n\nDrum: ${r.drum ?? 'none'}\n\nBlocked: ${r.blocked_hours} hours; overlap: ${r.overlap_hours} hours.\n\n| Rule | Sole-blocker hours | Codified | Customer delay hours |\n|---|---:|---|---:|\n${r.rules.map(x=>`| ${x.rule_id.replaceAll('|','\\|')} | ${x.sole_blocker_hours} | ${x.codified ? 'yes':'no'} | ${x.customer_delay_hours} |`).join('\n')}\n\nBuffer consumed: ${r.buffer.consumed_hours ?? 'unavailable'} hours.\n\nRope: unavailable (agent starts not supplied).\n\n${r.warnings.map(x=>'- '+x).join('\n')}\n`; }
try {
 const args=process.argv.slice(2), opts={};
 for(let i=0;i<args.length;i++) { const a=args[i]; if(['--help','--demo','--json'].includes(a)) opts[a]=true; else if(['--ci','--prs','--rules','--window-days','--now','--format','--html'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i]; else throw Error('Unknown or incomplete option: '+a); }
 if(opts['--help']) { console.log(usage); process.exit(0); }
 if(opts['--demo']) {opts['--ci']=path.join(dir,'fixtures/ci.json');opts['--prs']=path.join(dir,'fixtures/prs.json');opts['--rules']=path.join(dir,'fixtures/rules.json');opts['--now']='2026-01-05T00:00:00Z';}
 if(!opts['--ci'] || !opts['--prs']) throw Error('Both --ci and --prs are required');
 if(opts['--format'] && !['json','md'].includes(opts['--format'])) throw Error('Invalid format');
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
 const report=globalThis.CheckGateDrum.calculate(read(opts['--ci']),read(opts['--prs']),opts['--rules']?read(opts['--rules']):{}, {now:opts['--now'],windowDays:opts['--window-days']});
 if(opts['--html']) {const template=fs.readFileSync(path.join(dir,'index.html'),'utf8'); const payload=JSON.stringify(report).replaceAll('<','\\u003c'); fs.writeFileSync(opts['--html'],template.replace('/* EMBEDDED_REPORT */','const embeddedReport = '+payload+';'));}
 console.log(opts['--format']==='md' && !opts['--json'] ? markdown(report) : JSON.stringify(report,null,2));
} catch(e) {console.error(e.message);process.exitCode=2;}
