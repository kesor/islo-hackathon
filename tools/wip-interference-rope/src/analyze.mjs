const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const rank = { approved: 0, review: 1, open: 2 };

// Weighted Jaccard: shared churn / total churn, counting each file once.
export function similarity(a, b) {
  const keys = new Set([...Object.keys(a.files), ...Object.keys(b.files)]);
  let intersection = 0, union = 0;
  for (const key of keys) {
    intersection += Math.min(a.files[key] ?? 0, b.files[key] ?? 0);
    union += Math.max(a.files[key] ?? 0, b.files[key] ?? 0);
  }
  return union ? intersection / union : 0;
}

export function analyze(input, threshold = 0.05) {
  if (!Array.isArray(input)) throw new Error('Input must be an array of streams');
  if (typeof threshold !== 'number' || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) throw new Error('Threshold must be between 0 and 1');
  const ids = new Set();
  const streams = input.map((s, i) => {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !s.id.trim()) throw new Error(`Stream ${i}: id must be a non-empty string`);
    if (ids.has(s.id)) throw new Error(`Duplicate id: ${s.id}`);
    ids.add(s.id);
    if (!Object.hasOwn(rank, s.state)) throw new Error(`${s.id}: invalid state`);
    if (typeof s.age_days !== 'number' || !Number.isFinite(s.age_days) || s.age_days < 0) throw new Error(`${s.id}: age_days must be non-negative`);
    if (!s.files || typeof s.files !== 'object' || Array.isArray(s.files)) throw new Error(`${s.id}: files must be an object`);
    if (s.value_link != null && (typeof s.value_link !== 'string' || !s.value_link.trim())) throw new Error(`${s.id}: value_link must be a non-empty string`);
    const files = {};
    for (const [path, churn] of Object.entries(s.files).sort(([a], [b]) => cmp(a, b))) {
      if (!path || typeof churn !== 'number' || !Number.isFinite(churn) || churn < 0) throw new Error(`${s.id}: invalid churn for ${path}`);
      Object.defineProperty(files, path, { value: churn, enumerable: true, configurable: true });
    }
    return { id: s.id, state: s.state, age_days: s.age_days, ...(s.value_link == null ? {} : {value_link: s.value_link}), files };
  }).sort((a, b) => cmp(a.id, b.id));
  const edges = streams.map(() => []);
  for (let i = 0; i < streams.length; i++) for (let j = i + 1; j < streams.length; j++) {
    const score = similarity(streams[i], streams[j]);
    if (score > 0 && score >= threshold) { edges[i].push(j); edges[j].push(i); }
  }
  const seen = new Set(), clusters = [], independent = [];
  for (let i = 0; i < streams.length; i++) {
    if (seen.has(i)) continue;
    const stack = [i], component = []; seen.add(i);
    while (stack.length) { const n = stack.pop(); component.push(streams[n]); for (const next of edges[n]) if (!seen.has(next)) { seen.add(next); stack.push(next); } }
    if (component.length === 1) { independent.push(component[0]); continue; }
    component.sort((a, b) => rank[a.state] - rank[b.state] || b.age_days - a.age_days || cmp(a.id, b.id));
    const members = component.map(s => ({...s, overlap_churn: Object.entries(s.files).reduce((sum, [path, churn]) => sum + (component.some(other => other !== s && Object.hasOwn(other.files, path) && other.files[path] > 0) ? churn : 0), 0)}));
    clusters.push({ admit: members[0], hold: members.slice(1) });
  }
  clusters.sort((a, b) => cmp(a.admit.id, b.admit.id));
  const rope = clusters.flatMap(c => c.hold).sort((a, b) => cmp(a.id, b.id));
  const linked = rope.filter(s => s.value_link).length;
  return { threshold, summary: { streams: streams.length, independent: independent.length, held: rope.length, held_share: streams.length ? Math.round(rope.length / streams.length * 1000) / 1000 : 0, held_value_linked: linked, untraced: rope.length - linked, overlap_churn: rope.reduce((n, s) => n + s.overlap_churn, 0) }, clusters, independent, rope };
}
