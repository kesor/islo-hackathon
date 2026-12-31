#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './core.js';
const usage = `Usage: node cli.mjs <export.json> [--followups file] [--window-days 14] [--rules file] [--format text|json|html] [--out path]\n       node cli.mjs --demo [--json]`;
function input(path, field) { try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) { throw new Error(`Invalid input: ${field}: ${e.message}`); } }
function main(args) {
 let file, followups, rules, out, format='text', days=14;
 for (let i=0;i<args.length;i++) { const a=args[i]; if (a==='--help') { console.log(usage); return; } else if (a==='--demo') file=fileURLToPath(new URL('./fixtures/rescued-and-clean.json', import.meta.url)); else if (a==='--json') format='json'; else if (['--followups','--window-days','--rules','--format','--out'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw new Error('Invalid input: '+a); const v=args[++i]; if(a==='--followups') followups=input(v,'followups'); if(a==='--rules') rules=input(v,'rules'); if(a==='--window-days') days=Number(v); if(a==='--format') format=v; if(a==='--out') out=v; } else if (a.startsWith('-') || file) throw new Error('Invalid input: '+a); else file=a; }
 if (!file) throw new Error('Invalid input: export.json'); if (!['text','json','html'].includes(format)) throw new Error('Invalid input: format');
 const report=globalThis.CheckEditWitness.analyze(input(file,'export.json'), {followups, rules, windowDays:days});
 let result; if (format==='json') result=JSON.stringify(report,null,2)+'\n'; else if (format==='text') result='Check Edit Witness\n'+Object.entries(report.summary).map(([k,v])=>`${k}: ${typeof v === 'object' && v !== null ? JSON.stringify(v) : v === null ? 'unknown' : v}`).join('\n')+'\n\nReleases\n'+report.releases.map(r=>`${r.release_tag}: ${r.fix_throughput} fixes, ${r.gate_rescues} rescued`).join('\n')+'\n\nChanges\n'+report.changes.map(r=>`${r.id}: ${r.classification} (${r.release_tag}), follow-up: ${r.follow_up_within_window}`).join('\n')+'\n'; else { const escaped=JSON.stringify(report,null,2).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); result='<!doctype html><html lang="en"><meta charset="utf-8"><title>Check Edit Witness report</title><h1>Check Edit Witness</h1><pre>'+escaped+'</pre></html>\n'; }
 if(out) writeFileSync(out,result); else process.stdout.write(result);
}
try { main(process.argv.slice(2)); } catch(e) { console.error(e.message); process.exitCode=e.message.startsWith('Invalid input:') ? 2 : 1; }
