#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node cli.mjs (--demo | --changes <jsonl> --policy <json>) [--repair-window-days N] [--json] [--help]';
const identity = /^(author|reviewer|approver|assignee|login)$/i;
function countIdentities(value) {
  if (!value || typeof value !== 'object') return 0;
  return Object.entries(value).reduce((n, [k, v]) => n + (identity.test(k) ? 1 : countIdentities(v)), 0);
}
const date = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v)) ? Date.parse(v) : NaN;
const ratio = (a,b) => b ? a / b : 0;
function fail(message) { throw new Error(message); }
export function report(jsonl, policy, windowOverride) {
  if (!policy || !Array.isArray(policy.tiers) || !policy.tiers.length || policy.tiers.some(x => typeof x !== 'string' || !x) || new Set(policy.tiers).size !== policy.tiers.length || !policy.tiers.includes(policy.default_tier) || !Array.isArray(policy.path_rules) || policy.path_rules.some(r => !r || typeof r.prefix !== 'string' || !policy.tiers.includes(r.tier))) fail('invalid tier policy');
  const days = windowOverride ?? policy.repair_window_days ?? 30;
  const ceiling = policy.low_tier_repair_rate_ceiling ?? 0;
  if (!Number.isFinite(days) || days < 0 || !Number.isFinite(ceiling) || ceiling < 0 || ceiling > 1) fail('invalid policy threshold or repair window');
  let dropped = 0;
  const rows = [];
  for (const [i, line] of jsonl.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line);
      if (!r || typeof r !== 'object' || Array.isArray(r) || !['string','number'].includes(typeof r.id) || String(r.id).trim() === '' || !Number.isFinite(date(r.merged_at)) || !Array.isArray(r.paths) || !r.paths.length || r.paths.some(p => typeof p !== 'string' || !p)) fail('requires id, valid merged_at and nonempty paths array');
      if (r.approved_at != null && (!Number.isFinite(date(r.approved_at)) || !Number.isFinite(date(r.requested_at)) || date(r.approved_at) < date(r.requested_at) || date(r.approved_at) > date(r.merged_at))) fail('invalid request or approval timestamps');
      if (r.customer_linked != null && typeof r.customer_linked !== 'boolean') fail('customer_linked must be boolean');
      if (r.repairs != null && !['string','number'].includes(typeof r.repairs)) fail('repairs must be an id');
      dropped += countIdentities(r);
      let tier = policy.default_tier, max = -1;
      for (const path of r.paths) {
        const matches = policy.path_rules.filter(rule => path.startsWith(rule.prefix));
        const longest = Math.max(-1, ...matches.map(rule => rule.prefix.length));
        for (const rule of matches.filter(rule => rule.prefix.length === longest)) max = Math.max(max, policy.tiers.indexOf(rule.tier));
      }
      if (max >= 0) tier = policy.tiers[max];
      rows.push({ id: String(r.id), merged: date(r.merged_at), tier, hours: r.approved_at == null ? 0 : (date(r.approved_at) - date(r.requested_at)) / 3600000, customer: r.customer_linked === true, repairs: r.repairs == null ? null : String(r.repairs) });
    } catch (e) { fail(`line ${i + 1}: ${e.message}`); }
  }
  const byId = new Map();
  for (const r of rows) { if (byId.has(r.id)) fail('duplicate change id'); byId.set(r.id, r); }
  const repaired = new Set();
  for (const r of rows) {
    const target = byId.get(r.repairs);
    if (target && target !== r && target.repairs === null && r.merged >= target.merged && r.merged - target.merged <= days * 86400000) repaired.add(target.id);
  }
  const totalHours = rows.reduce((n,r) => n+r.hours,0);
  const customerHours = rows.reduce((n,r) => n+(r.customer ? r.hours : 0),0);
  const tiers = policy.tiers.map(tier => {
    const group = rows.filter(r => r.tier === tier), originals = group.filter(r => r.repairs === null);
    const hours = group.reduce((n,r) => n+r.hours,0), customer = group.reduce((n,r) => n+(r.customer ? r.hours : 0),0);
    const repairCount = originals.filter(r => repaired.has(r.id)).length;
    const changeShare = ratio(group.length, rows.length), gateShare = ratio(hours,totalHours);
    return { tier, changes: group.length, change_share: changeShare, gate_hours: hours, gate_hour_share: gateShare, load_ratio: changeShare ? gateShare / changeShare : 0, customer_gate_hours: customer, customer_gate_hour_share: ratio(customer, totalHours), customer_share_of_tier_hours: ratio(customer, hours), original_changes: originals.length, repaired_changes: repairCount, repair_rate: ratio(repairCount, originals.length) };
  });
  const low = tiers[0];
  return { schema: 'gate-load-ledger/v1', totals: { changes: rows.length, gate_hours: totalHours, customer_gate_hours: customerHours, identity_fields_dropped: dropped, repair_window_days: days }, tiers, verdicts: low.repair_rate > ceiling ? [{ code: 'low-tier-leaks-repairs', tier: low.tier, repair_rate: low.repair_rate, ceiling }] : [] };
}
export function main(args) {
  let demo = false, json = false, changes, policy, window;
  for (let i=0; i<args.length; i++) {
    const a=args[i];
    if (a === '--help') { console.log(usage); return; }
    if (a === '--demo') demo=true;
    else if (a === '--json') json=true;
    else if (['--changes','--policy','--repair-window-days'].includes(a)) {
      const v=args[++i]; if (!v || v.startsWith('--')) fail(`missing value for ${a}`);
      if (a === '--changes') changes=v; else if (a === '--policy') policy=v; else { if (!/^(?:\d+\.?\d*|\.\d+)$/.test(v)) fail('invalid repair window'); window=Number(v); }
    } else fail(`unknown option: ${a}`);
  }
  if (demo && (changes || policy) || !demo && (!changes || !policy)) fail('provide --demo or both --changes and --policy');
  const result = report(readFileSync(demo ? join(here,'fixtures/changes.jsonl') : changes,'utf8'), JSON.parse(readFileSync(demo ? join(here,'fixtures/tier-policy.json') : policy,'utf8')), window);
  if (json) console.log(JSON.stringify(result,null,2));
  else {
    console.log(`${result.schema}\nChanges: ${result.totals.changes} | Gate hours: ${result.totals.gate_hours.toFixed(2)} | Identity fields dropped: ${result.totals.identity_fields_dropped}`);
    console.log('Tier       Changes   Hours   Gate share   Load ratio   Customer share*   Repair rate');
    for (const t of result.tiers) console.log(`${t.tier.padEnd(10)} ${String(t.changes).padStart(7)} ${t.gate_hours.toFixed(2).padStart(7)} ${(100*t.gate_hour_share).toFixed(1).padStart(10)}% ${t.load_ratio.toFixed(2).padStart(12)} ${(100*t.customer_gate_hour_share).toFixed(1).padStart(16)}% ${(100*t.repair_rate).toFixed(1).padStart(12)}%`);
    console.log('* Customer-linked hours as a share of all gate hours.');
    for (const v of result.verdicts) console.log(`Verdict: ${v.code} (${v.tier}: ${(100*v.repair_rate).toFixed(1)}% > ${(100*v.ceiling).toFixed(1)}%)`);
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file://${process.argv[1]}`))) {
  try { main(process.argv.slice(2)); } catch(e) { console.error(`${e.message}\n${usage}`); process.exitCode=2; }
}
