#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { manifestFile, loadSnapshots, reportFromSnapshots } from './core.mjs';
const help=`Contract Rework Ratio\nUsage: node cli.mjs --repo PATH --manifest PATH [--window N] [--from TAG] [--to TAG] [--format json|md|html] [--out PATH]\n       node cli.mjs --demo [--json] [--format json|md|html]\n`;
function escapeHtml(s) { return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function markdown(r) { return `# Contract Rework Ratio\n\n| Release | Value | Rework | Unlinked | Ratio |\n| --- | ---: | ---: | ---: | ---: |\n${r.releases.map(x=>`| ${x.tag.replaceAll('|','\\|')} | ${x.value_symbols.length} | ${x.rework_symbols.length} | ${x.unlinked_symbols.length} | ${(100*x.rework_ratio).toFixed(1)}% |`).join('\n')}\n\n## Hotspots\n\n${r.hotspots.map(h=>`- ${h.surface} / ${h.symbol}: ${h.changes} (${h.releases.join(', ')})`).join('\n') || 'None.'}\n`; }
function html(r) { const ui=readFileSync(new URL('../ui/index.html',import.meta.url),'utf8'); return ui.replace('<!-- EMBEDDED_REPORT -->',`<script type="application/json" id="embedded-report">${JSON.stringify(r).replace(/</g,'\\u003c')}</script>`); }
export function main(argv) {
  let opt={format:'json',window:'2'};
  try {
    for(let i=0;i<argv.length;i++) { const a=argv[i]; if(a==='--help') { process.stdout.write(help); return 0; } if(a==='--demo'||a==='--json') { opt[a.slice(2)]=true; continue; } if(!['--repo','--manifest','--window','--from','--to','--format','--out'].includes(a)||!argv[i+1]||argv[i+1].startsWith('--')) throw Error(`Invalid option: ${a}`); opt[a.slice(2)]=argv[++i]; }
    if(opt.json) opt.format='json'; if(!['json','md','html'].includes(opt.format)||!/^\d+$/.test(opt.window)||Number(opt.window)<1||!Number.isSafeInteger(Number(opt.window))) throw Error('Invalid format or window');
    let snapshots;
    if(opt.demo) snapshots=JSON.parse(readFileSync(new URL('../fixtures/snapshots.json',import.meta.url),'utf8'));
    else { if(!opt.repo||!opt.manifest) throw Error('Both --repo and --manifest are required'); const surfaces=manifestFile(opt.manifest); try { snapshots=loadSnapshots(opt.repo,surfaces); } catch(e) { console.error(e.message); return 2; } }
    const report=reportFromSnapshots(snapshots,Number(opt.window),opt.from,opt.to); const output=opt.format==='json'?JSON.stringify(report,null,2)+'\n':opt.format==='md'?markdown(report):html(report);
    if(opt.out) writeFileSync(opt.out,output); else process.stdout.write(output); return 0;
  } catch(e) { console.error(e.message); return 1; }
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) process.exitCode=main(process.argv.slice(2));
