(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GateLane = api;
})(globalThis, function () {
  'use strict';
  const DAY = 86400000;
  const fail = message => { throw new Error(message); };
  function glob(pattern) {
    if (typeof pattern !== 'string' || !pattern || /[\[\]{}\\!?]/.test(pattern) || pattern.includes('***')) fail('Invalid glob');
    let s = '^';
    for (let i = 0; i < pattern.length; i++) {
      const c = pattern[i];
      if (c === '*') {
        if (pattern[i + 1] === '*') { i++; if (pattern[i + 1] === '/') { i++; s += '(?:.*/)?'; } else s += '.*'; }
        else s += '[^/]*';
      } else s += /[.+^$()|]/.test(c) ? '\\' + c : c;
    }
    return new RegExp(s + '$');
  }
  function validatePolicy(p) {
    if (!p || typeof p !== 'object' || !Array.isArray(p.path_rules) || !p.path_rules.length || !p.diff_ceilings || !Array.isArray(p.fast_labels) || !p.fast_labels.every(x => typeof x === 'string' && x.length) || typeof p.request_pattern !== 'string' || !Number.isInteger(p.follow_up_days) || p.follow_up_days < 1) fail('Invalid policy');
    const tiers = ['low', 'standard', 'high'];
    if (!Number.isInteger(p.diff_ceilings.low) || p.diff_ceilings.low < 0 || !Number.isInteger(p.diff_ceilings.standard) || p.diff_ceilings.standard < p.diff_ceilings.low) fail('Invalid diff ceilings');
    const rules = p.path_rules.map(r => { if (!r || !tiers.includes(r.tier)) fail('Invalid path rule'); return { re: glob(r.glob), tier: r.tier }; });
    let request; try { request = new RegExp(p.request_pattern, 'i'); } catch { fail('Invalid request pattern'); }
    if (!p.request_pattern) fail('Invalid request pattern');
    return { rules, request };
  }
  function analyze(input, policy, options = {}) {
    const { rules, request } = validatePolicy(policy);
    if (!Array.isArray(input)) fail('MR input must be an array');
    const ids = new Set(), tiers = ['low', 'standard', 'high'];
    const rows = input.map(m => {
      if (!m || !Number.isInteger(m.iid) || m.iid <= 0 || ids.has(m.iid)) fail('Invalid or duplicate iid'); ids.add(m.iid);
      if (typeof m.title !== 'string' || typeof m.description !== 'string' || typeof m.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(m.merged_at) || !Number.isFinite(Date.parse(m.merged_at)) || !Array.isArray(m.labels) || !m.labels.every(x => typeof x === 'string') || !Array.isArray(m.files) || !m.files.length || !Array.isArray(m.events)) fail('Invalid MR fields for ' + m.iid);
      if (m.reverts_iid != null && (!Number.isInteger(m.reverts_iid) || m.reverts_iid <= 0)) fail('Invalid revert reference');
      let size = 0, rank = 0;
      for (const f of m.files) {
        if (!f || typeof f.path !== 'string' || !f.path || !Number.isSafeInteger(f.additions) || f.additions < 0 || !Number.isSafeInteger(f.deletions) || f.deletions < 0) fail('Invalid file in ' + m.iid);
        size += f.additions + f.deletions;
        const rule = rules.find(r => r.re.test(f.path)); if (rule) rank = Math.max(rank, tiers.indexOf(rule.tier));
      }
      if (!Number.isSafeInteger(size)) fail('Invalid diff size');
      rank = Math.max(rank, size <= policy.diff_ceilings.low ? 0 : size <= policy.diff_ceilings.standard ? 1 : 2);
      for (const e of m.events) if (!e || typeof e.type !== 'string' || typeof e.actor_role !== 'string' || typeof e.at !== 'string' || !Number.isFinite(Date.parse(e.at))) fail('Invalid event in ' + m.iid);
      const approved = m.events.some(e => e.type === 'approval' && e.actor_role === 'non-author' && Date.parse(e.at) <= Date.parse(m.merged_at));
      const label = m.labels.some(l => policy.fast_labels.some(x => x.toLowerCase() === l.toLowerCase()));
      const fast = label || !approved;
      return { iid: m.iid, time: Date.parse(m.merged_at), paths: m.files.map(f => f.path), tier: tiers[rank], fast, reason: label ? 'fast label' : !approved ? 'no non-author approval' : 'approved', value: request.test(m.title + '\n' + m.description), fix: /\b(fix(?:es|ed)?|revert(?:s|ed)?)\b/i.test(m.title + '\n' + m.description) || m.reverts_iid != null, reverts: m.reverts_iid ?? null };
    }).sort((a,b) => a.time - b.time || a.iid - b.iid);
    const leaks = rows.filter(r => r.fast && r.tier !== 'low');
    // An explicit revert is attributed only to its target; other fixes may match multiple leaks.
    for (const leak of leaks) leak.followed = rows.filter(r => r.iid !== leak.iid && r.fix && r.time > leak.time && (options.asOf == null || r.time <= Date.parse(options.asOf)) && r.time - leak.time <= policy.follow_up_days * DAY && (r.reverts != null ? r.reverts === leak.iid : r.paths.some(p => leak.paths.includes(p)))).map(r => ({ iid: r.iid, days: Number(((r.time - leak.time) / DAY).toFixed(3)) }));
    const durations = options.windowDays || [30, 60, 90];
    if (!Array.isArray(durations) || !durations.length || durations.some(d => !Number.isInteger(d) || d < 1)) fail('Invalid window');
    const end = options.asOf == null ? (rows.length ? rows[rows.length - 1].time : 0) : Date.parse(options.asOf);
    if (!Number.isFinite(end)) fail('Invalid as-of date');
    const windows = durations.map(days => {
      const group = rows.filter(r => r.time > end - days * DAY && r.time <= end), groupIds = new Set(group.map(r => r.iid));
      const ls = leaks.filter(r => groupIds.has(r.iid));
      const highFollow = new Set(ls.filter(r => r.tier === 'high').flatMap(r => r.followed.map(f => f.iid)));
      const allFollow = new Set(ls.flatMap(r => r.followed.map(f => f.iid)));
      const customer = group.filter(r => r.value).length, fastCustomer = group.filter(r => r.value && r.fast).length;
      return { days, start_exclusive: new Date(end - days * DAY).toISOString(), end_inclusive: new Date(end).toISOString(), total: group.length, lanes: { fast: group.filter(r => r.fast).length, full: group.filter(r => !r.fast).length }, leaks: { total: ls.length, standard: ls.filter(r => r.tier === 'standard').length, high: ls.filter(r => r.tier === 'high').length }, follow_ups: allFollow.size, high_tier_follow_ups: highFollow.size, customer_linked: customer, fast_customer_linked: fastCustomer, high_tier_failure_per_customer_merge: customer ? highFollow.size / customer : null, fast_share_customer_value: customer ? fastCustomer / customer : null };
    });
    return { as_of: new Date(end).toISOString(), windows, leaks: leaks.map(r => ({ iid: r.iid, merged_at: new Date(r.time).toISOString(), tier: r.tier, reason: r.reason, followed_by: r.followed })), ignored_notes: ['Post-approval pushes do not change the lane; approval freshness is outside this model.', 'Follow-up matches are associations, not proven causation.'] };
  }
  return { analyze, validatePolicy };
});
