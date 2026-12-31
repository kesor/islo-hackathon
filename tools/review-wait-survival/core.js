/* Shared calculation for Node and the offline browser. */
(function (root) {
  'use strict';
  function calculate(rows, options) {
    const { asOf, horizon = 72, policy = 24, groupBy = 'owner_area' } = options;
    const snapshot = Date.parse(asOf);
    if (!Number.isFinite(snapshot) || !/(Z|[+-]\d\d:\d\d)$/.test(asOf)) throw Error('as-of must be an ISO timestamp with timezone');
    if (!(horizon > 0) || !(policy >= 0) || !Number.isFinite(horizon) || !Number.isFinite(policy)) throw Error('invalid horizon or policy');
    if (!['owner_area', 'size_band'].includes(groupBy)) throw Error('invalid grouping');
    const dropped = { bot_only: 0, draft_excluded: 0, no_request_time: 0 }, buckets = new Map();
    const date = (v, field) => { const x = Date.parse(v); if (!v || !Number.isFinite(x) || !/(Z|[+-]\d\d:\d\d)$/.test(v)) throw Error('invalid ' + field); return x; };
    for (const r of rows) {
      if (!r.review_requested_at) { dropped[r.is_draft ? 'draft_excluded' : 'no_request_time']++; continue; }
      const requested = date(r.review_requested_at, 'review_requested_at');
      if (requested > snapshot) { dropped[r.is_draft ? 'draft_excluded' : 'no_request_time']++; continue; }
      if (r.is_bot) { dropped.bot_only++; continue; }
      const touch = r.first_human_touch_at ? date(r.first_human_touch_at, 'first_human_touch_at') : null;
      if (touch !== null && touch < requested) throw Error('touch precedes request');
      const event = touch !== null && touch <= snapshot;
      const age = ((event ? touch : snapshot) - requested) / 3600000;
      const size = Number(r.size_lines);
      const key = groupBy === 'owner_area' ? String(r.owner_area || 'Unknown') : (!Number.isFinite(size) || r.size_lines == null || size < 0 ? 'Unknown' : size < 50 ? '0–49' : size < 200 ? '50–199' : '200+');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ age, event, linked: Boolean(r.customer_link), failure: r.failure_demand_flag === true });
    }
    const groups = [];
    for (const [key, obs] of buckets) {
      const times = [...new Set(obs.map(o => o.age))].sort((a,b)=>a-b);
      let risk = obs.length, survival = 1, median = null, rmst = 0, previous = 0;
      const points = [{ t_hours: 0, survival: 1 }], censors = [];
      for (const t of times) {
        if (previous < horizon) rmst += survival * (Math.min(t, horizon) - previous);
        const at = obs.filter(o => o.age === t), events = at.filter(o => o.event).length;
        if (events) { survival *= 1 - events / risk; points.push({ t_hours: t, survival }); if (median === null && survival <= 0.5) median = t; }
        if (at.length > events) censors.push({t_hours:t, survival, count:at.length-events});
        risk -= at.length; previous = t;
      }
      if (previous < horizon) rmst += survival * (horizon - previous);
      const stranded = obs.filter(o => !o.event && o.age > policy);
      groups.push({ key, n: obs.length, events: obs.filter(o=>o.event).length, censored: obs.filter(o=>!o.event).length, km_points: points, censor_ticks: censors, median_hours: obs.length < 5 ? null : median, rmst_hours: rmst, share_stranded_over_policy: stranded.length / obs.length, constraint_hours_stranded: stranded.reduce((s,o)=>s+o.age-policy,0), small_n: obs.length < 5, customer_linked_share: obs.filter(o=>o.linked).length / obs.length, failure_demand_count: obs.filter(o=>o.failure).length });
    }
    groups.sort((a,b)=>b.constraint_hours_stranded-a.constraint_hours_stranded || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    return { as_of: asOf, horizon_hours: horizon, policy_hours: policy, group_by: groupBy, groups, dropped };
  }
  root.ReviewSurvival = { calculate };
  if (typeof module !== 'undefined') module.exports = root.ReviewSurvival;
})(typeof globalThis !== 'undefined' ? globalThis : this);
