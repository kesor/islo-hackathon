#!/usr/bin/env node
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const TIERS = ['low', 'medium', 'high'];
const DAY = 86400000;
const fail = m => { throw new Error(m); };
const time = (v, label) => { if (typeof v !== 'string' || !Number.isFinite(Date.parse(v))) fail(`Invalid ${label}`); return Date.parse(v); };
const tier = (v, label) => { const i = TIERS.indexOf(v); if (i < 0) fail(`Unknown tier in ${label}: ${v}`); return i; };
export function globMatch(pattern, value) {
  let re = '^';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') {
      if (pattern[i + 1] === '*') { i++; if (pattern[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
      else re += '[^/]*';
    } else re += c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(re + '$').test(value);
}
export function snapshotAt(snapshots, at) {
  const t = typeof at === 'number' ? at : time(at, 'snapshot lookup time');
  return snapshots.filter(s => time(s.effective_at, 'effective_at') <= t).sort((a,b) => Date.parse(b.effective_at)-Date.parse(a.effective_at))[0] ?? null;
}
export function requiredTier(snapshot, change) {
  let result = tier(snapshot.default_tier, 'default_tier');
  for (const file of change.files) for (const rule of snapshot.rules) if (globMatch(rule.glob, file)) result = Math.max(result, tier(rule.tier, 'rule'));
  if (change.lines_changed > snapshot.escalate_over_lines) result = Math.max(result, TIERS.length - 1);
  return TIERS[result];
}
export function analyze(input) {
  if (!input || typeof input !== 'object') fail('Input must be an object');
  const asOf = time(input.as_of, 'as_of');
  const p = input.policy;
  if (!p || !Number.isFinite(p.max_repair_ratio) || p.max_repair_ratio < 0 || p.max_repair_ratio > 1) fail('Invalid policy.max_repair_ratio');
  if (!Number.isFinite(p.repair_window_days) || p.repair_window_days <= 0) fail('Invalid policy.repair_window_days');
  if (!Array.isArray(p.snapshots) || !p.snapshots.length) fail('Policy snapshots must be non-empty');
  if (!Array.isArray(input.changes)) fail('changes must be an array');
  const ids = new Set();
  for (const s of p.snapshots) {
    if (!s.id || ids.has(s.id)) fail(`Duplicate or missing snapshot id: ${s.id}`); ids.add(s.id);
    time(s.effective_at, 'effective_at'); tier(s.default_tier, 'default_tier');
    if (!Number.isFinite(s.escalate_over_lines) || s.escalate_over_lines < 0) fail('Invalid escalate_over_lines');
    if (!Array.isArray(s.rules)) fail('Invalid rules');
    for (const r of s.rules) { if (typeof r.glob !== 'string' || !r.glob) fail('Invalid rule glob'); tier(r.tier, 'rule'); }
  }
  const snapshots = [...p.snapshots].sort((a,b) => Date.parse(a.effective_at)-Date.parse(b.effective_at));
  for (let i=1;i<snapshots.length;i++) if (Date.parse(snapshots[i].effective_at) === Date.parse(snapshots[i-1].effective_at)) fail('Duplicate snapshot effective_at');
  ids.clear();
  for (const c of input.changes) {
    if (typeof c.id !== 'string' || !c.id || ids.has(c.id)) fail(`Duplicate or missing change id: ${c.id}`); ids.add(c.id);
    const started = time(c.started_at, 'started_at'), merged = time(c.merged_at, 'merged_at');
    if (started > merged) fail(`Change ${c.id} starts after merge`);
    tier(c.gated_tier, 'gated_tier');
    if (!Array.isArray(c.files) || !c.files.length || c.files.some(f => typeof f !== 'string' || !f)) fail(`Invalid files for ${c.id}`);
    if (!Number.isFinite(c.lines_changed) || c.lines_changed < 0) fail(`Invalid lines_changed for ${c.id}`);
    if (c.repair_of != null && (typeof c.repair_of !== 'string' || !c.repair_of)) fail(`Invalid repair_of for ${c.id}`);
    if (c.customer_ref != null && (typeof c.customer_ref !== 'string' || !c.customer_ref)) fail(`Invalid customer_ref for ${c.id}`);
  }
  const changes = input.changes.filter(c => Date.parse(c.merged_at) <= asOf);
  const windowMs = p.repair_window_days * DAY;
  const repairsFor = c => changes.filter(r => r.repair_of === c.id && Date.parse(r.merged_at) >= Date.parse(c.merged_at) && Date.parse(r.merged_at) <= Date.parse(c.merged_at) + windowMs);
  const flags = [];
  for (const c of changes) {
    const s = snapshotAt(snapshots, c.merged_at);
    if (!s) { flags.push({id:c.id, reason:'NO_ACTIVE_POLICY', merged_at:c.merged_at}); continue; }
    const required = requiredTier(s,c);
    if (tier(c.gated_tier,'gated_tier') < tier(required,'required')) flags.push({id:c.id, reason:'GATE_BELOW_POLICY', merged_at:c.merged_at, gated_tier:c.gated_tier, required_tier:required, snapshot_id:s.id});
  }
  const transitions = [];
  for (let i=1; i<snapshots.length; i++) {
    const current = snapshots[i], previous = snapshots[i-1], start = Date.parse(current.effective_at), end = i+1 < snapshots.length ? Math.min(asOf, Date.parse(snapshots[i+1].effective_at)) : asOf;
    if (start > asOf) continue;
    const inWindow = changes.filter(c => Date.parse(c.merged_at) >= start && (i+1 < snapshots.length && end === Date.parse(snapshots[i+1].effective_at) ? Date.parse(c.merged_at) < end : Date.parse(c.merged_at) <= end) && !c.repair_of);
    const relaxed = inWindow.filter(c => tier(requiredTier(current,c),'current') < tier(requiredTier(previous,c),'previous'));
    const mature = relaxed.filter(c => Date.parse(c.merged_at) + windowMs <= asOf);
    const repaired = relaxed.filter(c => repairsFor(c).length > 0);
    const matureRepaired = mature.filter(c => repairsFor(c).length > 0);
    const linked = relaxed.filter(c => c.customer_ref);
    const ratio = mature.length ? matureRepaired.length / mature.length : null;
    const duration = Math.max(0,end-start);
    const baselineChanges = changes.filter(c => !c.repair_of && Date.parse(c.merged_at) >= Math.max(Date.parse(previous.effective_at),start-duration) && Date.parse(c.merged_at) < start);
    const baseMature = baselineChanges.filter(c => Date.parse(c.merged_at)+windowMs <= asOf);
    const baselineRatio = baseMature.length ? baseMature.filter(c => repairsFor(c).length).length / baseMature.length : null;
    const verdict = !relaxed.length ? 'NO_RELAXED_MERGES' : ratio !== null && ratio > p.max_repair_ratio ? 'LEAKED' : mature.length < relaxed.length ? 'IMMATURE' : 'WITHIN_LIMIT';
    transitions.push({snapshot_id:current.id, previous_snapshot_id:previous.id, start:current.effective_at, end:new Date(end).toISOString(), verdict, merged:inWindow.length, relaxed:relaxed.length, repaired:repaired.length, linked:linked.length, cleared:linked.filter(c => !repairsFor(c).length).length, failure_demand:relaxed.reduce((n,c)=>n+repairsFor(c).length,0), mature:mature.length, immature:relaxed.length-mature.length, mature_repaired:matureRepaired.length, mature_repair_ratio:ratio, max_repair_ratio:p.max_repair_ratio, baseline:{merged:baselineChanges.length, mature:baseMature.length, repair_ratio:baselineRatio}, gate_below_policy:flags.filter(f=>f.reason==='GATE_BELOW_POLICY' && f.snapshot_id===current.id).length, relaxed_change_ids:relaxed.map(c=>c.id)});
  }
  return {version:1, as_of:input.as_of, repair_window_days:p.repair_window_days, transitions, flagged_changes:flags};
}
const usage = 'Usage: node cli.mjs analyze --input <events.json> [--json] [--out <report.json>] [--fail-on-leak]\n       node cli.mjs --demo [--json] [--out <report.json>] [--fail-on-leak]';
function main(args) {
  if (args.includes('--help')) { console.log(usage); return 0; }
  let demo = false, input, out, json = false, failOnLeak = false;
  if (args[0] === 'analyze') args = args.slice(1); else if (args[0] === '--demo') { demo = true; args = args.slice(1); } else fail(usage);
  for (let i=0;i<args.length;i++) {
    const a=args[i];
    if (a==='--input' || a==='--out') { if (!args[i+1] || args[i+1].startsWith('--')) fail(`Missing value for ${a}`); if (a==='--input') input=args[++i]; else out=args[++i]; }
    else if (a==='--json') json=true; else if (a==='--fail-on-leak') failOnLeak=true; else fail(`Unknown argument: ${a}`);
  }
  if (demo && input || !demo && !input) fail(usage);
  const file = demo ? path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/events.json') : input;
  const report = analyze(JSON.parse(fs.readFileSync(file,'utf8')));
  if (out) fs.writeFileSync(out, JSON.stringify(report,null,2)+'\n');
  if (json) console.log(JSON.stringify(report,null,2));
  else for (const t of report.transitions) console.log(`${t.snapshot_id}: ${t.verdict} | merged ${t.merged}, relaxed ${t.relaxed}, linked ${t.linked}, cleared ${t.cleared}, repairs ${t.failure_demand}, mature ratio ${t.mature_repair_ratio === null ? 'n/a' : (100*t.mature_repair_ratio).toFixed(1)+'%'} (limit ${(100*t.max_repair_ratio).toFixed(1)}%), immature ${t.immature}`);
  return failOnLeak && report.transitions.some(t=>t.verdict==='LEAKED') ? 3 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { process.exitCode=main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode=2; } }
