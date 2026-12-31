#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

export function classify(message) {
  if (message == null || !message.trim()) return 'MISSING';
  const quoted = /`[^`\n]+`|"[^"\n]+"|'[^'\n]+'/.test(message);
  const causal = /\b(?:because|since|so that|in order to|to avoid|to prevent)\b\s+\S/i.test(message);
  return quoted && causal ? 'ACTIONABLE' : 'BARE';
}
export function audit(checks, diff, links = {}) {
  if (!Array.isArray(checks)) throw Error('checks must be an array');
  if (typeof diff !== 'string') throw Error('diff must be text');
  if (!links || Array.isArray(links) || typeof links !== 'object' || Object.values(links).some(v => typeof v !== 'string' || !v.trim())) throw Error('links must map SHAs to customer-request IDs');
  const ids = new Set();
  const rules = checks.map(c => {
    if (!c || typeof c.id !== 'string' || !c.id.trim() || typeof c.pattern !== 'string' || (c.message != null && typeof c.message !== 'string') || (c.codifiedAt != null && typeof c.codifiedAt !== 'string')) throw Error('invalid check: expected id, pattern, message and codifiedAt strings');
    if (ids.has(c.id)) throw Error(`duplicate rule ${c.id}`); ids.add(c.id);
    let regex; try { regex = new RegExp(c.pattern); } catch (e) { throw Error(`invalid regex for rule ${c.id}: ${e.message}`); }
    return { id: c.id, pattern: c.pattern, message: c.message ?? '', codifiedAt: c.codifiedAt ?? null, class: classify(c.message), fires: 0, linkedFires: 0, unlinkedFires: 0, regex };
  });
  let sha = null, inHunk = false;
  for (const line of diff.split(/\r?\n/)) {
    const commit = /^(?:commit |From )([0-9a-f]{7,40})(?:\s|$)/i.exec(line);
    if (commit) { sha = commit[1].toLowerCase(); inHunk = false; continue; }
    if (/^diff --git /.test(line)) { inHunk = false; continue; }
    if (/^@@ /.test(line)) { inHunk = true; continue; }
    if (!inHunk || !line.startsWith('+')) continue;
    const linked = sha && Object.keys(links).some(key => key.toLowerCase() === sha && links[key]);
    for (const rule of rules) if (rule.regex.test(line.slice(1))) { rule.fires++; if (linked) rule.linkedFires++; else rule.unlinkedFires++; }
  }
  const totals = { rules: rules.length, fires: 0, linkedFires: 0, unlinkedFires: 0, byClass: {} };
  for (const name of ['ACTIONABLE', 'BARE', 'MISSING']) totals.byClass[name] = { rules: 0, fires: 0, linkedFires: 0, unlinkedFires: 0 };
  for (const rule of rules) {
    delete rule.regex;
    rule.verdict = !rule.fires ? 'DORMANT' : rule.class === 'ACTIONABLE' ? 'KEEP' : 'REWRITE_MESSAGE';
    const group = totals.byClass[rule.class]; group.rules++;
    for (const k of ['fires', 'linkedFires', 'unlinkedFires']) { totals[k] += rule[k]; group[k] += rule[k]; }
  }
  return { version: 1, rules, totals };
}
export function overlay(report) {
  const nodes = report.rules.map((r, i) => ({ id: i + 1, type: 'card', x: (i % 3) * 320, y: Math.floor(i / 3) * 180, header: r.id, text: `${r.class}: ${r.fires} fires (${r.linkedFires} linked, ${r.unlinkedFires} unlinked)`, status: r.verdict }));
  return { version: 6, nodes, links: [], nextNodeId: nodes.length + 1, nextLinkId: 1 };
}
export function markdown(report) {
  const escape = s => String(s).replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');
  return ['| Rule | Class | Fires | Unlinked fires | Verdict |', '| --- | --- | ---: | ---: | --- |', ...report.rules.map(r => `| ${escape(r.id)} | ${r.class} | ${r.fires} | ${r.unlinkedFires} | ${r.verdict} |`)].join('\n');
}
const usage = 'Usage: node cli.mjs --checks checks.json --diff window.diff [--links links.json] [--out-json report.json] [--out-overlay diagram.json] [--json]\n       node cli.mjs --demo [--json]';
function main(args) {
  if (args.includes('--help')) { console.log(usage); return; }
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (key === '--demo' || key === '--json') { if (opts[key]) throw Error(`duplicate ${key}`); opts[key] = true; continue; }
    if (!['--checks', '--diff', '--links', '--out-json', '--out-overlay'].includes(key) || !args[i + 1] || args[i + 1].startsWith('--') || opts[key]) throw Error(`invalid argument ${key}`);
    opts[key] = args[++i];
  }
  const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
  if (opts['--demo']) { if (opts['--checks'] || opts['--diff'] || opts['--links']) throw Error('--demo cannot be combined with input paths'); opts['--checks'] = join(fixtures, 'checks.json'); opts['--diff'] = join(fixtures, 'window.diff'); opts['--links'] = join(fixtures, 'links.json'); }
  if (!opts['--checks'] || !opts['--diff']) throw Error('both --checks and --diff are required');
  if (opts['--out-json'] && opts['--out-overlay'] && resolve(opts['--out-json']) === resolve(opts['--out-overlay'])) throw Error('output paths must differ');
  const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
  const report = audit(readJSON(opts['--checks']), readFileSync(opts['--diff'], 'utf8'), opts['--links'] ? readJSON(opts['--links']) : {});
  const json = JSON.stringify(report, null, 2) + '\n';
  if (opts['--out-json']) writeFileSync(opts['--out-json'], json);
  if (opts['--out-overlay']) writeFileSync(opts['--out-overlay'], JSON.stringify(overlay(report), null, 2) + '\n');
  console.log(opts['--json'] ? json.trimEnd() : markdown(report));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 2; } }
