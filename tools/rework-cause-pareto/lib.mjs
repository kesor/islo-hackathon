const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
const stamp = (s, label) => { if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(s) || !Number.isFinite(Date.parse(s))) throw Error(`Invalid ${label}`); return Date.parse(s); };
export function analyze(items, catalog, from, to, top = Infinity) {
  const lo = stamp(from, 'from'), hi0 = stamp(to, 'to');
  const hi = /^\d{4}-\d\d-\d\d$/.test(to) ? hi0 + 86400000 : hi0;
  if (hi <= lo || !(top > 0)) throw Error('Invalid window or top');
  const definitions = Array.isArray(catalog) ? catalog : catalog?.causes;
  if (!Array.isArray(definitions) || !Array.isArray(items)) throw Error('Invalid items or causes');
  const codes = new Set();
  const rules = definitions.map(c => { if (!c || typeof c.code !== 'string' || !c.code || c.code === 'unclassified' || codes.has(c.code) || typeof c.pattern !== 'string' || typeof c.description !== 'string') throw Error('Invalid cause'); codes.add(c.code); return {code:c.code, regex:new RegExp(c.pattern, 'i')}; });
  const rows = [], landedItems = []; let startsTotal = 0, firstLanded = 0;
  for (const item of items) {
    if (!item || typeof item.item_id !== 'string' || typeof item.owner_area !== 'string' || !Array.isArray(item.starts) || !Array.isArray(item.reviews)) throw Error('Invalid item');
    const land = item.landed_at == null ? Infinity : stamp(item.landed_at, 'landed_at');
    const starts = item.starts.map(s => { if (!s || typeof s.outcome !== 'string' || !s.outcome) throw Error('Invalid start'); return {at:stamp(s.started_at,'started_at'), outcome:s.outcome.toLowerCase()}; }).sort((a,b)=>a.at-b.at);
    const reviews = item.reviews.map(r => { if (!r || typeof r.verdict !== 'string' || typeof r.reason_text !== 'string' || (r.review_duration_s != null && (!Number.isFinite(r.review_duration_s) || r.review_duration_s < 0))) throw Error('Invalid review'); return {at:stamp(r.at,'review at'), text:r.reason_text, seconds:r.review_duration_s ?? 0}; }).sort((a,b)=>a.at-b.at);
    if (land >= lo && land < hi) { landedItems.push(item.item_id); if (starts.length && starts[0].at <= land && ['landed','merged'].includes(starts[0].outcome)) firstLanded++; }
    starts.forEach((s,i) => {
      if (s.at < lo || s.at >= hi || s.at > land) return;
      startsTotal++;
      if (['landed','merged'].includes(s.outcome)) return;
      const end = Math.min(starts[i+1]?.at ?? Infinity, land);
      const associated = reviews.filter(r => r.at >= s.at && r.at < end);
      let code = 'unclassified';
      outer: for (const rule of rules) for (const review of associated) if (rule.regex.test(review.text)) { code = rule.code; break outer; }
      rows.push({code, item:item.item_id, area:item.owner_area, seconds:associated.reduce((n,r)=>n+r.seconds,0), at:s.at});
    });
  }
  const totals = new Map();
  for (const row of rows) { if (!totals.has(row.code)) totals.set(row.code,{code:row.code, starts:0, items:new Set(), seconds:0, areas:new Map()}); const c=totals.get(row.code); c.starts++; c.items.add(row.item); c.seconds+=row.seconds; c.areas.set(row.area,(c.areas.get(row.area)||0)+1); }
  const sorted=[...totals.values()].sort((a,b)=>b.starts-a.starts || a.code.localeCompare(b.code,'en')); let cum=0;
  const causes=sorted.map(c => { cum+=c.starts; return {code:c.code, starts:c.starts, share:round(c.starts/rows.length), cumulative_share:round(cum/rows.length), items:c.items.size, review_hours:round(c.seconds/3600), owner_areas:Object.fromEntries([...c.areas].sort(([a],[b])=>a.localeCompare(b,'en')))}; });
  const warnings=[]; if (!landedItems.length) warnings.push('No items landed in the window; yield and starts per landing are unavailable.');
  const unclassified=totals.get('unclassified')?.starts || 0; if (rows.length && unclassified/rows.length > .2) warnings.push('More than 20% of non-landing starts are unclassified.');
  const middle=lo+(hi-lo)/2;
  const leader = subset => { const counts=new Map(); for (const r of subset) counts.set(r.code,(counts.get(r.code)||0)+1); return [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0],'en'))[0]?.[0]; };
  const a=leader(rows.filter(r=>r.at<middle)), b=leader(rows.filter(r=>r.at>=middle)); if (a && b && a!==b) warnings.push(`Top cause flips between window halves (${a} to ${b}); investigate before focusing.`);
  const winner=causes[0];
  return {window:{from,to}, landed:landedItems.length, starts_total:startsTotal, starts_per_landing:landedItems.length ? round(startsTotal/landedItems.length) : null, first_start_landing_yield:landedItems.length ? round(firstLanded/landedItems.length) : null, non_landing_starts:rows.length, causes:causes.slice(0,top), relief_projection:winner ? {code:winner.code, starts_removed:winner.starts, projected_starts_per_landing:landedItems.length ? round((startsTotal-winner.starts)/landedItems.length) : null, review_hours_returned:winner.review_hours, assumption:'All starts attributed to this cause and their recorded review time are removed; landed throughput stays constant.'} : null, warnings};
}
