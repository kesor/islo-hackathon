const periodPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const dayPattern = /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/;
const validDay = s => dayPattern.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const cents = n => Math.round((n + Number.EPSILON) * 100) / 100;
const fail = message => { throw new Error(message); };
export function parseCommits(text) {
  return text.split(/\r?\n/).filter(line => line.trim()).map((line, i) => {
    let c; try { c = JSON.parse(line); } catch { fail(`Invalid commits JSONL at line ${i + 1}`); }
    if (!c || typeof c.sha !== 'string' || !/^[a-f0-9]{4,64}$/i.test(c.sha) || typeof c.date !== 'string' || !validDay(c.date.slice(0, 10)) || (c.date.length > 10 && !/^\d{4}-\d{2}-\d{2}T/.test(c.date)) || (c.date.length > 10 && Number.isNaN(Date.parse(c.date))) || typeof c.subject !== 'string' || !Number.isFinite(c.lines_changed) || c.lines_changed < 0 || !Number.isInteger(c.lines_changed) || !Number.isInteger(c.files_changed) || c.files_changed < 0 || !c.trailers || typeof c.trailers !== 'object' || Array.isArray(c.trailers)) fail(`Invalid commit at line ${i + 1}`);
    return { sha: c.sha.toLowerCase(), date: c.date.slice(0, 10), subject: c.subject, lines_changed: c.lines_changed, trailers: c.trailers };
  });
}
function csvRows(text) {
  // RFC 4180 fields, including quoted commas and newlines.
  const rows = []; let row = [], field = '', quoted = false, closed = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else { quoted = false; closed = true; } } else field += ch; }
    else if (ch === '"' && !field && !closed) quoted = true;
    else if (ch === ',' || ch === '\n' || ch === '\r') { row.push(field); field = ''; closed = false; if (ch !== ',') { if (ch === '\r' && text[i + 1] === '\n') i++; if (row.some(x => x !== '')) rows.push(row); row = []; } }
    else { if (closed || ch === '"') fail('Invalid spend CSV'); field += ch; }
  }
  if (quoted) fail('Invalid spend CSV');
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
export function parseSpend(text) {
  const rows = csvRows(text); const header = rows.shift();
  if (!header || header.join(',') !== 'period,ci_usd,ai_usd,other_usd') fail('Invalid spend CSV header');
  const result = new Map();
  for (const row of rows) {
    if (row.length !== 4 || !periodPattern.test(row[0]) || result.has(row[0]) || row.slice(1).some(x => !/^(?:\d+)(?:\.\d{1,2})?$/.test(x))) fail('Invalid spend CSV row');
    const amount = row.slice(1).reduce((a, x) => a + Number(x), 0);
    if (!Number.isFinite(amount) || amount > Number.MAX_SAFE_INTEGER / 100) fail('Invalid spend amount');
    result.set(row[0], cents(amount));
  }
  return result;
}
export function parseRequests(text) {
  let rows; try { rows = JSON.parse(text); } catch { fail('Invalid requests JSON'); }
  if (!Array.isArray(rows)) fail('Requests must be an array');
  const map = new Map();
  for (const r of rows) {
    if (!r || typeof r.id !== 'string' || !r.id.trim() || map.has(r.id) || (r.attributed_value_usd != null && (typeof r.attributed_value_usd !== 'number' || !Number.isFinite(r.attributed_value_usd) || r.attributed_value_usd < 0)) || (r.due_date != null && (typeof r.due_date !== 'string' || !validDay(r.due_date)))) fail('Invalid request');
    map.set(r.id, { value: r.attributed_value_usd, due: r.due_date });
  }
  return map;
}
function values(trailers, name) {
  return Object.entries(trailers).filter(([k]) => k.toLowerCase() === name).flatMap(([, v]) => Array.isArray(v) ? v : [v]).filter(v => typeof v === 'string').flatMap(v => v.split(/\s*,\s*/)).map(v => v.trim()).filter(Boolean);
}
function report(commits, spend, requests, period) {
  if (!periodPattern.test(period)) fail(`Invalid period: ${period}`);
  if (!spend.has(period)) fail(`Missing spend row for ${period}`);
  const cs = commits.filter(c => c.date.startsWith(period + '-')); const shas = cs.map(c => c.sha);
  const counts = { value: 0, failure: 0, unlinked: 0 }, weights = { value: 0, failure: 0, unlinked: 0 }, ids = new Set(), shipped = new Map();
  for (const c of cs) {
    const fixes = values(c.trailers, 'fixes');
    const isFix = fixes.some(v => (v.match(/\b[0-9a-f]{4,64}\b/ig) || []).some(ref => shas.some(sha => sha.startsWith(ref.toLowerCase()))));
    const isFailure = /^revert\b/i.test(c.subject.trim()) || values(c.trailers, 'reverts').length > 0 || isFix;
    const requestIds = values(c.trailers, 'customer-request');
    const bucket = isFailure ? 'failure' : requestIds.length ? 'value' : 'unlinked';
    counts[bucket]++; weights[bucket] += c.lines_changed;
    if (bucket === 'value') for (const id of requestIds) { ids.add(id); if (!shipped.has(id) || c.date < shipped.get(id)) shipped.set(id, c.date); }
  }
  // With no changed lines, distribute equally; with no commits, retain OE as unlinked.
  let total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (!total && cs.length) { Object.assign(weights, counts); total = cs.length; }
  if (!total) { weights.unlinked = 1; total = 1; }
  const oe = spend.get(period), oeCents = Math.round(oe * 100);
  const names = ['value', 'failure', 'unlinked'];
  const exact = names.map(k => oeCents * weights[k] / total), allocated = exact.map(Math.floor);
  let remainder = oeCents - allocated.reduce((a, b) => a + b, 0);
  for (const i of [0, 1, 2].sort((a, b) => (exact[b] - allocated[b]) - (exact[a] - allocated[a]) || a - b)) { if (remainder-- > 0) allocated[i]++; }
  const by = Object.fromEntries(names.map((k, i) => [k, allocated[i] / 100]));
  let late = 0, value = 0, complete = requests !== null;
  if (requests) for (const id of ids) { const r = requests.get(id); if (!r || r.value == null) complete = false; else value += r.value; if (r?.due && shipped.get(id) > r.due) late++; }
  return { period, cleared_requests: ids.size, commits: counts, oe_usd: oe, oe_by_bucket_usd: by, cost_per_cleared_request_usd: ids.size ? cents(oe / ids.size) : null, failure_oe_share: oe ? by.failure / oe : null, unlinked_oe_share: oe ? by.unlinked / oe : null, late_requests: requests ? late : null, cleared_value_minus_oe_usd: complete ? cents(value - oe) : null, overproduction_index: null };
}
export function ledger(commits, spend, requests, period, compare) {
  const result = report(commits, spend, requests, period);
  if (compare) {
    if (!periodPattern.test(compare) || compare >= period) fail('Comparison period must precede the reporting period');
    const base = report(commits, spend, requests, compare);
    const previousCommits = Object.values(base.commits).reduce((a, b) => a + b, 0), currentCommits = Object.values(result.commits).reduce((a, b) => a + b, 0);
    if (base.cleared_requests && result.cleared_requests > base.cleared_requests && previousCommits) result.overproduction_index = ((currentCommits - previousCommits) / previousCommits) / ((result.cleared_requests - base.cleared_requests) / base.cleared_requests);
  }
  return result;
}
