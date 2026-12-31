const DAY = 86400000;
const classes = ['value', 'failure', 'unlinked'];
const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
function date(value, name) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${name}: ${value}`);
  return Date.parse(value);
}
function trailers(change) {
  const found = {};
  for (const line of (change.body || '').split(/\r?\n/)) {
    const m = line.match(/^\s*(Demand|Rework-Of|Customer-Request):\s*(.*?)\s*$/i);
    if (m) found[m[1].toLowerCase()] = m[2];
  }
  return found;
}
export function classify(change) {
  const t = trailers(change), demand = (t.demand || '').toLowerCase();
  if (demand) {
    if (['value', 'customer value'].includes(demand)) return 'value';
    if (['failure', 'failure demand'].includes(demand)) return 'failure';
    if (demand === 'unlinked') return 'unlinked';
    throw new Error(`Unknown Demand trailer: ${t.demand}`);
  }
  if (t['rework-of'] || /^(?:fix(?:es)?|bugfix|hotfix|revert|regression)(?:\b|:)/i.test(change.subject || '')) return 'failure';
  return t['customer-request'] && t['customer-request'].toLowerCase() !== 'none' ? 'value' : 'unlinked';
}
export function analyze(input) {
  if (!input || !Array.isArray(input.changes) || !Array.isArray(input.releases) || !Array.isArray(input.requests)) throw new Error('Input requires changes, releases and requests arrays');
  const end = date(input.window_end, 'window_end');
  const register = new Set(input.requests.map(r => typeof r === 'string' ? r : r.id));
  const changes = input.changes.map(c => ({...c, time: date(c.merged_at, 'merged_at'), class: classify(c), trailers: trailers(c)}));
  if (changes.some(c => typeof c.sha !== 'string' || !c.sha)) throw new Error('Each change requires a SHA');
  if (new Set(changes.map(c => c.sha)).size !== changes.length) throw new Error('Duplicate change SHA');
  const releases = input.releases.map(r => ({name: String(r.name), time: date(r.released_at, 'released_at'), shas: new Set(r.shas || [])})).filter(r => r.time <= end).sort((a,b) => a.time-b.time || a.name.localeCompare(b.name));
  const visible = changes.filter(c => c.time <= end);
  const releaseRows = releases.map(r => ({name: r.name, released_at: new Date(r.time).toISOString(), value: 0, failure: 0, unlinked: 0, released_total: 0}));
  const inv = Object.fromEntries(classes.map(k => [k, {count:0, age_days:0}]));
  const byClass = Object.fromEntries(classes.map(k => [k, {released:0, unreleased:0}]));
  const links = {resolved:0, dangling:0, missing:0};
  const leads = [];
  for (const c of visible) {
    if (c.class === 'value') {
      const id = c.trailers['customer-request'];
      if (!id || id.toLowerCase() === 'none') links.missing++;
      else if (register.has(id)) links.resolved++;
      else links.dangling++;
    }
    const index = releases.findIndex(r => r.time >= c.time && r.shas.has(c.sha));
    if (index >= 0) {
      releaseRows[index][c.class]++; releaseRows[index].released_total++; byClass[c.class].released++;
      if (c.class === 'value') leads.push((releases[index].time - c.time) / DAY);
    } else { inv[c.class].count++; inv[c.class].age_days += (end-c.time)/DAY; byClass[c.class].unreleased++; }
  }
  for (const c of classes) inv[c].age_days = round(inv[c].age_days);
  const released = releaseRows.reduce((n,r) => n+r.released_total,0), unreleased = visible.length-released;
  leads.sort((a,b) => a-b);
  const median = leads.length ? round(leads.length % 2 ? leads[(leads.length-1)/2] : (leads[leads.length/2-1]+leads[leads.length/2])/2) : null;
  const flags = [];
  if (inv.failure.count + inv.unlinked.count > inv.value.count) flags.push('non_value_inventory_exceeds_value');
  if (links.dangling) flags.push('dangling_customer_links');
  if (links.missing) flags.push('value_without_request_id');
  if (!releases.length) flags.push('no_releases');
  return {window_end:new Date(end).toISOString(), counts:{changes:visible.length, out_of_window:changes.length-visible.length, released, unreleased}, throughput:{value_released:byClass.value.released, value_share:released ? byClass.value.released/released : null}, inventory:{count:unreleased, age_days:round(classes.reduce((n,c)=>n+inv[c].age_days,0)), by_class:inv}, lead_time:{median_days:median, p90_days:leads.length ? round(leads[Math.ceil(leads.length*.9)-1]) : null, value_count:leads.length}, links, by_class:byClass, releases:releaseRows, flags, not_measured:['Revenue, operating expense, customer adoption, and actual customer outcomes are not measured. A released change is a proxy for value, not financial throughput.'], rows:visible.map(c=>({sha:c.sha,class:c.class}))};
}
