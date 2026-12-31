import { evaluate, rank } from './policy.mjs';
const fail = message => { throw new Error(message); };
const validTime = x => typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x) && Number.isFinite(Date.parse(x));
export function replay(mr, diffs, policy) {
  if (!mr || !['string','number'].includes(typeof mr.mr_id) || !Array.isArray(mr.events) || typeof mr.merged_sha !== 'string' || !mr.merged_sha || (mr.customer_linked !== undefined && typeof mr.customer_linked !== 'boolean')) fail('Invalid MR');
  const events = mr.events.map((event, i) => {
    if (!event || !validTime(event.timestamp) || !['label_set','label_removed','commit_pushed','approved','merged'].includes(event.type)) fail(`Invalid event in MR ${mr.mr_id}`);
    if (event.actor_role !== undefined && typeof event.actor_role !== 'string') fail('Invalid actor role');
    if (['label_set','label_removed'].includes(event.type) && rank(event.label) < 0) fail('Invalid tier label');
    if (['commit_pushed','approved','merged'].includes(event.type) && event.sha !== undefined && (typeof event.sha !== 'string' || !event.sha)) fail('Invalid event SHA');
    return { ...event, i };
  }).sort((a,b) => Date.parse(a.timestamp) - Date.parse(b.timestamp) || a.i - b.i);
  let label = null, head = null, approval = null, merge = null, mutated = false;
  for (const e of events) {
    if (merge) fail('Event after merge');
    if (e.type === 'label_set') { if (approval && label !== e.label) mutated = true; label = e.label; }
    if (e.type === 'label_removed' && label === e.label) { if (approval) mutated = true; label = null; }
    if (e.type === 'commit_pushed') { if (!e.sha) fail('Missing pushed SHA'); head = e.sha; }
    if (e.type === 'approved') { const sha = e.sha || head; if (!sha) fail('Approval missing SHA'); if (e.sha && head && e.sha !== head) fail('Approval SHA differs from current head'); approval = { sha, label, timestamp: e.timestamp }; mutated = false; }
    if (e.type === 'merged') { if (e.sha && e.sha !== mr.merged_sha) fail('Conflicting merged SHA'); if (head && head !== mr.merged_sha) fail('Merged SHA differs from current head'); merge = e; }
  }
  if (!merge) fail('Missing merge event');
  const merged = evaluate(policy, diffs[mr.merged_sha]);
  const approved = approval ? evaluate(policy, diffs[approval.sha]) : null;
  const base = { mr_id: mr.mr_id, approved_tier: approval?.label ?? null, recomputed_tier: approved?.tier ?? null, merged_tier: merged.tier, approved_sha: approval?.sha ?? null, merged_sha: mr.merged_sha, approved_at: approval?.timestamp ?? null, merged_at: merge.timestamp, approved_paths: approved?.paths ?? [], merged_paths: merged.paths, approved_rules: approved?.rules ?? [], merged_rules: merged.rules };
  const gaps = [];
  const add = (kind, detail) => gaps.push({ ...base, kind, detail });
  if (!approval) add('missing_approval', 'No approval before merge');
  else {
    if (!approval.label) add('unlabeled_at_approval', 'No tier label at approval');
    if (approval.label && rank(approval.label) < rank(approved.tier)) add('approved_tier_below_recomputed', 'Approval label understates approved diff');
    if (mutated) add('label_mutated_after_approval', 'Tier label changed after the latest approval');
    if (approval.sha !== mr.merged_sha && approved.tier !== merged.tier) add('merged_sha_tier_changed', 'Merged diff has a different recomputed tier');
  }
  return { ...base, customer_linked: mr.customer_linked === true, attested: gaps.length === 0, gaps };
}
