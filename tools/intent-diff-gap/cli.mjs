#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { analyze, renderHtml } from './src/core.mjs';

const usage = `Usage: node cli.mjs --demo [--json] [--html out.html] [--fail-on-gap]
       node cli.mjs analyze input.json [--json] [--html out.html] [--fail-on-gap]
       node cli.mjs --help`;
export async function main(args) {
  if (args.length === 1 && args[0] === '--help') { console.log(usage); return 0; }
  let source;
  if (args[0] === '--demo') { source = fileURLToPath(new URL('./fixtures/prs.json', import.meta.url)); args = args.slice(1); }
  else if (args[0] === 'analyze' && args[1] && !args[1].startsWith('--')) { source = args[1]; args = args.slice(2); }
  else { console.error(usage); return 64; }
  let json = false, fail = false, html = null;
  while (args.length) {
    const option = args.shift();
    if (option === '--json' && !json) json = true;
    else if (option === '--fail-on-gap' && !fail) fail = true;
    else if (option === '--html' && html === null && args[0] && !args[0].startsWith('--')) html = args.shift();
    else { console.error(usage); return 64; }
  }
  let data;
  try { data = analyze(JSON.parse(await readFile(source, 'utf8'))); }
  catch (error) { console.error(`Bad input: ${error.message}`); return 65; }
  if (html) {
    try { await writeFile(html, renderHtml(data), 'utf8'); }
    catch (error) { console.error(`Cannot write HTML report: ${error.message}`); return 1; }
  }
  if (json) console.log(JSON.stringify(data, null, 2));
  else {
    const show = n => n === null ? 'n/a' : n.toFixed(3);
    console.log(`PRs: ${data.total}; released: ${data.released_count}; held back: ${data.held_back_count}\nYield — baseline: ${show(data.baseline_yield)}, released: ${show(data.released_yield)}, held back: ${show(data.held_back_yield)}\nHistorical change-request rounds on held-back PRs: ${data.held_back_rounds} of ${data.total_rounds}`);
    for (const pr of data.prs) console.log(`${String(pr.id)}: ${pr.classification} (${pr.verdict}) — ${pr.reasons.join('; ')}`);
  }
  return fail && data.held_back_count ? 2 : 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
