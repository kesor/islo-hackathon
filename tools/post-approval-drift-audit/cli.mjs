#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {audit} from './src/audit.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const help=`Post-approval drift audit\n\nnode cli.mjs --demo [--json] [--html FILE]\nnode cli.mjs --events FILE (--range-diff-dir DIR | --git REPO) --tiers FILE [--out FILE] [--html FILE] [--fail-above-lines N --fail-tier high]\n`;
try {
 const args=process.argv.slice(2), opts={};
 for(let i=0;i<args.length;i++) {const a=args[i]; if(['--help','--demo','--json'].includes(a)) opts[a]=true; else if(['--events','--range-diff-dir','--git','--tiers','--out','--html','--fail-above-lines','--fail-tier'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i]; else throw Error(`unknown option or missing value: ${a}`);}
 if(opts['--help']) {process.stdout.write(help); process.exit(0);}
 if(opts['--demo']) {opts['--events']=join(root,'fixtures/events.json');opts['--tiers']=join(root,'fixtures/tiers.json');opts['--range-diff-dir']=join(root,'fixtures/range-diff');}
 if(!opts['--events'] || !opts['--tiers'] || Boolean(opts['--git'])===Boolean(opts['--range-diff-dir'])) throw Error('provide events, tiers, and exactly one evidence source');
 if(Boolean(opts['--fail-above-lines'])!==Boolean(opts['--fail-tier']) || (opts['--fail-tier'] && opts['--fail-tier']!=='high') || (opts['--fail-above-lines'] && !/^\d+$/.test(opts['--fail-above-lines']))) throw Error('threshold requires a nonnegative integer and --fail-tier high');
 const report=audit(JSON.parse(readFileSync(opts['--events'],'utf8')),JSON.parse(readFileSync(opts['--tiers'],'utf8')),{dir:opts['--range-diff-dir'],repo:opts['--git']});
 const json=JSON.stringify(report,null,2)+'\n';
 if(opts['--out']) writeFileSync(opts['--out'],json);
 if(opts['--html']) {const template=readFileSync(join(root,'index.html'),'utf8');const data=JSON.stringify(report).replace(/</g,'\\u003c');writeFileSync(opts['--html'],template.replace('<!-- EMBED_REPORT -->',`<script id="report-data" type="application/json">${data}</script>`));}
 if(!opts['--out'] || opts['--json']) process.stdout.write(json);
 if(opts['--fail-above-lines'] && !report.tiers.high.line_counts_complete) throw Error('cannot evaluate threshold: high-tier line counts are incomplete');
 if(opts['--fail-above-lines'] && report.tiers.high.unreviewed_lines>Number(opts['--fail-above-lines'])) process.exitCode=3;
} catch(e) {console.error(`post-approval-drift-audit: ${e.message}`);process.exitCode=2;}
