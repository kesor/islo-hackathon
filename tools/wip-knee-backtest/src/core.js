/* Shared, dependency-free analysis for Node and the offline browser UI. */
(function (root) {
  const DAY = 86400000, WEEK = 7 * DAY;
  const DEFAULT_PATTERN = '\\b(fix|bug|regression|revert|hotfix|defect)\\b';
  function date(value, label, optional = false) {
    if (optional && (value === null || value === undefined || value === '')) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error(`Invalid ${label}`);
    return Date.parse(value);
  }
  function monday(t) { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7); }
  function analyze(input, options = {}) {
    if (!Array.isArray(input)) throw Error('Input must be a JSON array');
    const asOf = date(options.asOf || new Date().toISOString(), 'as-of');
    const minWeeks = options.minWeeks === undefined ? 3 : Number(options.minWeeks);
    const threshold = options.threshold === undefined ? 0.9 : Number(options.threshold);
    if (!Number.isInteger(minWeeks) || minWeeks < 3) throw Error('min-weeks must be an integer of at least 3');
    if (!(threshold > 0 && threshold <= 1)) throw Error('threshold must be greater than 0 and at most 1');
    let pattern;
    try { pattern = new RegExp(options.failurePattern === undefined ? DEFAULT_PATTERN : options.failurePattern, 'i'); } catch { throw Error('Invalid failure-pattern regex'); }
    const items = input.map((p, i) => {
      if (!p || typeof p !== 'object' || Array.isArray(p) || !Number.isInteger(p.number) || typeof p.title !== 'string') throw Error(`Invalid item at index ${i}`);
      const label = `item #${p.number}`;
      const created = date(p.createdAt, `${label} createdAt`), merged = date(p.mergedAt, `${label} mergedAt`, true), closed = date(p.closedAt, `${label} closedAt`, true);
      if (merged !== null && merged < created) throw Error(`${label}: mergedAt precedes createdAt`);
      if (closed !== null && closed < created) throw Error(`${label}: closedAt precedes createdAt`);
      if (merged !== null && closed !== null && closed < merged) throw Error(`${label}: closedAt precedes mergedAt`);
      return { created, merged, closed, failure: pattern.test(p.title) };
    });
    const end = monday(asOf); // Only complete Monday–Sunday weeks have comparable exposure.
    const first = items.length ? monday(Math.min(...items.map(p => p.created))) : end;
    if ((end - first) / WEEK > 10000) throw Error('Date range is too large');
    const weeks = [];
    for (let start = first; start < end; start += WEEK) {
      let total = 0;
      for (let d = 0; d < 7; d++) { const t = start + d * DAY; total += items.filter(p => p.created <= t && (p.merged === null || p.merged > t) && (p.closed === null || p.closed > t)).length; }
      const merged = items.filter(p => p.merged !== null && p.merged >= start && p.merged < start + WEEK);
      const failures = merged.filter(p => p.failure).length;
      weeks.push({week: new Date(start).toISOString().slice(0, 10), average_wip: total / 7, band: Math.round(total / 7), value_merges: merged.length - failures, failure_merges: failures, mean_lead_days: merged.length ? merged.reduce((sum, p) => sum + (p.merged - p.created) / DAY, 0) / merged.length : null});
    }
    const map = new Map();
    for (const w of weeks) { if (!map.has(w.band)) map.set(w.band, []); map.get(w.band).push(w); }
    const bands = [...map].sort((a,b) => a[0]-b[0]).map(([band, entries]) => ({band, weeks: entries.length, mean_value_throughput: entries.reduce((s,w) => s+w.value_merges,0)/entries.length, eligible: entries.length >= minWeeks}));
    const eligible = bands.filter(b => b.eligible), peak = eligible.length ? Math.max(...eligible.map(b => b.mean_value_throughput)) : 0;
    const cap = peak > 0 ? eligible.find(b => b.mean_value_throughput >= threshold * peak).band : null;
    for (const w of weeks) w.past_knee = cap !== null && w.band > cap;
    for (const b of bands) b.past_knee = cap !== null && b.band > cap;
    const currentWip = items.filter(p => p.created <= asOf && (p.merged === null || p.merged > asOf) && (p.closed === null || p.closed > asOf)).length;
    const value = weeks.reduce((s,w) => s+w.value_merges,0), failure = weeks.reduce((s,w) => s+w.failure_merges,0);
    return {status: cap === null ? 'insufficient-evidence' : 'ok', as_of: new Date(asOf).toISOString(), min_weeks: minWeeks, threshold, current_wip: currentWip, cap, starts_to_hold: cap === null ? null : Math.max(0,currentWip-cap), past_knee_weeks: cap === null ? null : weeks.filter(w => w.past_knee).length, failure_share: value+failure ? failure/(value+failure) : null, weeks, bands};
  }
  root.WipKnee = { analyze, DEFAULT_PATTERN };
})(typeof globalThis !== 'undefined' ? globalThis : this);
