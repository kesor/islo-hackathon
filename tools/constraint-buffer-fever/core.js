/* Pure calculations shared by the CLI and the standalone page. */
(function (root) {
  'use strict';
  const day = 86400000;
  function timestamp(value, field, optional = false) {
    if (optional && (value === null || value === undefined || value === '')) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z)?$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${field}`);
    return Date.parse(value);
  }
  function parse(text) {
    const ids = new Set();
    return text.split(/\r?\n/).filter(line => line.trim()).map((line, i) => {
      let obj; try { obj = JSON.parse(line); } catch { throw new Error(`Invalid JSON on line ${i + 1}`); }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj) || !['string', 'number'].includes(typeof obj.id) || String(obj.id) === '' || ids.has(String(obj.id))) throw new Error(`Invalid or duplicate id on line ${i + 1}`);
      ids.add(String(obj.id));
      if (typeof obj.closes_outcome !== 'boolean') throw new Error(`Invalid closes_outcome on line ${i + 1}`);
      const opened = timestamp(obj.opened_at, 'opened_at');
      const requested = timestamp(obj.review_requested_at, 'review_requested_at', true);
      const action = timestamp(obj.first_human_action_at, 'first_human_action_at', true);
      const merged = timestamp(obj.merged_at, 'merged_at', true);
      if ((requested !== null && requested < opened) || (action !== null && (requested === null || action < requested)) || (merged !== null && (merged < opened || (requested !== null && merged < requested) || (action !== null && merged < action)))) throw new Error(`Invalid event order on line ${i + 1}`);
      return { id: obj.id, opened, requested, action, merged, closes_outcome: obj.closes_outcome };
    });
  }
  function calculate(events, asOf, options = {}) {
    const now = timestamp(asOf, 'as-of');
    const windowDays = options.windowDays ?? 28, target = options.target ?? 3, threshold = options.threshold ?? 0.3;
    if (!Number.isFinite(windowDays) || windowDays <= 0 || !Number.isFinite(target) || target <= 0 || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) throw new Error('Invalid calculation options');
    const open = events.filter(e => e.opened <= now && (e.merged === null || e.merged > now));
    const queue = open.filter(e => e.requested !== null && e.requested <= now && (e.action === null || e.action > now)).length;
    const merges = events.filter(e => e.merged !== null && e.merged > now - windowDays * day && e.merged <= now);
    const rate = merges.length / windowDays;
    const buffer = rate ? queue / rate : null;
    const penetration = buffer === null ? null : buffer / target;
    const zone = rate === 0 ? (queue ? 'flood' : 'empty') : penetration < 0.5 ? 'starve' : penetration > 2 ? 'flood' : 'green';
    const share = merges.length ? merges.filter(e => e.closes_outcome).length / merges.length : null;
    return { as_of: new Date(now).toISOString(), queue_now: queue, open_items: open.length, merge_rate_per_day: rate, buffer_days: buffer, penetration, zone, release_new_starts: zone === 'starve' ? Math.max(0, Math.floor(target * rate - queue)) : 0, freeze_open_items: zone === 'flood' ? Math.ceil(0.25 * open.length) : 0, customer_linked_share: share, value_bearing_signal: share !== null && share > threshold, reason: rate === 0 ? (queue ? 'no_throughput' : 'no_queue_or_throughput') : zone };
  }
  function series(events, asOf, options = {}) { const now = timestamp(asOf, 'as-of'); return Array.from({length: 8}, (_, i) => calculate(events, new Date(now - (7 - i) * 7 * day).toISOString(), options)); }
  root.Fever = { parse, calculate, series };
})(globalThis);
