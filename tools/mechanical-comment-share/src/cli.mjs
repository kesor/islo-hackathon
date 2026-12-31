import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {report,coverage,SchemaError} from './report.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const help=`Usage: node cli.mjs --demo [--json] | --comments FILE --prs FILE --config DIR --lexicon FILE [--codified-on YYYY-MM-DD] [--window-days 90] [--min-n 5] [--format json|md|html] [--out PATH]\n`;
try {
 const args=process.argv.slice(2), opt={};
 for(let i=0;i<args.length;i++){const a=args[i]; if(['--help','--demo','--json'].includes(a)){opt[a]=true;continue;} if(!['--comments','--prs','--config','--lexicon','--codified-on','--window-days','--min-n','--format','--out'].includes(a)||!args[i+1]||args[i+1].startsWith('--')) throw Error('invalid arguments'); if(opt[a]) throw Error('duplicate argument'); opt[a]=args[++i];}
 if(opt['--help']) {process.stdout.write(help);process.exit(0);}
 if(opt['--demo']) { for(const [k,v] of Object.entries({'--comments':'comments.json','--prs':'prs.json','--lexicon':'lexicon.json','--config':'config-prettier-ruff'})) opt[k]??=path.join(root,'fixtures',v); }
 if(!opt['--comments']||!opt['--prs']||!opt['--lexicon']||!opt['--config']) throw Error('missing required arguments');
 const days=Number(opt['--window-days']??90),min=Number(opt['--min-n']??5),fmt=opt['--json']?'json':(opt['--format']??'json');
 if(!Number.isSafeInteger(days)||days<1||!Number.isSafeInteger(min)||min<1||!['json','md','html'].includes(fmt)) throw Error('invalid options');
 const date=opt['--codified-on']; if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)) throw Error('invalid date');
 if(!fs.statSync(opt['--config']).isDirectory()) throw Error('config must be a directory');
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8')); const r=report(read(opt['--comments']),read(opt['--prs']),read(opt['--lexicon']),coverage(opt['--config']),{windowDays:days,minN:min,codifiedOn:date});
 let output=JSON.stringify(r,null,2)+'\n';
 if(fmt==='md') output=`# Mechanical Comment Share\n\nLexicon ${r.lexicon_version}. ${r.totals.comments} comments; mechanical share ${(r.totals.mechanical_share*100).toFixed(1)}%.\n\n| Category | Count | Covered |\n| --- | ---: | --- |\n${r.categories.map(c=>`| ${c.category} | ${c.count} | ${c.covered===null?'—':c.covered?'yes':'no'} |`).join('\n')}\n\nSuppressed: ${r.suppressed_categories.comment_count} comments.\n\n${r.coverage_note}\n`;
 if(fmt==='html') { const template=fs.readFileSync(path.join(root,'index.html'),'utf8'); const encoded=JSON.stringify(r).replace(/</g,'\\u003c'); output=template.replace('/* EMBED_REPORT */',`window.embeddedReport=${encoded};`); }
 if(opt['--out']) fs.writeFileSync(opt['--out'],output); else process.stdout.write(output);
} catch(e) { if(e instanceof SchemaError) {console.error(`Schema violation: ${e.message}`);process.exitCode=3;} else if(e instanceof SyntaxError) {console.error('Schema violation: invalid JSON');process.exitCode=3;} else {console.error('Error: invalid arguments or unreadable input');process.exitCode=2;} }
