// Shared, dependency-free analysis; also embedded in the offline interface.
(function (root) {
  'use strict';
  const DAY = 86400000;
  const allowedItem = new Set(['id', 'start_ts', 'finish_ts', 'outcome', 'customer_link']);
  const allowedFreeze = new Set(['declared_at', 'frozen_ids', 'window_days']);
  function shape(obj, allowed, label) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error(`${label} must be an object`);
    for (const key of Object.keys(obj)) if (!allowed.has(key)) throw Error(`Unsupported or per-person field: ${key}`);
  }
  function date(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error(`Invalid ISO-8601 timestamp: ${label}`);
    return Date.parse(value);
  }
  function analyze(input, freeze, override) {
    if (!Array.isArray(input)) throw Error('Items must be an array');
    shape(freeze, allowedFreeze, 'Freeze');
    const at = date(freeze.declared_at, 'declared_at');
    const days = override ?? freeze.window_days ?? 28;
    if (!Number.isInteger(days) || days < 1 || days > 3650) throw Error('window_days must be an integer between 1 and 3650');
    const ids = new Set();
    const items = input.map((item) => {
      shape(item, allowedItem, 'Item');
      if (typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) throw Error('Item IDs must be unique non-empty strings');
      ids.add(item.id);
      const start = date(item.start_ts, 'start_ts');
      if (!['merged', 'abandoned', 'open'].includes(item.outcome)) throw Error('Invalid outcome');
      if (!(item.customer_link === null || (typeof item.customer_link === 'string' && item.customer_link.trim()))) throw Error('customer_link must be a non-empty string or null');
      const end = item.finish_ts === null ? Infinity : date(item.finish_ts, 'finish_ts');
      if ((item.outcome === 'open') !== (end === Infinity) || end < start) throw Error('Outcome and finish_ts are inconsistent');
      return { ...item, start, end };
    });
    const openAt = (i, t) => i.start < t && i.end >= t;
    const candidates = items.filter(i => openAt(i, at)).sort((a,b) => a.start-b.start || a.id.localeCompare(b.id));
    let frozen;
    if (freeze.frozen_ids === undefined) frozen = candidates.slice(0, Math.ceil(candidates.length * .25)).map(i => i.id);
    else {
      if (!Array.isArray(freeze.frozen_ids) || freeze.frozen_ids.some(id => typeof id !== 'string' || !ids.has(id)) || new Set(freeze.frozen_ids).size !== freeze.frozen_ids.length) throw Error('frozen_ids must be unique known item IDs');
      frozen = freeze.frozen_ids;
      if (frozen.some(id => !candidates.some(i => i.id === id))) throw Error('frozen_ids must be open at declaration');
    }
    const end = at + days * DAY;
    function windowMetrics(from, to) {
      const merged = items.filter(i => i.outcome === 'merged' && i.end >= from && i.end < to);
      const linked = merged.filter(i => i.customer_link !== null);
      const wip = items.reduce((sum, i) => sum + Math.max(0, Math.min(i.end, to) - Math.max(i.start, from)), 0) / (to - from);
      const lambda = merged.length / days;
      return { wip_avg: wip, lambda_per_day: lambda, lead_time_days: lambda ? wip / lambda : 0,
        lead_time_days_customer_linked: linked.length ? linked.reduce((s,i) => s + (i.end-i.start)/DAY, 0) / linked.length : 0,
        customer_linked_lambda_per_day: linked.length / days, merged_count: merged.length, customer_linked_merged_count: linked.length };
    }
    const pre = windowMetrics(at - days*DAY, at), post = windowMetrics(at, end);
    // Peak WIP during the pre window, with simultaneous finishes before starts.
    const events = items.filter(i => i.start < i.end).flatMap(i => [{t:i.start, delta:1}, ...(Number.isFinite(i.end) ? [{t:i.end, delta:-1}] : [])]).sort((a,b) => a.t-b.t || a.delta-b.delta);
    let active = 0, ceiling = 0;
    for (const e of events) { if (e.t >= at) break; active += e.delta; if (e.t >= at-days*DAY) ceiling = Math.max(ceiling, active); }
    ceiling = Math.max(ceiling, items.filter(i => i.start < at-days*DAY && i.end > at-days*DAY).length);
    let leakage = 0, starts = 0;
    for (const e of events) {
      if (e.t < at || e.t >= end) continue;
      active += e.delta;
      if (e.delta === 1) { starts++; if (active > ceiling) leakage++; }
    }
    const fate = { finished:0, still_open:0, abandoned:0 };
    for (const id of frozen) { const i = items.find(x => x.id === id); if (i.end >= end) fate.still_open++; else if (i.outcome === 'merged') fate.finished++; else fate.abandoned++; }
    const falls = (a,b,p) => a > 0 && b <= a*(1-p);
    const customerDrop = pre.customer_linked_lambda_per_day > 0 && post.customer_linked_lambda_per_day < pre.customer_linked_lambda_per_day*.95;
    let verdict;
    if (pre.merged_count < 8 || post.merged_count < 8 || !pre.customer_linked_merged_count || !post.customer_linked_merged_count) verdict = 'INSUFFICIENT_DATA';
    else if (starts && leakage / starts > .10) verdict = 'LEAKED';
    else if (customerDrop || (falls(pre.wip_avg,post.wip_avg,.15) && !falls(pre.lead_time_days_customer_linked,post.lead_time_days_customer_linked,.05))) verdict = 'INVENTORY_RELOCATED';
    else if (falls(pre.lead_time_days,post.lead_time_days,.15)) verdict = 'RELIEVED';
    else verdict = 'NO_EFFECT';
    const timeline = [];
    for (let n = -days; n <= days; n++) { const t = at+n*DAY; timeline.push({day:n, wip:items.filter(i => i.start <= t && i.end > t).length}); }
    const leakage_events = []; active = items.filter(i => i.start < at && i.end >= at).length;
    for (const e of events) { if (e.t < at || e.t >= end) continue; active += e.delta; if (e.delta === 1 && active > ceiling) leakage_events.push({day:(e.t-at)/DAY, wip:active}); }
    return {pre, post, frozen_fate:fate, leakage_starts:leakage, post_starts:starts, pre_freeze_ceiling:ceiling, verdict, timeline, leakage_events,
      receipt:{declared_at:freeze.declared_at, window_days:days, window_bounds:'[start, end); finishes before starts at equal timestamps', frozen_selection:freeze.frozen_ids === undefined ? 'oldest 25% of open items, rounded up' : 'declared IDs', thresholds:'minimum 8 merged and 1 customer-linked merge per window; leakage >10%; W reduction >=15%; customer-linked throughput >=95%; WIP reduction >=15% with customer-linked lead-time reduction <5%', privacy:'No per-person data was read; unsupported fields are rejected.'}};
  }
  root.FreezeLedger = { analyze };
})(globalThis);
