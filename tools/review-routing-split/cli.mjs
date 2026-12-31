#!/usr/bin/env node
import fs from 'node:fs';
import './engine.js';
const help = `Usage: node cli.mjs --input export.json [--snapshot ISO] [--sla-hours 4] [--min-n 20] [--size-cut 50] [--format text|json] [--html out.html]\n       node cli.mjs --demo [--json] [options]\n`;
function main(args) {
  let input, snapshot, html, format='text', slaHours=4, minN=20, sizeCut=50, demo=false;
  for(let i=0;i<args.length;i++) { const a=args[i]; if(a==='--help') {process.stdout.write(help);return;} if(a==='--demo') {demo=true;continue;} if(a==='--json') {format='json';continue;} if(!['--input','--snapshot','--html','--format','--sla-hours','--min-n','--size-cut'].includes(a) || !args[i+1] || args[i+1].startsWith('--')) {process.stderr.write(help);process.exitCode=2;return;} const v=args[++i]; if(a==='--input') input=v; if(a==='--snapshot') snapshot=v; if(a==='--html') html=v; if(a==='--format') format=v; if(a==='--sla-hours') slaHours=Number(v); if(a==='--min-n') minN=Number(v); if(a==='--size-cut') sizeCut=Number(v); }
  if ((!input && !demo) || (input && demo) || !['text','json'].includes(format) || !(slaHours>0) || !Number.isInteger(minN) || minN<1 || !Number.isFinite(sizeCut) || sizeCut<0) {process.stderr.write(help);process.exitCode=2;return;}
  try {
    const data=JSON.parse(fs.readFileSync(demo ? new URL('./fixtures/clean-single-vs-pool.json',import.meta.url) : input,'utf8'));
    const report=globalThis.RoutingSplit.analyze(data,{snapshot,slaHours,minN,sizeCut});
    const json=JSON.stringify(report,null,2)+'\n';
    if(html) {const page=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8'); fs.writeFileSync(html,page.replace('<!-- EMBED_REPORT -->', '<script type="application/json" id="embedded-report">'+JSON.stringify(report).replace(/</g,'\\u003c')+'</script>'));}
    if(format==='json') process.stdout.write(json); else {process.stdout.write(`${report.verdict}\n${report.rule}\n${report.recommendation}\nCensored: ${report.censored_count}\n`); for(const c of report.strata) process.stdout.write(`${c.size} ${c.mode}: n=${c.n}, T1 median/p90=${c.t1_median_hours ?? '—'}/${c.t1_p90_hours ?? '—'} h, T2 median=${c.t2_median_hours ?? '—'} h, merged/week=${c.merged_per_week?.toFixed(2) ?? '—'}\n`);}
  } catch(e) {process.stderr.write(`Error: ${e.message}\n`);process.exitCode=1;}
}
main(process.argv.slice(2));
