/* Pure receipt calculation, shared with the offline HTML. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  function parseCSV(text) {
    const rows = []; let row = [], field = '', quoted = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c; }
      else if (c === '"' && field === '') quoted = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); if (row.some(x => x !== '')) rows.push(row); row = []; field = ''; }
      else field += c;
    }
    if (quoted) throw new Error('Unterminated CSV quote');
    if (field || row.length) { row.push(field); rows.push(row); }
    if (!rows.length) throw new Error('CSV is empty');
    const headers = rows.shift().map(x => x.trim());
    if (new Set(headers).size !== headers.length) throw new Error('Duplicate CSV header');
    return { headers, rows: rows.map((r, i) => { if (r.length !== headers.length) throw new Error(`CSV row ${i + 2} has wrong number of fields`); return Object.fromEntries(headers.map((h, j) => [h, r[j].trim()])); }) };
  }
  function receipt(csv, options) {
    const {start, end, customerField = 'customer_link', maxCensored = 0.2, minSample = 20, tolerance = 0.01} = options;
    const s = Date.parse(start), e = Date.parse(end);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) throw new Error('Window requires valid start and end timestamps with end after start');
    if (!Number.isFinite(maxCensored) || maxCensored < 0 || maxCensored > 1 || !Number.isInteger(minSample) || minSample < 1 || !Number.isFinite(tolerance) || tolerance < 0) throw new Error('Invalid thresholds');
    const parsed = parseCSV(csv);
    const required = ['pr_id', 'opened_at', 'first_human_action_at', 'approved_at', 'merged_at', 'closed_at', customerField];
    for (const h of required) if (!parsed.headers.includes(h)) throw new Error(`Missing CSV column: ${h}`);
    const failures = { duplicate_pr_id: 0, order_violation: 0, opened_after_lifecycle: 0, invalid_timestamp: 0, missing_pr_id: 0 };
    const seen = new Set(), cohort = [];
    for (const r of parsed.rows) {
      if (!r.pr_id) failures.missing_pr_id++;
      else if (seen.has(r.pr_id)) failures.duplicate_pr_id++;
      seen.add(r.pr_id);
      const fields = ['opened_at', 'first_human_action_at', 'approved_at', 'merged_at', 'closed_at'];
      const t = {};
      for (const f of fields) { t[f] = r[f] ? (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(r[f]) ? Date.parse(r[f]) : NaN) : null; if ((f === 'opened_at' && !r[f]) || (r[f] && !Number.isFinite(t[f]))) failures.invalid_timestamp++; }
      if (!Number.isFinite(t.opened_at)) continue;
      const after = fields.slice(1).some(f => t[f] !== null && Number.isFinite(t[f]) && t[f] < t.opened_at);
      if (after) failures.opened_after_lifecycle++;
      const action = t.first_human_action_at, approval = t.approved_at, merge = t.merged_at, close = t.closed_at;
      if ((action !== null && approval !== null && action > approval) || (approval !== null && merge !== null && approval > merge) || (action !== null && merge !== null && action > merge) || (close !== null && ((action !== null && action > close) || (approval !== null && approval > close) || (merge !== null && merge > close)))) failures.order_violation++;
      if (t.opened_at >= s && t.opened_at < e) {
        const ends = [merge, close].filter(x => Number.isFinite(x) && x >= t.opened_at);
        const terminal = ends.length ? Math.min(...ends) : Infinity;
        const stop = Math.min(terminal, e);
        cohort.push({open: t.opened_at, stop, closed: terminal <= e, linked: !!r[customerField], action, approval});
      }
    }
    const duration = (e - s) / DAY;
    function stats(items) {
      const days = items.map(x => Math.max(0, x.stop - x.open) / DAY);
      const total = days.reduce((a,b) => a+b, 0), closed = items.filter(x => x.closed);
      const L = total / duration, lambda = items.length / duration, W = items.length ? total / items.length : 0;
      return {arrivals: items.length, lambda_per_day: lambda, L_avg: L, W_days: W, W_closed_days: closed.length ? closed.reduce((a,x) => a + Math.max(0, x.stop - x.open) / DAY, 0) / closed.length : null, little_residual: Math.abs(L - lambda * W), censored_share: items.length ? (items.length - closed.length) / items.length : 0};
    }
    const all = stats(cohort), linked = stats(cohort.filter(x => x.linked));
    linked.linked_wip_share = all.L_avg ? linked.L_avg / all.L_avg : null;
    const failed = [];
    if (Object.values(failures).some(Boolean)) failed.push('integrity_failures');
    if (all.little_residual > tolerance) failed.push('little_residual');
    if (all.censored_share > maxCensored) failed.push('censored_share');
    if (all.arrivals < minSample) failed.push('min_sample');
    const trusted = !failed.length;
    const average = xs => xs.length ? xs.reduce((a,b) => a+b, 0) / xs.length / DAY : null;
    const t1 = cohort.filter(x => x.action !== null && x.action >= x.open && x.action <= e).map(x => x.action - x.open);
    const t2 = cohort.filter(x => x.action !== null && x.approval !== null && x.action >= x.open && x.approval >= x.action && x.approval <= e).map(x => x.approval - x.action);
    const daily = [];
    for (let d = s; d < e; d += DAY) {
      const next = Math.min(d + DAY, e), span = next - d;
      const avg = xs => xs.reduce((a,x) => a + Math.max(0, Math.min(x.stop, next) - Math.max(x.open, d)), 0) / span;
      daily.push({start: new Date(d).toISOString(), linked: avg(cohort.filter(x => x.linked)), unlinked: avg(cohort.filter(x => !x.linked))});
    }
    return {verdict: trusted ? 'TRUSTED' : 'UNVERIFIED', failed_checks: failed, window: {start: new Date(s).toISOString(), end: new Date(e).toISOString()}, ...all, integrity_failures: failures, customer_linked: linked, downstream_gate: trusted ? 'open' : 'closed', released_numbers: trusted ? {T1_days: average(t1), T1_sample: t1.length, T2_days: average(t2), T2_sample: t2.length, WIP_avg: all.L_avg, linked_WIP_avg: linked.L_avg, unlinked_queue_inventory_avg: all.L_avg - linked.L_avg} : null, daily_wip: trusted ? daily : null, thresholds: {max_censored: maxCensored, min_sample: minSample, tolerance}};
  }
  root.TrustReceipt = {parseCSV, receipt};
})(typeof globalThis !== 'undefined' ? globalThis : this);
