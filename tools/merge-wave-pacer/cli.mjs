#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { analyze } = createRequire(import.meta.url)('./core.js');
const usage = `Usage: node cli.mjs (--events FILE | --git [REPOSITORY] | --demo) [--window days|weeks] [--wave-threshold NUMBER] [--customer-pattern REGEX] [--failure-pattern REGEX] [--format text|json|html] [--json] [--out FILE]\n`;
export function main(args = process.argv.slice(2)) {
  try {
    const o = {window:'weeks',format:'text'}, sources = [];
    for (let i=0; i<args.length; i++) {
      const a=args[i];
      if (a==='--help') { process.stdout.write(usage); return 0; }
      if (a==='--demo') { sources.push('demo'); continue; }
      if (a==='--json') { o.format='json'; continue; }
      if (a==='--git') { sources.push('git'); o.git = args[i+1] && !args[i+1].startsWith('--') ? args[++i] : '.'; continue; }
      const names={'--events':'events','--window':'window','--wave-threshold':'threshold','--customer-pattern':'customerPattern','--failure-pattern':'failurePattern','--format':'format','--out':'out'};
      if (!names[a] || !args[i+1] || args[i+1].startsWith('--')) throw new Error('Unknown option or missing value: '+a);
      o[names[a]]=args[++i]; if(a==='--events') sources.push('events');
    }
    if (sources.length!==1) throw new Error('Choose exactly one of --events, --git, or --demo');
    if (!['days','weeks'].includes(o.window) || !['text','json','html'].includes(o.format)) throw new Error('Invalid window or format');
    if (o.threshold !== undefined) o.threshold=Number(o.threshold);
    let events;
    if (sources[0]==='git') {
      const log=execFileSync('git',['-C',o.git,'log','--merges','--first-parent','-m','--numstat','--format=@@%H%x09%cI%x09%s'],{encoding:'utf8'});
      events=log.split('\n').reduce((a,line)=>{ if(line.startsWith('@@')) {const [id,date,...title]=line.slice(2).split('\t'); a.push({id,branch:'',title:title.join('\t'),opened_at:date,ready_at:date,merged_at:date,lines_changed:0,author_hash:''});} else if(a.length) {const m=line.match(/^(\d+|-)\t(\d+|-)\t/); if(m) a.at(-1).lines_changed+=(+m[1]||0)+(+m[2]||0);} return a;},[]);
      o.degraded=true;
    } else events=JSON.parse(readFileSync(sources[0]==='demo' ? fileURLToPath(new URL('./fixtures/wave-repo.json',import.meta.url)) : o.events,'utf8'));
    const report=analyze(events,o);
    let output;
    if(o.format==='json') output=JSON.stringify(report,null,2)+'\n';
    else if(o.format==='html') { const escaped=JSON.stringify(report,null,2).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); output='<!doctype html><html lang="en"><meta charset="utf-8"><title>Merge Wave Pacer report</title><h1>Merge Wave Pacer</h1><pre>'+escaped+'</pre></html>\n'; }
    else output=`Verdict: ${report.verdict}\nDispersion: ${report.dispersion ?? 'n/a'}\nWave line share: ${report.wave_line_share ?? 'n/a'}\nCustomer share (wave / smooth): ${report.customer_share_wave ?? 'n/a'} / ${report.customer_share_smooth ?? 'n/a'}\nRope ceiling: ${report.rope_ceiling ?? 'n/a'}\nDegraded inputs: ${report.degraded_inputs}\n`;
    if(o.out) writeFileSync(o.out,output); else process.stdout.write(output);
    return report.verdict==='wave' && report.rope_ceiling!==null ? 2 : 0;
  } catch(e) { console.error('Error: '+e.message); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode=main();
