// Shared, environment-independent analysis. Windows are fixed UTC epoch-aligned intervals.
export class InputError extends Error {}
export class EmptyWindowError extends Error {}
const HOUR = 3600000;
const DAY = 24 * HOUR;

function date(value, field, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d)$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new InputError(`${field} must be an ISO timestamp with a timezone`);
  }
  return Date.parse(value);
}

export function analyze(input, options = {}) {
  if (!Array.isArray(input)) throw new InputError('Input must be a JSON array');
  const offset = options.plannedOffsetHours ?? 0;
  const days = options.windowDays ?? 14;
  const green = options.zoneGreen ?? 1 / 3;
  const red = options.zoneRed ?? 2 / 3;
  if (!Number.isFinite(offset) || offset < 0 || !Number.isSafeInteger(days) || days < 1 || days > 3660 || !Number.isFinite(green) || !Number.isFinite(red) || green < 0 || red > 1 || green >= red) throw new InputError('Invalid offset, window length, or zone thresholds');
  if (options.bufferHours != null && (!Number.isFinite(options.bufferHours) || options.bufferHours <= 0)) throw new InputError('Buffer must be greater than zero');
  const ids = new Set();
  const items = input.map((item, i) => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || !((typeof item.id === 'string' && item.id.trim()) || (typeof item.id === 'number' && Number.isSafeInteger(item.id)))) throw new InputError(`Item ${i}: id is required`);
    const key = String(item.id);
    if (ids.has(key)) throw new InputError(`Duplicate item id: ${key}`);
    ids.add(key);
    const released = date(item.released_at, 'released_at', true);
    const review = date(item.reached_review_at, 'reached_review_at', true);
    const merged = date(item.merged_at, 'merged_at');
    const shipped = date(item.shipped_at, 'shipped_at');
    if (review < released || (merged !== null && merged < review) || (shipped !== null && (merged === null || shipped < merged))) throw new InputError(`Item ${key}: timestamps are out of order`);
    if (item.changelog_ref != null && (typeof item.changelog_ref !== 'string' || !item.changelog_ref.trim())) throw new InputError(`Item ${key}: changelog_ref must be a nonempty string or null`);
    return { id: item.id, released, review, shipped, ref: item.changelog_ref ?? null, elapsed: (review - released) / HOUR };
  });
  if (!items.length) throw new EmptyWindowError('No items in analysis window');
  const elapsed = items.map(item => item.elapsed).sort((a, b) => a - b);
  // A zero p80 has no usable denominator; one hour preserves zero penetration.
  const buffer = options.bufferHours ?? (elapsed[Math.ceil(elapsed.length * 0.8) - 1] || 1);
  const width = days * DAY;
  const start = Math.floor(Math.min(...items.map(item => item.released)) / width) * width;
  const end = Math.floor(Math.max(...items.map(item => Math.max(item.released, item.shipped ?? item.released))) / width) * width;
  if ((end - start) / width > 10000) throw new InputError('Reporting range is too large');
  const buckets = [];
  for (let t = start; t <= end; t += width) buckets.push({ start: new Date(t).toISOString(), end: new Date(t + width).toISOString(), entries: [], shipped: new Set() });
  const penetrations = items.map(item => {
    const penetration = Math.max(0, (item.elapsed - offset) / buffer);
    const zone = penetration <= green ? 'green' : penetration <= red ? 'yellow' : 'red';
    const index = Math.floor((item.released - start) / width);
    buckets[index].entries.push({zone, ref: item.ref});
    if (zone === 'red' && item.ref && item.shipped !== null) buckets[Math.floor((item.shipped - start) / width)].shipped.add(item.ref);
    return {id: item.id, penetration, zone};
  }).sort((a, b) => String(a.id).localeCompare(String(b.id), 'en'));
  const windows = buckets.map(bucket => {
    const n = bucket.entries.length;
    const count = zone => bucket.entries.filter(item => item.zone === zone).length;
    const value = bucket.entries.filter(item => item.ref !== null);
    return {start: bucket.start, end: bucket.end, n, green_share: n ? count('green') / n : null, yellow_share: n ? count('yellow') / n : null, red_share: n ? count('red') / n : null, value_red_share: value.length ? value.filter(item => item.zone === 'red').length / value.length : null, shipped_value_from_red: bucket.shipped.size};
  });
  const last = windows.slice(-2);
  let recommendation = 'hold_steady';
  let rule = 'Fewer than two consecutive populated windows, or mixed red shares: hold steady.';
  if (last.length === 2 && last.every(window => window.red_share !== null)) {
    if (last.every(window => window.red_share >= 0.33)) { recommendation = 'hold_starts'; rule = 'Both latest windows have red share at least 0.33: hold starts.'; }
    else if (last.every(window => window.red_share <= 0.10)) { recommendation = 'release_one_permit'; rule = 'Both latest windows have red share at most 0.10: release one permit.'; }
  }
  return {buffer_hours: buffer, windows, recommendation, rule, items_penetration: penetrations};
}
