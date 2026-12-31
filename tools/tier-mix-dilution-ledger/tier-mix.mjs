import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const tiers = ['low', 'standard', 'high'];
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export function analyze(prs, config, ceiling = 0.5) {
  if (!Array.isArray(prs)) throw Error('PRs must be an array');
  if (!config || !tiers.includes(config.default_tier) || !Array.isArray(config.rules)) throw Error('Invalid tier rules or default tier');
  if (typeof ceiling !== 'number' || !Number.isFinite(ceiling) || ceiling < 0 || ceiling > 1) throw Error('Ceiling must be between 0 and 1');
  const rules = config.rules.map(rule => {
    if (!rule || typeof rule.pattern !== 'string' || !tiers.includes(rule.tier)) throw Error('Invalid rule');
    return { regex: new RegExp(rule.pattern), tier: rule.tier };
  });
  const ids = new Set();
  const rows = prs.map(pr => {
    if (!pr || !((typeof pr.id === 'string' && pr.id.trim()) || (Number.isSafeInteger(pr.id) && pr.id >= 0))) throw Error('Invalid PR id');
    const id = String(pr.id);
    if (ids.has(id)) throw Error('Duplicate PR id');
    ids.add(id);
    if (typeof pr.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(pr.merged_at) || !Number.isFinite(Date.parse(pr.merged_at))) throw Error(`Invalid merged_at for ${id}`);
    // Reject calendar dates normalized by Date.parse (for example February 30).
    const date = pr.merged_at.slice(0, 10).split('-').map(Number);
    const calendar = new Date(Date.UTC(date[0], date[1] - 1, date[2]));
    if (calendar.getUTCFullYear() !== date[0] || calendar.getUTCMonth() !== date[1] - 1 || calendar.getUTCDate() !== date[2]) throw Error(`Invalid merged_at for ${id}`);
    if (typeof pr.customer_linked !== 'boolean' || !Array.isArray(pr.hunks) || !pr.hunks.length) throw Error(`Invalid PR ${id}`);
    const hunks = pr.hunks.map(h => {
      if (!h || typeof h.path !== 'string' || !h.path || !Number.isSafeInteger(h.lines) || h.lines < 0) throw Error(`Invalid hunk in ${id}`);
      return { path: h.path, lines: h.lines, tier: rules.find(r => r.regex.test(h.path))?.tier ?? config.default_tier };
    });
    const gated = hunks.some(h => h.tier !== 'low');
    const human_gated_lines = gated ? hunks.reduce((n, h) => n + h.lines, 0) : 0;
    const diluted_lines = gated ? hunks.filter(h => h.tier === 'low').reduce((n, h) => n + h.lines, 0) : 0;
    return { id, month: new Date(pr.merged_at).toISOString().slice(0, 7), customer_linked: pr.customer_linked, human_gated_lines, diluted_lines, paths: [...new Set(hunks.map(h => h.path))].sort(compare) };
  });
  const summarize = items => {
    const human_gated_lines = items.reduce((n, p) => n + p.human_gated_lines, 0);
    const diluted_lines = items.reduce((n, p) => n + p.diluted_lines, 0);
    const dilution = human_gated_lines ? diluted_lines / human_gated_lines : 0;
    return { human_gated_lines, diluted_lines, dilution, ceiling, verdict: human_gated_lines === 0 ? 'NO_GATE_LOAD' : dilution > ceiling ? 'DILUTED' : 'WITHIN_CEILING', freed_value_linked_lines: items.filter(p => p.customer_linked).reduce((n, p) => n + p.diluted_lines, 0), freed_failure_demand_lines: items.filter(p => !p.customer_linked).reduce((n, p) => n + p.diluted_lines, 0), mixed_prs: items.filter(p => p.diluted_lines > 0).length };
  };
  const months = [...new Set(rows.map(p => p.month))].sort(compare);
  return { overall: summarize(rows), windows: months.map(month => ({ month, ...summarize(rows.filter(p => p.month === month)) })), top_mixed_prs: rows.filter(p => p.diluted_lines > 0).sort((a, b) => b.diluted_lines - a.diluted_lines || compare(a.id, b.id)).map(({ id, paths, human_gated_lines, diluted_lines }) => ({ id, paths, human_gated_lines, diluted_lines })) };
}
export function main(args = process.argv.slice(2)) {
  try {
    let prsFile, rulesFile = resolve(dir, 'tier-rules.json'), ceiling = 0.5, json = false, demo = false;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--help') { console.log('Usage: node cli.mjs [--demo | --prs FILE] [--rules FILE] [--ceiling 0..1] [--json]'); return 0; }
      if (arg === '--json') json = true;
      else if (arg === '--demo') demo = true;
      else if (['--prs', '--rules', '--ceiling'].includes(arg)) {
        const value = args[++i]; if (!value || value.startsWith('--')) throw Error(`Missing value for ${arg}`);
        if (arg === '--prs') prsFile = value; else if (arg === '--rules') rulesFile = value; else { if (!value.trim()) throw Error('Invalid ceiling'); ceiling = Number(value); }
      } else throw Error(`Unknown argument: ${arg}`);
    }
    if (demo && prsFile) throw Error('Choose --demo or --prs');
    if (demo) prsFile = resolve(dir, 'fixtures/merged-prs.json');
    if (!prsFile) throw Error('Provide --prs or --demo');
    const report = analyze(JSON.parse(readFileSync(prsFile, 'utf8')), JSON.parse(readFileSync(rulesFile, 'utf8')), ceiling);
    if (json) console.log(JSON.stringify(report, null, 2));
    else {
      const o = report.overall;
      console.log(`Verdict: ${o.verdict}\nHuman-gated lines: ${o.human_gated_lines}\nDiluted lines: ${o.diluted_lines} (${(o.dilution * 100).toFixed(1)}%; ceiling ${(ceiling * 100).toFixed(1)}%)\nFreed customer-linked: ${o.freed_value_linked_lines}\nFreed failure-demand: ${o.freed_failure_demand_lines}\nMixed PRs: ${o.mixed_prs}`);
      for (const w of report.windows) console.log(`${w.month}: ${w.diluted_lines}/${w.human_gated_lines} ${w.verdict}`);
      for (const p of report.top_mixed_prs) console.log(`PR ${p.id}: ${p.diluted_lines}/${p.human_gated_lines} — ${p.paths.join(', ')}`);
    }
    return 0;
  } catch (error) { console.error(`Error: ${error.message}`); return 1; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
