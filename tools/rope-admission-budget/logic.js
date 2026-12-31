/* Shared, dependency-free calculation; usable as a classic script over file://. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RopeAdmission = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  function rejectAuthors(value) {
    if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) {
      if (/author/i.test(key)) throw new Error('Author fields are not accepted');
      rejectAuthors(child);
    }
  }
  function date(value, name) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d))?$/.test(value)) throw new Error(`Invalid ${name}`);
    const t = Date.parse(value);
    if (!Number.isFinite(t) || new Date(value.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) !== value.slice(0, 10)) throw new Error(`Invalid ${name}`);
    return t;
  }
  function calculate(input, config = {}) {
    rejectAuthors(input); rejectAuthors(config);
    const { merges, open, backlog } = input;
    if (![merges, open, backlog].every(Array.isArray)) throw new Error('Inputs must be arrays');
    const c = { window_weeks: 4, buffer_weeks: 2, freeze_fraction: 0.25, batch_line_threshold: 240, as_of: new Date().toISOString(), ...config };
    for (const k of ['window_weeks', 'buffer_weeks', 'freeze_fraction', 'batch_line_threshold']) if (typeof c[k] !== 'number' || !Number.isFinite(c[k])) throw new Error(`Invalid ${k}`);
    if (c.window_weeks <= 0 || c.buffer_weeks < 0 || c.freeze_fraction < 0 || c.freeze_fraction > 1 || c.batch_line_threshold < 0) throw new Error('Configuration out of range');
    const now = date(c.as_of, 'as_of'), start = now - c.window_weeks * WEEK;
    const ids = new Set();
    for (const [group, items] of Object.entries({merges, open, backlog})) for (const item of items) {
      if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.id !== 'string' || !item.id.trim()) throw new Error(`Invalid ${group} item id`);
      if (ids.has(item.id)) throw new Error('Duplicate item id'); ids.add(item.id);
      const created = date(item.started_at, 'started_at');
      if (created > now) throw new Error('started_at is after as_of');
      if (group === 'merges') { const merged = date(item.merged_at, 'merged_at'); if (merged < created || merged > now) throw new Error('Invalid merged_at'); }
      if (group === 'open') {
        if (typeof item.stage !== 'string' || !item.stage.trim()) throw new Error('Open item requires stage');
        if (typeof item.progress !== 'number' || !Number.isFinite(item.progress) || item.progress < 0 || item.progress > 1) throw new Error('Invalid progress');
        if (typeof item.lines !== 'number' || !Number.isFinite(item.lines) || item.lines < 0) throw new Error('Invalid lines');
        if (item.stage_entered_at !== undefined && (date(item.stage_entered_at, 'stage_entered_at') > now || date(item.stage_entered_at, 'stage_entered_at') < created)) throw new Error('Invalid stage_entered_at');
      }
      if (item.customer_outcome_link !== undefined && (typeof item.customer_outcome_link !== 'string' || !item.customer_outcome_link.trim())) throw new Error('Invalid customer_outcome_link');
    }
    const inWindow = t => t > start && t <= now;
    const completed = merges.filter(x => inWindow(date(x.merged_at, 'merged_at'))).length;
    const starts = [...open, ...merges].filter(x => inWindow(date(x.started_at, 'started_at'))).length;
    const rate = completed / c.window_weeks;
    const queue = open.filter(x => x.stage === 'review').length;
    const budget = Math.max(0, Math.round(rate * c.buffer_weeks) - queue);
    const byAge = (a, b) => date(a.started_at, 'started_at') - date(b.started_at, 'started_at') || a.id.localeCompare(b.id, 'en');
    const freeze = [...open].sort((a,b) => a.progress - b.progress || byAge(a,b)).slice(0, Math.ceil(c.freeze_fraction * open.length)).map(x => x.id);
    const release = [...backlog].sort((a,b) => Number(!!b.customer_outcome_link) - Number(!!a.customer_outcome_link) || byAge(a,b)).slice(0,budget).map(x => ({id:x.id, customer_outcome_link: x.customer_outcome_link || null}));
    const waits = {};
    for (const item of open) if (item.stage_entered_at) waits[item.stage] = (waits[item.stage] || 0) + (now - date(item.stage_entered_at, 'stage_entered_at')) / 86400000;
    const largest = Object.entries(waits).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'en'))[0];
    const batch_spiral = open.filter(x => x.lines > c.batch_line_threshold && now - date(x.started_at, 'started_at') > c.buffer_weeks * WEEK).sort(byAge).map(x => ({id:x.id, lines:x.lines, age_days:(now-date(x.started_at,'started_at'))/86400000}));
    return { as_of:c.as_of, window_weeks:c.window_weeks, buffer_weeks:c.buffer_weeks, merges:completed, starts, starts_to_merges: completed ? starts/completed : null, net_in_flight_change:starts-completed, growth_warning:starts>completed, rate_per_week:rate, buffer_target:Math.round(rate*c.buffer_weeks), constraint_queue:queue, admission_budget:budget, freeze_ids:freeze, release_order:release, linked_share:release.length ? release.filter(x=>x.customer_outcome_link).length/release.length : null, batch_spiral, largest_wait_stage:largest ? {stage:largest[0], total_wait_days:largest[1]} : null, no_merges:completed===0 };
  }
  return {calculate};
});
