export function analyze(input, {minPairs = 5, breachRate = 0.2} = {}) {
  if (!Number.isSafeInteger(minPairs) || minPairs < 0 || !Number.isFinite(breachRate) || breachRate < 0 || breachRate > 1) throw new Error('Invalid rule: minPairs must be a non-negative integer and breachRate must be between 0 and 1');
  if (!input || !Array.isArray(input.prs)) throw new Error('Expected an object with a prs array');
  const rank = {value: 0, failure: 1, expedite: 2};
  const groups = new Map();
  for (const [i, p] of input.prs.entries()) {
    if (!p || typeof p !== 'object' || !['string', 'number'].includes(typeof p.id) || String(p.id).trim() === '' || typeof p.area !== 'string' || !p.area.trim() || !Object.hasOwn(rank, p.priority)) throw new Error(`Invalid PR at index ${i}: id, area and priority are required`);
    const parse = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;
    const opened = parse(p.opened_at), touched = p.first_touch_at === null ? null : parse(p.first_touch_at);
    if (!Number.isFinite(opened) || (touched !== null && (!Number.isFinite(touched) || touched < opened))) throw new Error(`Invalid timestamps at PR index ${i}`);
    if (!groups.has(p.area)) groups.set(p.area, []);
    groups.get(p.area).push({opened, touched, priority: p.priority});
  }
  const areas = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([area, prs]) => {
    let comparable_pairs = 0, inversions = 0, justified_inversions = 0, unjustified_inversions = 0, wait = 0;
    for (let i = 0; i < prs.length; i++) for (let j = i + 1; j < prs.length; j++) {
      let a = prs[i], b = prs[j];
      if (a.touched === null || b.touched === null || a.opened === b.opened) continue;
      if (a.opened > b.opened) [a, b] = [b, a];
      if (b.opened > a.touched) continue;
      comparable_pairs++;
      if (b.touched < a.touched) {
        inversions++;
        if (rank[b.priority] > rank[a.priority]) justified_inversions++;
        else { unjustified_inversions++; wait += a.touched - b.touched; }
      }
    }
    const unjustified_rate = comparable_pairs ? unjustified_inversions / comparable_pairs : 0;
    return {area, prs: prs.length, open_waiting: prs.filter(p => p.touched === null).length, comparable_pairs, inversions, justified_inversions, unjustified_inversions, unjustified_rate, head_of_line_wait_hours: wait / 3600000, verdict: comparable_pairs < minPairs ? 'insufficient-data' : unjustified_rate > breachRate ? 'discipline-breach' : 'order-holds'};
  });
  return {areas, rule: {minPairs, breachRate}};
}
