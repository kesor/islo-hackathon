(function (global) {
  'use strict';
  function analyze(input) {
    if (!input || !Array.isArray(input.prs)) throw Error('Input must contain a prs array');
    function date(value, label, required = false) {
      if (value == null && !required) return null;
      if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error(`Invalid timestamp: ${label}`);
      return Date.parse(value);
    }
    const asOf = date(input.as_of, 'as_of', true), map = new Map();
    for (const p of input.prs) {
      if (!p || !Number.isSafeInteger(p.number) || p.number <= 0 || map.has(p.number)) throw Error(`Invalid or duplicate PR number: ${p && p.number}`);
      const deps = p.depends_on == null ? [] : Array.isArray(p.depends_on) ? p.depends_on : [p.depends_on];
      if (deps.some(n => !Number.isSafeInteger(n) || n <= 0) || new Set(deps).size !== deps.length) throw Error(`Invalid dependencies for PR ${p.number}`);
      if (p.customer_ref != null && (typeof p.customer_ref !== 'string' || !p.customer_ref.trim())) throw Error(`Invalid customer_ref for PR ${p.number}`);
      const request = date(p.review_request_at, `PR ${p.number} review_request_at`, true);
      const action = date(p.first_human_action_at, `PR ${p.number} first_human_action_at`);
      const approved = date(p.approved_at, `PR ${p.number} approved_at`);
      const merged = date(p.merged_at, `PR ${p.number} merged_at`);
      const closed = date(p.closed_at, `PR ${p.number} closed_at`);
      if (request > asOf || [action, approved, merged, closed].some(t => t != null && t > asOf) || (action != null && action < request) || (approved != null && approved < request) || (merged != null && merged < request) || (closed != null && closed < request)) throw Error(`Invalid chronology for PR ${p.number}`);
      map.set(p.number, {number:p.number, deps, customer:p.customer_ref ?? null, request, action, merged, closed});
    }
    for (const p of map.values()) for (const n of p.deps) if (!map.has(n)) throw Error(`PR ${p.number} has unknown dependency PR ${n}`);
    const state = new Map(), memo = new Map();
    function visit(n, path = []) {
      if (state.get(n) === 1) throw Error(`Dependency cycle: ${[...path, n].map(x => `PR ${x}`).join(' -> ')}`);
      if (state.get(n) === 2) return memo.get(n);
      state.set(n, 1);
      const p = map.get(n), ancestors = new Set(), roots = new Set();
      for (const d of p.deps) { const v = visit(d, [...path, n]); ancestors.add(d); for (const a of v.ancestors) ancestors.add(a); for (const r of v.roots) roots.add(r); }
      if (!p.deps.length) roots.add(n);
      const result = {ancestors, roots}; memo.set(n, result); state.set(n, 2); return result;
    }
    for (const n of map.keys()) visit(n);
    const rows = [...map.values()].map(p => {
      const {ancestors, roots} = memo.get(p.number), end = p.action ?? asOf;
      // Any unsettled upstream PR blocks through the observation end.
      let release = p.request;
      for (const n of ancestors) { const up = map.get(n); const settled = up.merged ?? up.closed; release = Math.max(release, settled ?? end); }
      const dependency = Math.max(0, Math.min(end, release) - p.request) / 3600000;
      const t1 = (end - p.request) / 3600000;
      return {number:p.number, chain_roots:[...roots].sort((a,b)=>a-b), chain_root:Math.min(...roots), dependent_count:[...memo.values()].filter(v=>v.ancestors.has(p.number)).length, customer_ref:p.customer, status:p.action == null ? 'open-waiting' : 'completed', T1_hours:t1, T1_dependency:dependency, T1_queue:t1-dependency};
    }).sort((a,b)=>a.chain_root-b.chain_root || (a.number === a.chain_root ? -1 : b.number === b.chain_root ? 1 : a.number-b.number));
    const customers = Object.create(null);
    for (const p of rows) if (p.customer_ref != null) customers[p.customer_ref] = (customers[p.customer_ref] || 0) + p.T1_dependency;
    const completed = rows.filter(p=>p.status === 'completed');
    return {as_of:input.as_of, prs:rows, chains:[...map.values()].filter(p=>!p.deps.length).map(p=>({root:p.number, dependent_count:rows.find(r=>r.number===p.number).dependent_count})).sort((a,b)=>a.root-b.root), customer_blocked_hours:customers, customer_blocked_days:Object.fromEntries(Object.entries(customers).map(([k,v])=>[k,v/24])), averages: {completed_count:completed.length, T1_hours:completed.length ? completed.reduce((s,p)=>s+p.T1_hours,0)/completed.length : null, T1_dependency:completed.length ? completed.reduce((s,p)=>s+p.T1_dependency,0)/completed.length : null, T1_queue:completed.length ? completed.reduce((s,p)=>s+p.T1_queue,0)/completed.length : null}};
  }
  global.BlockedBehind = {analyze};
})(globalThis);
