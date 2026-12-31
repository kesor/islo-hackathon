#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import './analysis.js';
const help = `Tier Cutoff Crowding
Usage: node cli.mjs (--input <json> | --demo) [--cutoff 40] [--band 0.25] [--sibling-hours 48] [--json]
Input is a JSON array of merged changes. See README.md for the detection rules.`;
try {
  const args = process.argv.slice(2), opts = {}, seen = new Set(); let input, demo = false, json = false, showHelp = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (seen.has(arg)) throw new Error(`duplicate option: ${arg}`); seen.add(arg);
    if (arg === '--help') showHelp = true;
    else if (arg === '--demo') demo = true;
    else if (arg === '--json') json = true;
    else if (['--input', '--cutoff', '--band', '--sibling-hours'].includes(arg)) {
      const value = args[++i]; if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${arg}`);
      if (arg === '--input') input = value;
      else { if (!value.trim() || !Number.isFinite(Number(value))) throw new Error(`invalid value for ${arg}`); opts[{'--cutoff':'cutoff','--band':'band','--sibling-hours':'siblingHours'}[arg]] = Number(value); }
    } else throw new Error(`unknown option: ${arg}`);
  }
  if (showHelp) console.log(help);
  else {
    if (!!input === demo) throw new Error('choose exactly one of --input or --demo');
    const source = demo ? new URL('./fixtures/merged-changes.json', import.meta.url) : input;
    const result = globalThis.TierCutoffCrowding.analyze(JSON.parse(await readFile(source, 'utf8')), opts);
    if (json) console.log(JSON.stringify(result, null, 2));
    else {
      const d = result.density;
      console.log(`Changes: ${result.changes.length}; sensitive excluded: ${d.excluded_sensitive}`);
      console.log(`Cutoff ${d.cutoff}: ${d.below} below in [${d.lower}, ${d.cutoff}), ${d.above} above in [${d.cutoff}, ${d.upper})`);
      console.log(`Crowding: ${d.crowded ? 'flagged' : 'not flagged'}; possible split series: ${result.series.length}`);
      for (const s of result.series) console.log(`  ${s.ids.join(', ')} (${s.total_size} lines; ${s.shared_files.join(', ')})`);
    }
  }
} catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; }
