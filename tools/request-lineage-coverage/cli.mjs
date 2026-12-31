#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {analyze} from './lib/lineage.mjs';
const usage='Usage: node cli.mjs --changes FILE --releases FILE [--format text|json] [--window-releases N]\n       node cli.mjs --demo [--json]';
const args=process.argv.slice(2); let changes, releases, format='text', windowReleases=1, demo=false;
try {
  for(let i=0;i<args.length;i++) { const a=args[i]; if(a==='--help'){console.log(usage);process.exit(0);} else if(a==='--demo') demo=true; else if(a==='--json') format='json'; else if(['--changes','--releases','--format','--window-releases'].includes(a)) { const v=args[++i]; if(!v || v.startsWith('--')) throw Error('missing option value'); if(a==='--changes') changes=v; if(a==='--releases') releases=v; if(a==='--format') format=v; if(a==='--window-releases') {if(!/^[1-9]\d*$/.test(v) || !Number.isSafeInteger(Number(v))) throw Error('invalid window'); windowReleases=Number(v);} } else throw Error('unknown option '+a); }
  if(demo) { if(changes || releases) throw Error('--demo cannot be combined with input files'); changes=fileURLToPath(new URL('./fixtures/biased.json',import.meta.url)); releases=fileURLToPath(new URL('./fixtures/releases.json',import.meta.url)); }
  if(!changes || !releases || !['text','json'].includes(format)) throw Error('missing inputs or invalid format');
} catch(e) { console.error(e.message+'\n'+usage); process.exit(2); }
try {
  const result=analyze(JSON.parse(await readFile(changes,'utf8')),JSON.parse(await readFile(releases,'utf8')),windowReleases);
  if(format==='json') console.log(JSON.stringify(result,null,2)); else { const p=x=>(x*100).toFixed(1)+'%'; console.log('Request lineage coverage'); for(const r of result.releases) console.log(`${r.window_start_tag}–${r.tag}: ${r.changes} changes; linked count ${p(r.linked_count_share)}; linked lines ${p(r.linked_line_share)}; failure lines linked ${p(r.linked_failure_line_share)}, unlinked ${p(r.unlinked_failure_line_share)}; bias ${r.bias.flag}. ${r.bias.note}`); console.log(`Customer-linked count upper bound: ${p(result.summary.customer_linked_throughput_upper_bound_share)}; untraced inventory: ${result.summary.untraced_inventory_lines} lines; unreleased: ${result.summary.unreleased_changes} changes.`); }
} catch(e) {console.error('Invalid input: '+e.message);process.exit(1);}
