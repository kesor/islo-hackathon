/* Shared, dependency-free replay engine; also embedded in index.html. */
(function (root) {
  'use strict';
  const hour = 3600000, day = 24 * hour;
  const median = xs => { if (!xs.length) return null; const a = [...xs].sort((x,y) => x-y), m = Math.floor(a.length/2); return a.length % 2 ? a[m] : (a[m-1]+a[m])/2; };
  const linked = r => r.customer_link !== null && r.customer_link.trim() !== '';
  function validate(input, caps, windowDays) {
    if (!Array.isArray(input) || !input.length) throw Error('Input must be a non-empty JSON array');
    if (!Array.isArray(caps) || !caps.length || caps.some(n => !Number.isSafeInteger(n) || n <= 0) || new Set(caps).size !== caps.length) throw Error('--caps must contain unique positive integers');
    if (!Number.isSafeInteger(windowDays) || windowDays <= 0) throw Error('--window-days must be a positive integer');
    const ids = new Set();
    return input.map((r, i) => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw Error(`Row ${i+1}: expected object`);
      if (!['string','number'].includes(typeof r.id) || String(r.id).trim() === '' || ids.has(String(r.id))) throw Error(`Row ${i+1}: invalid or duplicate id`);
      ids.add(String(r.id));
      if (!Number.isSafeInteger(r.lines_changed) || r.lines_changed < 0 || !Number.isSafeInteger(r.files_changed) || r.files_changed < 0) throw Error(`Row ${i+1}: invalid change size`);
      if (!['value','failure'].includes(r.demand_class) || !(r.customer_link === null || typeof r.customer_link === 'string')) throw Error(`Row ${i+1}: invalid demand_class or customer_link`);
      const ts = ['first_review_request_at','first_human_action_at','approved_at','merged_at'].map(k => typeof r[k] === 'string' ? Date.parse(r[k]) : NaN);
      if (ts.some(x => !Number.isFinite(x)) || ts.some((x,j) => j > 0 && x < ts[j-1])) throw Error(`Row ${i+1}: invalid or out-of-order timestamps`);
      return { id: String(r.id), lines: r.lines_changed, demand: r.demand_class, customer_link: r.customer_link, request: ts[0], action: ts[1], merge: ts[3] };
    });
  }
  function run(input, caps, windowDays, hash) {
    const all = validate(input, caps, windowDays), end = Math.max(...all.map(r => r.merge)), start = end - windowDays*day;
    const rows = all.filter(r => r.merge > start && r.merge <= end).sort((a,b) => a.request-b.request || a.id.localeCompare(b.id, 'en'));
    const events = rows.map(r => r.action).sort((a,b)=>a-b);
    const baseline = { review_slots: rows.length, reviewed_lines: rows.reduce((s,r)=>s+r.lines,0), median_t1_hours: median(rows.map(r=>(r.action-r.request)/hour)), customer_linked_cleared: rows.filter(linked).length, customer_linked_median_lead_hours: median(rows.filter(linked).map(r=>(r.merge-r.request)/hour)) };
    baseline.customer_linked_per_slot = baseline.review_slots ? baseline.customer_linked_cleared / baseline.review_slots : null;
    const results = caps.map(cap => {
      if (rows.every(r=>r.lines <= cap)) return { cap, before: {...baseline}, after: {...baseline}, deferred_changes: 0, verdict: 'no_effect' };
      const jobs = rows.map(r => ({...r, remaining: Math.max(1, Math.ceil(r.lines / cap)), first: null, finish: null, doneLines: 0}));
      let used = 0;
      for (const t of events) {
        const job = jobs.find(r => r.request <= t && r.remaining > 0);
        if (!job) continue;
        if (job.first === null) job.first = t;
        job.remaining--; used++;
        job.doneLines += Math.min(cap, job.lines-job.doneLines);
        if (job.remaining === 0) job.finish = t + (job.merge-job.action);
      }
      const cleared = jobs.filter(r=>r.finish !== null && r.finish <= end), started = jobs.filter(r=>r.first !== null), customer = cleared.filter(linked);
      const after = { review_slots: used, reviewed_lines: jobs.reduce((s,r)=>s+r.doneLines,0), median_t1_hours: median(started.map(r=>(r.first-r.request)/hour)), customer_linked_cleared: customer.length, customer_linked_median_lead_hours: median(customer.map(r=>(r.finish-r.request)/hour)), customer_linked_per_slot: used ? customer.length/used : null };
      const lost = after.customer_linked_cleared < baseline.customer_linked_cleared;
      const deferred = jobs.filter(r=>!cleared.includes(r));
      const verdict = lost ? 'throughput_lost' : used < baseline.review_slots ? (deferred.length && deferred.every(r=>r.demand === 'failure') ? 'failure_only_gain' : 'slots_freed_throughput_flat') : 'no_effect';
      return {cap, before: {...baseline}, after, deferred_changes: deferred.length, verdict};
    });
    const recommendation = results.filter(r=>r.verdict==='slots_freed_throughput_flat').map(r=>r.cap).sort((a,b)=>a-b)[0] ?? null;
    return { input_sha256: hash, caps: [...caps], window_days: windowDays, window_start_exclusive: new Date(start).toISOString(), window_end_inclusive: new Date(end).toISOString(), changes: rows.length, results, recommendation };
  }
  const api = {run, validate}; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BatchCap = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
