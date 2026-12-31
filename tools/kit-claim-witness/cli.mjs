#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {analyze} from './lib/witness.mjs';
const usage = 'Usage: node cli.mjs --prs <file> [--as-of <ISO8601>] [--format json|text] [--out <file>]\n       node cli.mjs --demo [--json]';
let file = '(arguments)';
try {
  const args = process.argv.slice(2); let asOf, format = 'json', out, demo = false, json = false, prs;
  for (let i=0;i<args.length;i++) { const a=args[i]; if (a === '--help') { console.log(usage); process.exit(0); } else if (a === '--demo') demo=true; else if (a === '--json') json=true; else if (['--prs','--as-of','--format','--out'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(a); const v=args[++i]; if(a==='--prs') prs=v; if(a==='--as-of') asOf=v; if(a==='--format') format=v; if(a==='--out') out=v; } else throw Error(a); }
  if (demo && prs) throw Error('--demo and --prs');
  if (!demo && !prs) throw Error('--prs');
  if (!['json','text'].includes(format)) throw Error('--format');
  if (json) format='json';
  file = demo ? fileURLToPath(new URL('./fixtures/sample-prs.json', import.meta.url)) : prs;
  let input; try { input=JSON.parse(readFileSync(file,'utf8')); } catch { throw Error('JSON'); }
  const result=analyze(input, asOf);
  const output=format === 'json' ? JSON.stringify(result,null,2)+'\n' : `As of: ${result.as_of ?? 'unknown'}\n` + Object.entries(result.cohorts).map(([k,v]) => `${k}: ${v.n} PRs, ${v.merged} merged, first-round yield ${v.first_round_yield === null ? 'n/a' : (v.first_round_yield*100).toFixed(1)+'%'}, mean rounds ${v.mean_rounds ?? 'n/a'}`).join('\n') + `\nUnwitnessed claim rate: ${result.totals.unwitnessed_claim_rate === null ? 'n/a' : (result.totals.unwitnessed_claim_rate*100).toFixed(1)+'%'}\n` + result.holds.map(h => `Hold ${h.pr_id} (${h.area}): ${h.unwitnessed_claims.join(', ') || 'no missing claims'}`).join('\n') + '\n';
  if(out) writeFileSync(out,output); else process.stdout.write(output);
} catch(e) { console.error(`${file}: ${e.message}`); process.exitCode=2; }
