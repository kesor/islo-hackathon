(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BlastRadius = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function strings(value, label) {
    if (!Array.isArray(value) || value.some(x => typeof x !== 'string' || !x)) throw new Error(label + ' must be an array of non-empty strings');
  }
  function analyze(data, depth = Infinity) {
    if (!(depth === Infinity || (Number.isSafeInteger(depth) && depth >= 0))) throw new Error('depth must be a non-negative integer');
    if (!data || typeof data !== 'object' || Array.isArray(data) || !data.reverse_deps || typeof data.reverse_deps !== 'object' || Array.isArray(data.reverse_deps) || !Array.isArray(data.prs)) throw new Error('expected reverse_deps object and prs array');
    for (const [file, deps] of Object.entries(data.reverse_deps)) { if (!file) throw new Error('dependency paths must not be empty'); strings(deps, 'reverse_deps.' + file); }
    const rows = data.prs.map((pr, index) => {
      if (!pr || typeof pr !== 'object' || !['string', 'number'].includes(typeof pr.id) || String(pr.id) === '' || typeof pr.customer_linked !== 'boolean') throw new Error('prs[' + index + '] requires id and boolean customer_linked');
      strings(pr.changed_files, 'changed_files');
      if (pr.declared_blast_radius !== null) strings(pr.declared_blast_radius, 'declared_blast_radius');
      const seen = new Set(pr.changed_files), queue = [...seen].map(file => [file, 0]);
      for (let i = 0; i < queue.length; i++) {
        const [file, level] = queue[i];
        if (level >= depth) continue;
        for (const dependent of Object.hasOwn(data.reverse_deps, file) ? data.reverse_deps[file] : []) {
          if (!seen.has(dependent)) { seen.add(dependent); queue.push([dependent, level + 1]); }
        }
      }
      const closure = [...seen].sort();
      const missed_files = pr.declared_blast_radius === null ? closure : closure.filter(file => !pr.declared_blast_radius.some(entry => entry.endsWith('/') ? file.startsWith(entry) : file === entry));
      const status = pr.declared_blast_radius === null ? 'undeclared' : missed_files.length ? 'understated' : 'complete';
      return { id: pr.id, customer_linked: pr.customer_linked, status, closure, missed_files, understatement_fraction: closure.length ? missed_files.length / closure.length : 0 };
    });
    const aggregate = { total: rows.length, complete: 0, understated: 0, undeclared: 0, customer_linked: { total: 0, complete: 0, failure_demand: 0 }, other: { total: 0, complete: 0, failure_demand: 0 }, failure_demand: 0 };
    for (const row of rows) {
      aggregate[row.status]++;
      const group = row.customer_linked ? aggregate.customer_linked : aggregate.other;
      group.total++;
      if (row.status === 'complete') group.complete++; else { group.failure_demand++; aggregate.failure_demand++; }
    }
    return { depth: depth === Infinity ? null : depth, aggregate, prs: rows };
  }
  return { analyze };
});
