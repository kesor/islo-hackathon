(function (root) {
  'use strict';
  const types = new Set(['ready_for_review', 'review_requested', 'first_human_action', 'approved', 'merged', 'reopened_for_rework']);
  function parse(text) {
    const events = [];
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      let item;
      try { item = JSON.parse(line); } catch { throw new Error(`Line ${i + 1}: invalid JSON`); }
      if (!item || typeof item !== 'object' || Array.isArray(item) || !['string', 'number'].includes(typeof item.pr_id) || String(item.pr_id).trim() === '' || !types.has(item.event) || typeof item.at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(item.at) || !Number.isFinite(Date.parse(item.at)) || (item.customer_request !== undefined && typeof item.customer_request !== 'string' && typeof item.customer_request !== 'boolean')) throw new Error(`Line ${i + 1}: invalid event record`);
      events.push({ id: String(item.pr_id), type: item.event, time: Date.parse(item.at), linked: typeof item.customer_request === 'string' ? !!item.customer_request.trim() : item.customer_request === true, order: i });
    });
    return events.sort((a, b) => a.time - b.time || a.order - b.order);
  }
  function date(value, name) {
    if (!value) return null;
    if (!/^\d{4}-\d\d-\d\d$/.test(value)) throw new Error(`Invalid ${name} date`);
    const t = Date.parse(value + 'T00:00:00Z');
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== value) throw new Error(`Invalid ${name} date`);
    return t;
  }
  function report(text, options = {}) {
    const events = parse(text), from = date(options.from, 'from'), to = date(options.to, 'to');
    if (from !== null && to !== null && from >= to) throw new Error('--to must be after --from');
    const start = from ?? events[0]?.time ?? null, end = to ?? events.at(-1)?.time ?? null;
    if (start !== null && end !== null && start > end) throw new Error('Window end precedes start');
    const states = new Map(), buckets = { busy: 0, author_hold: 0, not_ready: 0, unoccupied: 0 }, weekly = new Map();
    let linked = 0, untraced = 0;
    function add(a, b) {
      if (start === null || end === null) return;
      a = Math.max(a, start); b = Math.min(b, end);
      if (b <= a) return;
      const all = [...states.values()], queued = all.filter(s => s.state === 'author_hold' || s.state === 'not_ready');
      const kind = all.some(s => s.state === 'busy') ? 'busy' : queued.some(s => s.state === 'author_hold') ? 'author_hold' : queued.length ? 'not_ready' : 'unoccupied';
      const hours = (b - a) / 3600000; buckets[kind] += hours;
      if (kind === 'author_hold' || kind === 'not_ready') { if (queued.some(s => s.linked)) linked += hours; else untraced += hours; }
      while (a < b) {
        const d = new Date(a), day = (d.getUTCDay() + 6) % 7;
        const week = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day), next = Math.min(b, week + 7 * 86400000);
        const key = new Date(week).toISOString().slice(0, 10), row = weekly.get(key) || { week: key, busy: 0, author_hold: 0, not_ready: 0, unoccupied: 0 };
        row[kind] += (next - a) / 3600000; weekly.set(key, row); a = next;
      }
    }
    let previous = start;
    for (let i = 0; i < events.length;) {
      const time = events[i].time;
      if (previous !== null && time > previous) add(previous, time);
      while (i < events.length && events[i].time === time) {
        const e = events[i++], s = states.get(e.id) || { state: 'none', linked: false };
        s.linked ||= e.linked;
        if (e.type === 'ready_for_review') s.state = 'author_hold';
        else if (e.type === 'review_requested') s.state = 'busy';
        else if (e.type === 'reopened_for_rework') s.state = 'not_ready';
        else if (e.type === 'approved' || e.type === 'merged') s.state = 'none';
        states.set(e.id, s);
      }
      previous = time;
    }
    if (previous !== null && end !== null) add(previous, end);
    const constraint = start !== null && end !== null ? (end - start) / 3600000 : 0;
    const idle = buckets.author_hold + buckets.not_ready;
    return { window: { from: start === null ? null : new Date(start).toISOString(), to: end === null ? null : new Date(end).toISOString(), end_exclusive: true }, constraint_hours: constraint, idle_hours: idle, idle_share: constraint ? idle / constraint : null, starved_hours_by_cause: { author_hold: buckets.author_hold, not_ready: buckets.not_ready }, starved_hours_linked: linked, starved_hours_untraced: untraced, pacing_recoverable_hours: buckets.author_hold, pacing_recoverable_share: idle ? buckets.author_hold / idle : null, busy_hours: buckets.busy, unoccupied_hours: buckets.unoccupied, weekly: [...weekly.values()], method_notes: ['UTC elapsed hours; window is half-open, defaulting to first and last event.', 'Review requests remain open until approval, merge, or reopening; first human action does not close a request.', 'Ready without a request is author_hold; reopened work is not_ready until ready or requested. Author_hold takes precedence when both are queued.', 'A starved interval is linked if any queued PR has a non-empty customer_request observed by that time; otherwise it is untraced.', 'Pacing-recoverable is the author_hold proxy, not a measured or guaranteed recovery. Empty upstream time is unoccupied, not starvation.'] };
  }
  root.ConstraintIdleClock = { parse, report };
})(globalThis);
