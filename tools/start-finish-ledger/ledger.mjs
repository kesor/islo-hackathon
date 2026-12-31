const WEEK = 7 * 86400000;
const round = n => Math.round(n * 10000) / 10000;

export function buildLedger(input, options = {}) {
  const regex = new RegExp(options.keyRegex || '([A-Z]+-\\d+|#\\d+)');
  const events = Array.isArray(input) ? input : input.events;
  if (!Array.isArray(events)) throw Error('Input must be an array or an object with an events array');
  const from = Date.parse(options.since || input.since || '1970-01-01T00:00:00Z');
  const to = Date.parse(options.until || input.until || new Date().toISOString());
  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) throw Error('Invalid window: since must precede until');
  const tolerance = options.tolerance === undefined ? 0.25 : Number(options.tolerance);
  if (!Number.isFinite(tolerance) || tolerance < 0) throw Error('Tolerance must be a nonnegative number');
  const allowed = new Set(['branch_push','opened','reopened','resubmitted','review_requested','changes_requested','closed','merged']);
  const rows = events.map((e, i) => {
    if (!e || !allowed.has(e.type) || !Number.isFinite(Date.parse(e.timestamp))) throw Error(`Invalid event at index ${i}`);
    if (e.review_minutes !== undefined && (!Number.isFinite(e.review_minutes) || e.review_minutes < 0)) throw Error(`Invalid review_minutes at index ${i}`);
    const text = [e.key, e.branch, e.title, e.changelog].filter(x => typeof x === 'string').join(' ');
    const match = regex.exec(text);
    return { ...e, key: match ? (match[1] || match[0]) : null, time: Date.parse(e.timestamp), order: i };
  }).filter(e => e.time < to).sort((a,b) => a.time-b.time || a.order-b.order);
  const items = new Map(); let unkeyedEvents = 0;
  const get = key => { if (!items.has(key)) items.set(key, {key, starts:0, landings:0, restart_review_minutes:0, queue:[], customer_linked_landings:0, repair_landings:0}); return items.get(key); };
  let area = 0, last = from, wip = 0, windowLandings = 0, leadTotal = 0, measuredLandings = 0;
  for (const e of rows) {
    if (!e.key) { unkeyedEvents++; continue; }
    const item = get(e.key);
    if (e.time >= from) { area += wip * (e.time - last); last = e.time; }
    const start = ['branch_push','opened','reopened','resubmitted'].includes(e.type);
    if (start) { item.starts++; if (item.starts > item.landings) { item.queue.push(e.time); wip++; } }
    if (e.type === 'merged') {
      item.landings++;
      if (e.customer_linked === true && e.repair !== true) item.customer_linked_landings++;
      if (e.repair === true) item.repair_landings++;
      const begun = item.queue.shift();
      if (begun !== undefined) wip--;
      if (e.time >= from) { windowLandings++; if (begun !== undefined) { leadTotal += e.time-begun; measuredLandings++; } }
    }
    if (e.type === 'changes_requested' && item.starts >= 2) item.restart_review_minutes += e.review_minutes || 0;
  }
  area += wip * (to-last);
  const resultItems = [...items.values()].map(i => ({key:i.key, starts:i.starts, landings:i.landings, open_starts:Math.max(0,i.starts-i.landings), restart_review_minutes:round(i.restart_review_minutes), oldest_open_days:i.queue.length ? round((to-i.queue[0])/86400000) : null, customer_linked_landings:i.customer_linked_landings, repair_landings:i.repair_landings})).sort((a,b)=>a.key.localeCompare(b.key,'en'));
  const candidates = resultItems.filter(i=>i.open_starts>0).sort((a,b)=>a.oldest_open_days-b.oldest_open_days || a.starts-b.starts || a.key.localeCompare(b.key,'en')).slice(0,Math.ceil(resultItems.filter(i=>i.open_starts>0).length*.25)).map(i=>i.key);
  const meanWip = area/(to-from), throughput = windowLandings/((to-from)/WEEK), leadWeeks = measuredLandings ? leadTotal/measuredLandings/WEEK : 0, predicted = throughput*leadWeeks;
  const residual = meanWip-predicted, relative = Math.abs(residual)/Math.max(meanWip, predicted, 1);
  return {window:{since:new Date(from).toISOString(),until:new Date(to).toISOString()}, items:resultItems, unkeyed:{events:unkeyedEvents}, summary:{open_starts:resultItems.reduce((s,i)=>s+i.open_starts,0), window_landings:windowLandings, weekly_throughput:round(throughput), mean_lead_time_weeks:measuredLandings ? round(leadWeeks) : null, measured_landings:measuredLandings, observed_mean_wip:round(meanWip), predicted_wip:measuredLandings ? round(predicted) : null, residual:measuredLandings ? round(residual) : null, relative_residual:measuredLandings ? round(relative) : null, tolerance, residual_status:measuredLandings ? (relative > tolerance ? 'outside tolerance' : 'within tolerance') : 'insufficient data', customer_linked_landings:resultItems.reduce((s,i)=>s+i.customer_linked_landings,0), repair_landings:resultItems.reduce((s,i)=>s+i.repair_landings,0)}, freeze_candidates:candidates, restart_ranking:resultItems.filter(i=>i.starts>=2).sort((a,b)=>b.restart_review_minutes-a.restart_review_minutes || a.key.localeCompare(b.key,'en')).map(i=>i.key)};
}
