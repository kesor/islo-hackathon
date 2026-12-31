/* Shared, dependency-free replay engine, usable in Node and in the browser. */
(function (root) {
  'use strict';
  const thresholds = [0, 4, 8, 24, 48, 72];
  const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const time = (v, field, line, nullable = false) => {
    if (nullable && v === null) return null;
    if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error(`line ${line}: invalid ${field}`);
    return Date.parse(v);
  };
  function parse(text) {
    const rows = [];
    text.split(/\r?\n/).forEach((s, i) => {
      if (!s.trim()) return;
      let p; try { p = JSON.parse(s); } catch { throw Error(`line ${i + 1}: invalid JSON`); }
      const line = i + 1;
      if (!p || typeof p !== 'object' || Array.isArray(p) || !['string','number'].includes(typeof p.pr_id) || String(p.pr_id).trim() === '' || typeof p.repo !== 'string' || !p.repo.trim() || (p.queue != null && (typeof p.queue !== 'string' || !p.queue.trim())) || typeof p.size_lines !== 'number' || !Number.isFinite(p.size_lines) || p.size_lines < 0 || !(p.customer_link === null || typeof p.customer_link === 'string')) throw Error(`line ${line}: invalid PR fields`);
      const opened = time(p.opened_at, 'opened_at', line), requested = time(p.review_requested_at, 'review_requested_at', line);
      const action = time(p.first_non_author_action_at, 'first_non_author_action_at', line, true), approved = time(p.approved_at, 'approved_at', line, true), merged = time(p.merged_at, 'merged_at', line, true);
      if (requested < opened || (action !== null && action < requested) || (approved !== null && approved < requested) || (merged !== null && (merged < requested || (action !== null && action > merged) || (approved !== null && approved > merged))) || (action !== null && approved !== null && approved < action)) throw Error(`line ${line}: inconsistent timestamps`);
      if (merged !== null && action === null) throw Error(`line ${line}: merged PR has no first action`);
      rows.push({repo:p.repo, queue:p.queue || 'default', requested, action, merged, customer:typeof p.customer_link === 'string' && p.customer_link.trim() !== ''});
    });
    return rows;
  }
  function capacityMap(capacity) {
    if (capacity == null) return new Map();
    if (!Array.isArray(capacity.queues)) throw Error('capacity: expected a queues array');
    const map = new Map();
    for (const c of capacity.queues) {
      if (!c || typeof c.repo !== 'string' || !c.repo.trim() || typeof c.queue !== 'string' || !c.queue.trim() || !Number.isInteger(c.reviewer_count) || c.reviewer_count <= 0 || typeof c.hours_per_reviewer_week !== 'number' || !Number.isFinite(c.hours_per_reviewer_week) || c.hours_per_reviewer_week <= 0 || typeof c.review_hours_per_week !== 'number' || !Number.isFinite(c.review_hours_per_week) || c.review_hours_per_week < 0) throw Error('capacity: invalid queue budget');
      const key = JSON.stringify([c.repo,c.queue]); if (map.has(key)) throw Error('capacity: duplicate queue');
      map.set(key, c.review_hours_per_week / (c.reviewer_count * c.hours_per_reviewer_week));
    }
    return map;
  }
  function replay(text, options = {}) {
    const rows = parse(text), capacities = capacityMap(options.capacity);
    const asOf = options.asOf === undefined ? Date.now() : time(options.asOf, 'as-of', 0);
    const groups = new Map();
    for (const p of rows) {
      if (p.requested > asOf || (p.action !== null && p.action > asOf) || (p.merged !== null && p.merged > asOf)) throw Error('PR timestamp is after export time');
      const key = JSON.stringify([p.repo,p.queue]);
      if (!groups.has(key)) groups.set(key, {repo:p.repo, queue:p.queue, waits:[], censored:0});
      const g = groups.get(key); const end = p.action === null ? asOf : p.action;
      g.waits.push({hours:(end-p.requested)/3600000, customer:p.customer});
      if (p.action === null) g.censored++;
    }
    const queues = [...groups.entries()].map(([key,g]) => {
      const total = g.waits.reduce((a,w) => a+w.hours,0), customerTotal = g.waits.reduce((a,w) => a+(w.customer?w.hours:0),0);
      const ladder = thresholds.map(h => { const pool = g.waits.reduce((a,w)=>a+Math.max(0,w.hours-h),0); const customer = g.waits.reduce((a,w)=>a+(w.customer?Math.max(0,w.hours-h):0),0); return {threshold_hours:h,pool_hours:round(pool),pool_share:round(total ? 100*pool/total : 0),customer_pool_hours:round(customer),other_pool_hours:round(pool-customer)}; });
      const customer24 = g.waits.reduce((a,w)=>a+(w.customer?Math.max(0,w.hours-24):0),0), rho = capacities.get(key);
      const verdict = rho !== undefined && rho >= .85 ? 'CAPACITY_BOUND' : customer24 === 0 ? 'NO_CUSTOMER_LINK' : rho !== undefined && rho < .85 && customer24 >= .2*customerTotal ? 'NUDGE_WORTH_IT' : 'MARGINAL';
      return {repo:g.repo,queue:g.queue,pr_count:g.waits.length,censored_count:g.censored,total_t1_hours:round(total),customer_t1_hours:round(customerTotal),rho:rho === undefined ? null : round(rho),verdict,ladder};
    }).sort((a,b)=> a.repo < b.repo ? -1 : a.repo > b.repo ? 1 : a.queue < b.queue ? -1 : a.queue > b.queue ? 1 : 0);
    return {queues};
  }
  root.NudgeReplay = {parse,replay,thresholds};
})(typeof globalThis === 'object' ? globalThis : this);
