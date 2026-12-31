// Shared, dependency-free timeline engine; also embedded in index.html.
(function (root) {
  'use strict';
  const blockers = ['ci_red', 'author_rework', 'kit_missing'];
  const kinds = ['opened', 'reopened', 'closed', 'merged', 'review_requested', 'review_completed', ...blockers];
  function timestamp(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`${label}: invalid ISO timestamp`);
    return Date.parse(value);
  }
  function analyze(text, options = {}) {
    const rows = []; let previous = -Infinity;
    for (const [i, line] of text.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const label = `line ${i + 1}`; let row;
      try { row = JSON.parse(line); } catch { throw new Error(`${label}: invalid JSON`); }
      if (!row || Array.isArray(row) || typeof row !== 'object' || !Number.isSafeInteger(row.pr) || row.pr <= 0) throw new Error(`${label}: pr must be a positive integer`);
      const at = timestamp(row.at, label);
      if (at < previous) throw new Error(`${label}: events are out of order`);
      previous = at;
      if (!kinds.includes(row.event)) throw new Error(`${label}: unknown event`);
      if (blockers.includes(row.event) && typeof row.state !== 'boolean') throw new Error(`${label}: blocker state must be boolean`);
      rows.push({pr: row.pr, at, event: row.event, state: row.state, line: i + 1});
    }
    if (!rows.length) throw new Error('no events');
    const start = options.start == null ? rows[0].at : timestamp(options.start, 'window start');
    const end = options.end == null ? rows.at(-1).at : timestamp(options.end, 'window end');
    if (end <= start) throw new Error('window end must be after window start');
    const prs = new Map(); const intervals = []; let cursor = start; let merged = 0;
    const breakdown = {ci_red: 0, author_rework: 0, kit_missing: 0, none: 0};
    let idle = 0, starved = 0;
    function advance(to) {
      if (to <= cursor) return;
      const open = [...prs.values()].filter(p => p.open);
      const busy = open.some(p => p.review);
      const active = blockers.filter(b => open.some(p => p[b]));
      const status = busy ? 'busy' : active.length ? 'starved' : 'idle';
      const category = !busy && active.length ? active[0] : 'none';
      const hours = (to - cursor) / 3600000;
      if (!busy) { idle += hours; breakdown[category] += hours; if (active.length) starved += hours; }
      const last = intervals.at(-1);
      if (last && last.status === status && last.blocker === category && last.end === cursor) last.end = to;
      else intervals.push({start: cursor, end: to, status, blocker: category});
      cursor = to;
    }
    for (const row of rows) {
      if (row.at >= end) break;
      if (row.at > start) advance(row.at);
      let p = prs.get(row.pr);
      if (!p) { p = {open: false, review: false}; prs.set(row.pr, p); }
      if (row.event === 'opened' || row.event === 'reopened') { p.open = true; p.review = false; for (const b of blockers) p[b] = false; }
      else if (row.event === 'closed' || row.event === 'merged') { if (row.event === 'merged' && p.open && row.at >= start) merged++; p.open = false; p.review = false; }
      else if (row.event === 'review_requested') p.review = true;
      else if (row.event === 'review_completed') p.review = false;
      else p[row.event] = row.state;
    }
    advance(end);
    return {window_start: new Date(start).toISOString(), window_end: new Date(end).toISOString(), idle_constraint_hours: idle, starved_hours: starved, starvation_ratio: idle ? starved / idle : 0, blocker_breakdown: breakdown, merged_prs: merged, intervals: intervals.map(i => ({...i, start: new Date(i.start).toISOString(), end: new Date(i.end).toISOString()}))};
  }
  root.StarvationClock = {analyze};
})(globalThis);
