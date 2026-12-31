/* Shared, dependency-free analysis for Node and the browser. */
(function (root) {
  'use strict';
  const sensitive = /(^|\/)(?:security|auth|authentication|authorization|permissions?|crypto|migrations?)(?:\/|\.|$)/i;
  function analyze(input, options = {}) {
    const cutoff = options.cutoff ?? 40, band = options.band ?? 0.25, siblingHours = options.siblingHours ?? 48;
    if (!Number.isSafeInteger(cutoff) || cutoff <= 0) throw new Error('cutoff must be a positive integer');
    if (typeof band !== 'number' || !Number.isFinite(band) || band <= 0 || band > 1) throw new Error('band must be greater than 0 and at most 1');
    if (typeof siblingHours !== 'number' || !Number.isFinite(siblingHours) || siblingHours < 0) throw new Error('sibling-hours must be a nonnegative number');
    if (!Array.isArray(input)) throw new Error('input must be an array of merged changes');
    const ids = new Set();
    const changes = input.map((c, i) => {
      if (!c || typeof c !== 'object' || Array.isArray(c) || !(['string', 'number'].includes(typeof c.id)) || String(c.id).trim() === '' || (typeof c.id === 'number' && !Number.isSafeInteger(c.id))) throw new Error(`change ${i}: invalid id`);
      const id = String(c.id);
      if (ids.has(id)) throw new Error(`duplicate id: ${id}`); ids.add(id);
      if (typeof c.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(c.merged_at) || !Number.isFinite(Date.parse(c.merged_at))) throw new Error(`change ${id}: invalid merged_at (use ISO timestamp with timezone)`);
      if (!Array.isArray(c.files) || !c.files.length) throw new Error(`change ${id}: files must be a nonempty array`);
      let size = 0; const paths = new Set();
      for (const f of c.files) {
        if (!f || typeof f.path !== 'string' || !f.path.trim() || paths.has(f.path) || !Number.isSafeInteger(f.added) || f.added < 0 || !Number.isSafeInteger(f.deleted) || f.deleted < 0) throw new Error(`change ${id}: invalid or duplicate file`);
        paths.add(f.path); size += f.added + f.deleted;
        if (!Number.isSafeInteger(size)) throw new Error(`change ${id}: size is too large`);
      }
      const files = [...paths].sort();
      const isSensitive = files.some(p => sensitive.test(p));
      return {id, merged_at: new Date(c.merged_at).toISOString(), size, sensitive: isSensitive, tier: size < cutoff && !isSensitive ? 'low' : 'standard', files};
    }).sort((a, b) => a.merged_at.localeCompare(b.merged_at) || a.id.localeCompare(b.id, 'en'));
    const width = cutoff * band, lower = cutoff - width, upper = cutoff + width;
    const eligible = changes.filter(c => !c.sensitive);
    const below = eligible.filter(c => c.size >= lower && c.size < cutoff).length;
    const above = eligible.filter(c => c.size >= cutoff && c.size < upper).length;
    // Require at least three observations and a two-to-one imbalance.
    const crowded = below >= 3 && below >= 2 * Math.max(1, above);
    const low = changes.filter(c => c.tier === 'low');
    const parent = low.map((_, i) => i);
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) {
      if (Date.parse(low[j].merged_at) - Date.parse(low[i].merged_at) > siblingHours * 3600000) break;
      if (low[i].files.some(p => low[j].files.includes(p))) parent[find(j)] = find(i);
    }
    const groups = new Map(); low.forEach((c, i) => { const k = find(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); });
    const series = [...groups.values()].filter(g => g.length > 1).map(g => ({ids: g.map(c => c.id), start: g[0].merged_at, end: g[g.length - 1].merged_at, total_size: g.reduce((n, c) => n + c.size, 0), shared_files: [...new Set(g.flatMap(c => c.files).filter(p => g.filter(c => c.files.includes(p)).length > 1))].sort()}));
    return {parameters: {cutoff, band, sibling_hours: siblingHours}, density: {lower, cutoff, upper, below, above, crowded, excluded_sensitive: changes.length - eligible.length}, changes, series};
  }
  root.TierCutoffCrowding = {analyze};
})(globalThis);
