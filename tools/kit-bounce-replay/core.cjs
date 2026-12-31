'use strict';
// Shared, dependency-free replay logic. Inputs are merged change exports.
function present(value) {
  return value !== undefined && value !== null && value !== false && (typeof value !== 'string' || value.trim() !== '') && (!Array.isArray(value) || value.length > 0);
}
function kitGaps(change) {
  const kit = change.kit || {};
  return ['intent', 'verification', 'blast_radius', ...(Number(change.changed_exec_lines) > 0 ? ['test_delta'] : [])].filter(key => !present(kit[key]));
}
function replay(changes) {
  if (!Array.isArray(changes)) throw new Error('Input must be an array of changes');
  const blank = () => ({approved: 0, firstRoundApproved: 0, unresolved: 0, bounceMinutes: 0});
  const cohorts = {complete: blank(), kitless: blank()};
  const tiers = Object.create(null), gapCounts = {intent: 0, verification: 0, blast_radius: 0, test_delta: 0};
  for (const change of changes) {
    if (!change || typeof change !== 'object' || Array.isArray(change)) throw new Error('Each change must be an object');
    const gaps = kitGaps(change), cohort = gaps.length ? 'kitless' : 'complete';
    for (const gap of gaps) gapCounts[gap]++;
    // Stable chronological order; exports with missing or invalid timestamps are rejected.
    const reviews = (change.reviews ?? []).map((r, i) => {
      if (!r || !Number.isFinite(Date.parse(r.at)) || !Number.isFinite(r.minutes_spent) || r.minutes_spent < 0 || typeof r.state !== 'string') throw new Error('Reviews require a valid timestamp, state, and non-negative numeric minutes_spent');
      return {state: r.state.trim().toUpperCase().replace(/[ -]+/g, '_'), time: Date.parse(r.at), minutes: r.minutes_spent, i};
    }).sort ( (a, b) => a.time - b.time || a.i - b.i);
    const approval = reviews.findIndex(r => r.state === 'APPROVED');
    const bounce = reviews.findIndex(r => r.state === 'CHANGES_REQUESTED');
    const bounced = bounce >= 0 && (approval < 0 || bounce < approval);
    const minutes = bounced ? reviews.slice(bounce, approval < 0 ? undefined : approval + 1).reduce((sum, r) => sum + r.minutes, 0) : 0;
    const tier = typeof change.blast_radius_tier === 'string' && change.blast_radius_tier.trim() ? change.blast_radius_tier.trim() : 'unknown';
    if (!Object.hasOwn(tiers, tier)) tiers[tier] = {complete: blank(), kitless: blank()};
    for (const bucket of [cohorts[cohort], tiers[tier][cohort]]) {
      bucket.bounceMinutes += minutes;
      if (approval < 0) bucket.unresolved++;
      else { bucket.approved++; if (!bounced) bucket.firstRoundApproved++; }
    }
  }
  function finish(bucket) { return {...bucket, firstRoundYield: bucket.approved ? bucket.firstRoundApproved / bucket.approved : null}; }
  for (const key of Object.keys(cohorts)) cohorts[key] = finish(cohorts[key]);
  for (const tier of Object.keys(tiers)) for (const key of Object.keys(cohorts)) tiers[tier][key] = finish(tiers[tier][key]);
  const approved = cohorts.complete.approved + cohorts.kitless.approved;
  return {cohorts, rolledYield: approved ? (cohorts.complete.firstRoundApproved + cohorts.kitless.firstRoundApproved) / approved : null, tiers, gapCounts};
}
if (typeof module !== 'undefined') module.exports = {kitGaps, replay};
