import { compilePolicy, tiers } from './policy.mjs';
import { replay } from './replay.mjs';
export function report(events, diffs, rawPolicy, since) {
  const policy = compilePolicy(rawPolicy);
  if (!Array.isArray(events) || !diffs || typeof diffs !== 'object' || Array.isArray(diffs)) throw new Error('Events must be an array and diffs a SHA map');
  if (since && (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !Number.isFinite(Date.parse(since)) || new Date(since).toISOString().slice(0,10) !== since)) throw new Error('Invalid since date');
  const ids = new Set();
  const rows = events.map(mr => { const row = replay(mr, diffs, policy); const id = String(row.mr_id); if (ids.has(id)) throw new Error('Duplicate MR id'); ids.add(id); return row; }).filter(row => !since || Date.parse(row.merged_at) >= Date.parse(since)).sort((a,b) => String(a.mr_id).localeCompare(String(b.mr_id), 'en', { numeric: true }));
  const by_tier = {};
  for (const tier of tiers) { const group = rows.filter(r => r.merged_tier === tier); const attested = group.filter(r => r.attested).length; by_tier[tier] = { merged: group.length, attested, gap_rate: group.length ? (group.length-attested)/group.length : null }; }
  const linked = rows.filter(r => r.customer_linked); const linkedAttested = linked.filter(r => r.attested).length;
  const high = rows.filter(r => r.merged_tier === 'high');
  return { policy_version: policy.version, mr_count: rows.length, attested_count: rows.filter(r => r.attested).length, gaps: rows.flatMap(r => r.gaps), by_tier, customer_linked: { merged: linked.length, attested: linkedAttested, attested_share: linked.length ? linkedAttested/linked.length : null }, unattested_high_tier: { merged: high.length, unattested: high.filter(r => !r.attested).length, share: high.length ? high.filter(r => !r.attested).length/high.length : null } };
}
