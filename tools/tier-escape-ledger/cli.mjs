#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildReport, readGit, sortedJSON, validatePolicy } from './src/ledger.mjs';
const dir = dirname(fileURLToPath(import.meta.url));
const help = `Tier Escape Ledger\n\nnode cli.mjs --demo [--json] [--out report.json] [--html report.html]\nnode cli.mjs (--repo PATH --since DATE --until DATE | --commits FILE) --policy FILE [--json] [--out FILE] [--html FILE]\n\nDates are UTC calendar dates (YYYY-MM-DD). Output defaults to JSON on stdout.\n`;
export function main(args) {
  let options = {};
  try {
    for (let i=0;i<args.length;i++) {
      const flag=args[i];
      if (['--help','--demo','--json'].includes(flag)) { if (options[flag]) throw Error('Duplicate option'); options[flag]=true; }
      else if (['--repo','--since','--until','--commits','--policy','--out','--html'].includes(flag) && args[i+1] && !args[i+1].startsWith('--')) { if (options[flag]) throw Error('Duplicate option'); options[flag]=args[++i]; }
      else throw Error('Unknown option or missing value: '+flag);
    }
    if (options['--help']) { process.stdout.write(help); return 0; }
    if (options['--demo']) {
      if (options['--repo'] || options['--commits'] || options['--policy'] || options['--since'] || options['--until']) throw Error('--demo cannot be combined with input options');
      options['--commits']=join(dir,'fixtures/commits-basic.json'); options['--policy']=join(dir,'fixtures/policy.json');
    }
    if (!options['--policy'] || Boolean(options['--repo']) === Boolean(options['--commits']) || (options['--repo'] && (!options['--since'] || !options['--until'])) || (options['--commits'] && (options['--since'] || options['--until']))) throw Error('Missing or conflicting input options');
    if (options['--repo'] && (![options['--since'],options['--until']].every(s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s) || options['--since'] > options['--until'])) throw Error('Invalid date window');
  } catch (e) { console.error(e.message+'\n'+help); return 1; }
  let policy;
  let policyText;
  try { policyText=readFileSync(options['--policy'],'utf8'); } catch(e) { console.error('Cannot read policy: '+e.message); return 2; }
  try { policy=JSON.parse(policyText); validatePolicy(policy); } catch(e) { console.error('Invalid policy: '+e.message); return 1; }
  let commits;
  try { commits = options['--repo'] ? readGit(options['--repo'],options['--since'],options['--until'],policy.escape_window_days) : JSON.parse(readFileSync(options['--commits'],'utf8')); } catch(e) { console.error('Cannot read commits: '+e.message); return 2; }
  let report;
  try { report=buildReport(commits,policy,options['--repo'] ? {since:options['--since'],until:options['--until']} : {}); } catch(e) { console.error('Invalid commits: '+e.message); return 2; }
  try {
    const json=sortedJSON(report);
    if (options['--out']) writeFileSync(options['--out'],json); else process.stdout.write(json);
    if (options['--html']) {
      const html=readFileSync(join(dir,'ui/index.html'),'utf8');
      const encoded=Buffer.from(json).toString('base64');
      writeFileSync(options['--html'],html.replace('<!-- EMBEDDED_REPORT -->',`<script>window.embeddedReport=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('${encoded}'),c=>c.charCodeAt(0))))<\/script>`));
    }
  } catch(e) { console.error('Cannot write report: '+e.message); return 2; }
  return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode=main(process.argv.slice(2));
