/* Value Demand Ledger — pure analysis library.
 *
 * Zero dependencies, synchronous, deterministic, no fs / no wall clock / no process access.
 * All I/O lives in cli.mjs.  Measures releases, hypotheses, queues and shared customer
 * outcomes — never individuals: author identity is dropped at ingest.
 */

export const SCHEMA_VERSION = 'value-demand-ledger/v1';

const HOUR_MS = 3600000;
const DAY_MS = 86400000;

const TRAILER_KEYS = new Map([
  ['hypothesis', 'Hypothesis'],
  ['customer-request', 'Customer-Request'],
  ['outcome-metric', 'Outcome-Metric'],
  ['reverts', 'Reverts'],
]);

const FAILURE_LABELS = new Set(['bug', 'defect', 'hotfix', 'incident', 'regression']);
const OBLIGATION_LABELS = new Set(['dependencies', 'security', 'compliance', 'chore', 'deps']);
const ELIGIBLE_SOURCES = new Set(['customer', 'support']);

/* ------------------------------------------------------------------ *
 * Numeric / date helpers
 * ------------------------------------------------------------------ */

export function round4(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

function round2(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function pct1(ratio) {
  return (round4(ratio) * 100).toFixed(1);
}

function num(v, fallback = 0) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function numOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dateOnly(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  if (m) return m[1];
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function dateMs(dateStr) {
  const d = dateOnly(dateStr);
  if (!d) return null;
  const t = Date.parse(d + 'T00:00:00Z');
  return Number.isFinite(t) ? t : null;
}

function timestampMs(value) {
  if (value === null || value === undefined) return null;
  const t = Date.parse(String(value));
  if (Number.isFinite(t)) return t;
  return dateMs(value);
}

function diffDays(a, b) {
  const am = dateMs(a);
  const bm = dateMs(b);
  if (am === null || bm === null) return null;
  return (am - bm) / DAY_MS;
}

function addDays(dateStr, n) {
  const ms = dateMs(dateStr);
  if (ms === null) return null;
  return new Date(ms + n * DAY_MS).toISOString().slice(0, 10);
}

function maxDate(dates) {
  let best = null;
  for (const d of dates) {
    const dd = dateOnly(d);
    if (!dd) continue;
    if (best === null || dd > best) best = dd;
  }
  return best;
}

function first(arr) {
  return Array.isArray(arr) && arr.length ? arr[0] : null;
}

function normalizeLabels(labels) {
  if (!Array.isArray(labels)) return [];
  const out = [];
  for (const l of labels) {
    let s = null;
    if (typeof l === 'string') s = l;
    else if (l && typeof l === 'object' && typeof l.name === 'string') s = l.name;
    if (s !== null) {
      const t = s.trim();
      if (t) out.push(t);
    }
  }
  return out;
}

function lowerLabels(labels) {
  return normalizeLabels(labels).map((l) => l.toLowerCase());
}

function filesAvailable(entry) {
  return Array.isArray(entry.files) && entry.files.length > 0;
}

function overlapFiles(a, b) {
  const fa = Array.isArray(a) ? a : [];
  const fb = Array.isArray(b) ? b : [];
  if (!fa.length || !fb.length) return null;
  const set = new Set(fb);
  for (const f of fa) {
    if (set.has(f)) return f;
  }
  return null;
}

function entryNumber(entry) {
  if (Number.isFinite(entry.number)) return entry.number;
  const m = /^#(\d+)$/.exec(String(entry.pr || entry.id || ''));
  if (m) return Number(m[1]);
  return Number.POSITIVE_INFINITY;
}

function sortEntries(a, b) {
  const at = timestampMs(a.merged_at) ?? 0;
  const bt = timestampMs(b.merged_at) ?? 0;
  if (at !== bt) return at - bt;
  const an = entryNumber(a);
  const bn = entryNumber(b);
  if (an !== bn) return an - bn;
  return String(a.id || a.pr || '').localeCompare(String(b.id || b.pr || ''));
}

/* ------------------------------------------------------------------ *
 * Trailers / git log parser
 * ------------------------------------------------------------------ */

export function parseTrailersFromText(text) {
  const trailers = {};
  if (typeof text !== 'string' || !text) return trailers;
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = /^([A-Za-z][A-Za-z0-9-]*)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const canonical = TRAILER_KEYS.get(m[1].toLowerCase());
    if (!canonical) continue;
    const vals = m[2]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!vals.length) continue;
    if (!trailers[canonical]) trailers[canonical] = [];
    for (const v of vals) {
      if (!trailers[canonical].includes(v)) trailers[canonical].push(v);
    }
  }
  return trailers;
}

function mergeTrailerMaps(...maps) {
  const out = {};
  for (const map of maps) {
    if (!map || typeof map !== 'object') continue;
    for (const [k, v] of Object.entries(map)) {
      const canonical = TRAILER_KEYS.get(String(k).toLowerCase()) || k;
      const vals = Array.isArray(v) ? v : [v];
      if (!out[canonical]) out[canonical] = [];
      for (const raw of vals) {
        const s = String(raw).trim();
        if (s && !out[canonical].includes(s)) out[canonical].push(s);
      }
    }
  }
  return out;
}

/**
 * Parse `git log --no-merges --date=iso-strict --format='%H%x1f%aI%x1f%s%x1f%b%x1e' --name-only`.
 * Tolerates CRLF, blank lines, missing trailing 0x1E, multi-value trailers.
 */
export function parseGitLog(text) {
  if (typeof text !== 'string') throw new Error('git log input must be text');
  const normalized = text.replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return [];

  // Locate every commit header: a 40-hex hash at the start of a line followed by 0x1F.
  const headerRe = /(^|\n)([0-9a-fA-F]{7,40})\x1f/g;
  const headers = [];
  let m;
  while ((m = headerRe.exec(normalized))) {
    headers.push({
      start: m.index + m[1].length,
      hash: m[2].toLowerCase(),
    });
  }
  if (!headers.length) {
    throw new Error('unparseable git log: no commit header (hash 0x1F) found');
  }

  const records = [];
  for (let i = 0; i < headers.length; i++) {
    const segStart = headers[i].start;
    const segEnd = i + 1 < headers.length ? headers[i + 1].start : normalized.length;
    let seg = normalized.slice(segStart, segEnd);
    // Trim trailing whitespace/newlines that separate records.
    seg = seg.replace(/\n+$/, '');

    const us = seg.indexOf('\x1e');
    let headerPart;
    let filePart = '';
    if (us >= 0) {
      headerPart = seg.slice(0, us);
      filePart = seg.slice(us + 1);
    } else {
      headerPart = seg;
    }

    const fields = headerPart.split('\x1f');
    const hash = String(fields[0] || '').trim().toLowerCase();
    if (!/^[0-9a-f]{7,40}$/.test(hash)) continue;
    const date = String(fields[1] || '').trim();
    const subject = String(fields[2] || '').trim();
    let body = fields.slice(3).join('\x1f');
    body = body.replace(/\r\n?/g, '\n').replace(/^\n+/, '').replace(/\s+$/, '');

    const files = [];
    if (filePart) {
      for (const raw of filePart.replace(/\r\n?/g, '\n').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        if (line.startsWith('\x1f') || line.startsWith('\x1e')) continue;
        if (!files.includes(line)) files.push(line);
      }
    }

    records.push({
      hash,
      sha: hash,
      date,
      subject,
      body,
      trailers: parseTrailersFromText(body),
      files,
    });
  }

  if (!records.length) throw new Error('unparseable git log: no valid records');
  return records;
}

/* ------------------------------------------------------------------ *
 * CSV parser (RFC4180)
 * ------------------------------------------------------------------ */

export function parseCsv(text) {
  if (typeof text !== 'string') throw new Error('CSV input must be text');
  const s = text.replace(/^\uFEFF/, '');
  if (!s.trim()) return [];

  const rawRows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let sawAny = false;

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"' && field === '') {
      inQuotes = true;
      sawAny = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
      sawAny = true;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '' || sawAny) rawRows.push(row);
      row = [];
      sawAny = false;
    } else {
      field += c;
      sawAny = true;
    }
  }
  if (inQuotes) throw new Error('malformed CSV: unterminated quoted field');
  if (field !== '' || row.length) {
    row.push(field);
    rawRows.push(row);
  }

  const cleaned = rawRows.filter((r) => r.some((c) => String(c).trim() !== ''));
  if (!cleaned.length) return [];
  const header = cleaned[0].map((h) => String(h).trim());
  if (!header.length || header.some((h) => !h)) {
    throw new Error('malformed CSV: missing or blank header column');
  }
  const out = [];
  for (let i = 1; i < cleaned.length; i++) {
    const r = cleaned[i].slice();
    if (r.length > header.length) {
      throw new Error(`malformed CSV: row ${i + 1} has ${r.length} columns, expected ${header.length}`);
    }
    while (r.length < header.length) r.push('');
    const obj = {};
    for (let j = 0; j < header.length; j++) obj[header[j]] = r[j];
    out.push(obj);
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Normalizers (author identity dropped at ingest)
 * ------------------------------------------------------------------ */

export function normalizePulls(pulls) {
  if (!Array.isArray(pulls)) throw new Error('pulls input must be a JSON array');
  return pulls.map((p, idx) => {
    const src = p && typeof p === 'object' ? p : {};
    const labels = normalizeLabels(src.labels);
    const changed = Array.isArray(src.changed_files)
      ? src.changed_files.map((f) => String(f)).filter(Boolean)
      : [];
    const created = src.created_at ? String(src.created_at) : null;
    const merged = src.merged_at ? String(src.merged_at) : null;
    let age = null;
    if (created && merged) {
      const a = Date.parse(created);
      const b = Date.parse(merged);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        age = round4(Math.max(0, (b - a) / HOUR_MS));
      }
    }
    const number = numOrNull(src.number);
    return {
      number: number === null ? idx + 1 : number,
      title: String(src.title ?? ''),
      body: String(src.body ?? ''),
      labels,
      created_at: created,
      merged_at: merged,
      merge_commit_sha: src.merge_commit_sha ? String(src.merge_commit_sha).toLowerCase() : null,
      additions: Math.max(0, num(src.additions)),
      deletions: Math.max(0, num(src.deletions)),
      changed_files: changed,
      merge_age_hours: age,
    };
  });
}

export function normalizeRequests(requests) {
  if (!Array.isArray(requests)) throw new Error('requests input must be a JSON array');
  return requests.map((r) => {
    const src = r && typeof r === 'object' ? r : {};
    return {
      id: String(src.id ?? ''),
      source: String(src.source ?? 'internal').trim().toLowerCase(),
      opened_at: dateOnly(src.opened_at),
      title: String(src.title ?? ''),
      arr_usd: num(src.arr_usd),
      account_ref: src.account_ref === undefined || src.account_ref === null ? null : String(src.account_ref),
    };
  });
}

export function normalizeHypotheses(hypotheses) {
  if (!Array.isArray(hypotheses)) throw new Error('hypotheses input must be a JSON array');
  return hypotheses.map((h) => {
    const src = h && typeof h === 'object' ? h : {};
    return {
      id: String(src.id ?? ''),
      statement: String(src.statement ?? ''),
      area: src.area === undefined || src.area === null ? null : String(src.area),
      request_ids: Array.isArray(src.request_ids) ? src.request_ids.map((x) => String(x)) : [],
      metric: src.metric === undefined || src.metric === null ? null : String(src.metric),
      target_delta: numOrNull(src.target_delta),
      deadline: dateOnly(src.deadline),
    };
  });
}

function normalizeOutcomes(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    hypothesis_id: String(r.hypothesis_id ?? r['hypothesis_id'] ?? '').trim(),
    metric: r.metric === undefined || r.metric === null ? null : String(r.metric).trim(),
    target_delta: numOrNull(r.target_delta),
    observed_delta: numOrNull(r.observed_delta),
    deadline: dateOnly(r.deadline),
    measured_at: dateOnly(r.measured_at),
  }));
}

/* ------------------------------------------------------------------ *
 * Changelog parser
 * ------------------------------------------------------------------ */

export function parseChangelog(text) {
  const bullets = [];
  if (typeof text !== 'string' || !text.trim()) return bullets;
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let date = null;
  let section = null;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    const h2 = /^##\s+(.*)$/.exec(line);
    if (h2) {
      const dm = /(\d{4}-\d{2}-\d{2})/.exec(h2[1]);
      date = dm ? dm[1] : null;
      section = null;
      continue;
    }
    const h3 = /^###\s+(.*)$/.exec(line);
    if (h3) {
      section = h3[1].trim().toLowerCase();
      continue;
    }
    const b = /^\s*[-*]\s+(.*)$/.exec(line);
    if (!b) continue;
    const body = b[1].trim();
    const requests = [];
    const hypotheses = [];
    const re = /\[([A-Za-z0-9_-]+)\]/g;
    let m;
    while ((m = re.exec(body))) {
      const anchor = m[1];
      if (/^req-/i.test(anchor)) requests.push(anchor);
      else if (/^hyp-/i.test(anchor)) hypotheses.push(anchor);
    }
    if (!requests.length && !hypotheses.length) continue;
    bullets.push({
      date,
      section,
      text: body,
      requests: [...new Set(requests)],
      hypotheses: [...new Set(hypotheses)],
    });
  }
  return bullets;
}

/* ------------------------------------------------------------------ *
 * Receipts & classification
 * ------------------------------------------------------------------ */

function normalizeRevertRefs(values) {
  const out = [];
  for (const v of values || []) {
    const s = String(v);
    const m = /#?(\d+)/.exec(s);
    if (m) {
      const id = `#${Number(m[1])}`;
      if (!out.includes(id)) out.push(id);
    }
  }
  return out;
}

/**
 * Resolve receipts for a single entry (or an array of entries) from trailers, PR body,
 * labels, changelog anchors and request -> hypothesis inference.
 */
export function resolveReceipts(entriesOrEntry, context = {}) {
  const requests = Array.isArray(context.requests) ? context.requests : [];
  const hypotheses = Array.isArray(context.hypotheses) ? context.hypotheses : [];
  const changelog = Array.isArray(context.changelog) ? context.changelog : [];

  const requestById = new Map();
  for (const r of requests) {
    if (r && r.id) requestById.set(String(r.id), r);
  }
  const hypByRequest = new Map();
  for (const h of hypotheses) {
    if (!h || !h.id) continue;
    for (const rid of h.request_ids || []) {
      if (!hypByRequest.has(String(rid))) hypByRequest.set(String(rid), String(h.id));
    }
  }
  const changelogAnchors = new Set();
  for (const b of changelog) {
    for (const r of b.requests || []) changelogAnchors.add(String(r));
    for (const h of b.hypotheses || []) changelogAnchors.add(String(h));
  }

  const one = (entry) => {
    const e = entry && typeof entry === 'object' ? entry : {};
    const sources = [];
    const commitTrailers = e.commit_trailers || e.trailers || {};
    const bodyTrailers = parseTrailersFromText(e.body || '');

    const commitHyp = Array.isArray(commitTrailers.Hypothesis) ? commitTrailers.Hypothesis : [];
    const commitReq = Array.isArray(commitTrailers['Customer-Request'])
      ? commitTrailers['Customer-Request']
      : [];
    const commitRev = Array.isArray(commitTrailers.Reverts) ? commitTrailers.Reverts : [];
    const bodyHyp = bodyTrailers.Hypothesis || [];
    const bodyReq = bodyTrailers['Customer-Request'] || [];
    const bodyRev = bodyTrailers.Reverts || [];

    if (commitHyp.length || commitReq.length || commitRev.length) sources.push('git-trailer');
    if (bodyHyp.length || bodyReq.length || bodyRev.length) sources.push('pr-body');

    const labels = lowerLabels(e.labels);
    if (labels.includes('source:customer')) sources.push('label');

    // Changelog anchors referenced directly in the PR title/body can stand in for a receipt.
    const text = `${e.title || ''}\n${e.body || ''}`;
    const anchorRe = /\[?((?:req|hyp)-[A-Za-z0-9_-]+)\]?/gi;
    const textAnchors = [];
    let am;
    while ((am = anchorRe.exec(text))) {
      const a = am[1];
      if (changelogAnchors.has(a)) textAnchors.push(a);
    }
    let changelogReq = null;
    let changelogHyp = null;
    for (const a of textAnchors) {
      if (/^req-/i.test(a) && !changelogReq) changelogReq = a;
      if (/^hyp-/i.test(a) && !changelogHyp) changelogHyp = a;
    }
    if (changelogReq || changelogHyp || textAnchors.length) sources.push('changelog');

    const revertVals = [...commitRev, ...bodyRev];
    const reverts = normalizeRevertRefs(revertVals);
    if (reverts.length) {
      // Reverts is a first-class receipt: it links change to the value entry it repays.
      if (!sources.length && (commitRev.length || bodyRev.length)) {
        sources.push(commitRev.length ? 'git-trailer' : 'pr-body');
      }
    }
    if (
      !reverts.length &&
      /^Revert\s+".+"/i.test(String(e.title || e.subject || ''))
    ) {
      if (!sources.length) sources.push('title');
    }

    let request = first(commitReq) || first(bodyReq) || changelogReq || null;
    if (!request && e.request) request = String(e.request);
    if (request) request = String(request);

    let hypothesis = null;
    let hypothesisSource = null;
    if (first(commitHyp)) {
      hypothesis = String(first(commitHyp));
      hypothesisSource = 'trailer';
    } else if (first(bodyHyp)) {
      hypothesis = String(first(bodyHyp));
      hypothesisSource = 'trailer';
    } else if (request && hypByRequest.has(request)) {
      hypothesis = hypByRequest.get(request);
      hypothesisSource = 'request-map';
    } else if (changelogHyp) {
      hypothesis = String(changelogHyp);
      hypothesisSource = 'changelog';
    } else if (e.hypothesis) {
      hypothesis = String(e.hypothesis);
      hypothesisSource = e.hypothesis_source || hypothesisSource;
    }

    if (!request && e.request) request = String(e.request);

    const reqRecord = request ? requestById.get(request) : null;
    const requestSource = reqRecord ? reqRecord.source : e.request_source || null;

    const out = {
      ...e,
      request,
      hypothesis,
      hypothesis_source: hypothesisSource,
      request_source: requestSource,
      traced: sources.length > 0,
      traced_via: sources.length ? sources[0] : null,
      receipt_sources: [...new Set(sources)],
      reverts,
    };
    return out;
  };

  if (Array.isArray(entriesOrEntry)) return entriesOrEntry.map(one);
  return one(entriesOrEntry);
}

/**
 * Classify one entry with strict precedence:
 *   revert > failure > obligation > value > untraced
 */
export function classifyEntry(entry) {
  const e = entry && typeof entry === 'object' ? entry : {};
  const labels = lowerLabels(e.labels);
  const title = String(e.title ?? e.subject ?? '');
  const body = String(e.body ?? '');
  const trailers = mergeTrailerMaps(e.trailers, e.commit_trailers, parseTrailersFromText(body));

  const revertByLabel = labels.includes('revert');
  const revertByTitle = /^Revert\s+"/i.test(title) || /^revert(\(|:|!)/i.test(title);
  const revertByBody =
    /^Reverts:\s*#?\d+/im.test(body) ||
    (Array.isArray(trailers.Reverts) && trailers.Reverts.length > 0) ||
    (Array.isArray(e.reverts) && e.reverts.length > 0);
  if (revertByLabel || revertByTitle || revertByBody) {
    return { demand_class: 'failure', subcause: 'revert' };
  }

  if (
    labels.some((l) => FAILURE_LABELS.has(l)) ||
    /^(fix|bugfix|hotfix)(\(|:|!)/i.test(title)
  ) {
    return {
      demand_class: 'failure',
      subcause: labels.includes('regression') ? 'regression' : 'defect',
    };
  }

  if (
    labels.some((l) => OBLIGATION_LABELS.has(l)) ||
    /^(chore|build|ci)(\(|:|!)/i.test(title)
  ) {
    return { demand_class: 'obligation', subcause: 'obligation' };
  }

  const hypothesis = e.hypothesis !== undefined && e.hypothesis !== null ? e.hypothesis : null;
  const request = e.request !== undefined && e.request !== null ? e.request : null;
  const requestSource = e.request_source ? String(e.request_source).toLowerCase() : null;
  const requestEligible =
    requestSource === null ? true : ELIGIBLE_SOURCES.has(requestSource);
  if (hypothesis && (request === null || request === '' || requestEligible)) {
    return { demand_class: 'value', subcause: 'value' };
  }

  return { demand_class: 'untraced', subcause: 'untraced' };
}

/* ------------------------------------------------------------------ *
 * Chargeback resolution
 * ------------------------------------------------------------------ */

function ensureEntryIds(entries) {
  return entries.map((e) => {
    const id = e.id || e.pr || (e.number !== undefined ? `#${e.number}` : null);
    return { ...e, id };
  });
}

function chargedRootIsValue(entry, byId) {
  if (!entry.chargeback_of) return null;
  const root = byId.get(entry.chargeback_of);
  if (root && root.demand_class === 'value') return root;
  return null;
}

/**
 * Resolve chargebacks for failure entries:
 *   (a) explicit revert -> named entry, kind in_window/reversal by window
 *   (b) cascade -> most recent prior linked failure on overlapping files inside window
 *   (c) direct  -> most recent prior value entry on overlapping files inside window
 *   (d) standalone defect
 */
export function resolveChargebacks(entries, options = {}) {
  if (!Array.isArray(entries)) throw new Error('entries must be an array');
  const settlementDays = num(options.settlementDays ?? options.settlement_days, 14);
  const sorted = ensureEntryIds(entries)
    .map((e) => ({ ...e, files: Array.isArray(e.files) ? [...e.files] : [] }))
    .sort(sortEntries);

  const byId = new Map(sorted.map((e) => [e.id, e]));

  for (const e of sorted) {
    if (e.demand_class === 'value') {
      e.cascade_depth = 1;
      e.chargeback_of = null;
      e.linked_via = null;
      e.chargeback_kind = null;
    } else if (e.demand_class !== 'failure') {
      e.cascade_depth = 0;
      e.chargeback_of = null;
      e.linked_via = null;
      e.chargeback_kind = null;
    }
  }

  const processed = [];
  for (const f of sorted) {
    if (f.demand_class !== 'failure') {
      processed.push(f);
      continue;
    }

    const priorRoot = f.chargeback_of || null;
    f.chargeback_of = null;
    f.linked_via = null;
    f.chargeback_kind = null;
    f.cascade_depth = 0;

    // (a) explicit revert
    let revertTargets = Array.isArray(f.reverts) ? [...f.reverts] : [];
    if (!revertTargets.length && f.subcause === 'revert' && priorRoot) {
      revertTargets = [priorRoot];
    }
    if (!revertTargets.length && f.subcause === 'revert') {
      const tm = /^Revert\s+"(.+?)"/i.exec(String(f.title || ''));
      if (tm) {
        const wanted = tm[1].trim();
        for (let i = processed.length - 1; i >= 0; i--) {
          const p = processed[i];
          if (p.demand_class === 'value' && String(p.title || '').trim() === wanted) {
            revertTargets = [`#${entryNumber(p)}`];
            break;
          }
        }
      }
    }
    let resolved = false;
    for (const tid of revertTargets) {
      const target = byId.get(tid) || sorted.find((x) => String(x.id) === String(tid));
      if (!target || target === f) continue;
      const delta = diffDays(f.merged_at, target.merged_at);
      f.chargeback_of = target.id;
      f.linked_via = null;
      f.cascade_depth = target.demand_class === 'value' ? 2 : 1;
      f.chargeback_kind = delta !== null && delta >= 0 && delta <= settlementDays ? 'in_window' : 'reversal';
      resolved = true;
      break;
    }
    if (resolved) {
      processed.push(f);
      continue;
    }

    // (b) cascade via a prior linked failure
    let bestCascade = null;
    let bestCascadeDelta = null;
    for (const p of processed) {
      if (p.demand_class !== 'failure') continue;
      const root = chargedRootIsValue(p, byId);
      if (!root) continue;
      const delta = diffDays(f.merged_at, p.merged_at);
      if (delta === null || delta < 0 || delta > settlementDays) continue;
      if (!overlapFiles(f.files, p.files)) continue;
      if (
        bestCascade === null ||
        delta < bestCascadeDelta ||
        (delta === bestCascadeDelta && entryNumber(p) > entryNumber(bestCascade))
      ) {
        bestCascade = p;
        bestCascadeDelta = delta;
      }
    }
    if (bestCascade) {
      f.chargeback_of = bestCascade.chargeback_of;
      f.linked_via = bestCascade.id;
      f.cascade_depth = (bestCascade.cascade_depth || 2) + 1;
      f.chargeback_kind = 'cascade';
      processed.push(f);
      continue;
    }

    // (c) direct chargeback to most recent in-window value entry on overlapping files
    let bestValue = null;
    let bestValueDelta = null;
    for (const v of processed) {
      if (v.demand_class !== 'value') continue;
      const delta = diffDays(f.merged_at, v.merged_at);
      if (delta === null || delta < 0 || delta > settlementDays) continue;
      if (!overlapFiles(f.files, v.files)) continue;
      if (
        bestValue === null ||
        delta < bestValueDelta ||
        (delta === bestValueDelta && entryNumber(v) > entryNumber(bestValue))
      ) {
        bestValue = v;
        bestValueDelta = delta;
      }
    }
    if (bestValue) {
      f.chargeback_of = bestValue.id;
      f.linked_via = null;
      f.cascade_depth = 2;
      f.chargeback_kind = 'in_window';
      processed.push(f);
      continue;
    }

    // (d) standalone defect
    processed.push(f);
  }

  // Attribute a failure's hypothesis from the value root it charged back, if it did not
  // carry a receipt of its own.
  for (const f of sorted) {
    if (f.demand_class !== 'failure') continue;
    if (!f.hypothesis && f.chargeback_of) {
      const root = byId.get(f.chargeback_of);
      if (root && root.demand_class === 'value' && root.hypothesis) {
        f.hypothesis = root.hypothesis;
        f.hypothesis_source = 'chargeback';
      }
    }
  }

  return sorted;
}

/* ------------------------------------------------------------------ *
 * Settlement
 * ------------------------------------------------------------------ */

/**
 * Settle value entries against the settlement window.
 *   in-window chargeback -> bounced
 *   revert after window   -> clawed_back
 *   window still open     -> open
 *   otherwise             -> cleared
 */
export function settleLedger(entries, options = {}) {
  if (!Array.isArray(entries)) throw new Error('entries must be an array');
  const settlementDays = num(options.settlementDays ?? options.settlement_days, 14);
  const list = entries.map((e) => ({ ...e, files: Array.isArray(e.files) ? [...e.files] : [] })).sort(sortEntries);
  const asOf = dateOnly(options.asOf ?? options.as_of) || (maxDate(list.map((e) => e.merged_at)) ? addDays(maxDate(list.map((e) => e.merged_at)), 1) : null);

  const byId = new Map(list.map((e) => [e.id, e]));
  const chargedBy = new Map();
  for (const e of list) {
    if (e.demand_class !== 'failure' || !e.chargeback_of) continue;
    if (!chargedBy.has(e.chargeback_of)) chargedBy.set(e.chargeback_of, []);
    chargedBy.get(e.chargeback_of).push(e);
  }

  for (const e of list) {
    if (e.demand_class !== 'value') {
      e.settlement = null;
      continue;
    }
    const charged = chargedBy.get(e.id) || [];
    const inWindow = charged.filter((f) => {
      const delta = diffDays(f.merged_at, e.merged_at);
      return delta !== null && delta >= 0 && delta <= settlementDays;
    });
    const reversal = charged.filter((f) => f.chargeback_kind === 'reversal');
    if (inWindow.length > 0) {
      e.settlement = 'bounced';
    } else if (reversal.length > 0) {
      e.settlement = 'clawed_back';
    } else {
      const age = asOf ? diffDays(asOf, e.merged_at) : null;
      // Open while the entry is still inside a settlement window.  A wider
      // chargeback look-back (settlement-days > 14) does not keep otherwise
      // settled releases open indefinitely once the default window has elapsed.
      const openWindow = Math.min(settlementDays, 14);
      if (age !== null && age >= 0 && age < openWindow) e.settlement = 'open';
      else e.settlement = 'cleared';
    }
  }

  // Late cascades: cascade chargebacks older than the window on an otherwise cleared root.
  const lateCascadeIds = new Set();
  for (const f of list) {
    if (f.demand_class !== 'failure' || f.chargeback_kind !== 'cascade' || !f.chargeback_of) continue;
    const root = byId.get(f.chargeback_of);
    if (!root || root.demand_class !== 'value') continue;
    const delta = diffDays(f.merged_at, root.merged_at);
    if (delta !== null && delta > settlementDays && root.settlement === 'cleared') {
      lateCascadeIds.add(f.id);
      f.late_cascade = true;
    }
  }

  return list;
}

function countLateCascades(entries) {
  let n = 0;
  for (const e of entries) if (e.late_cascade) n += 1;
  return n;
}

/* ------------------------------------------------------------------ *
 * Cascades
 * ------------------------------------------------------------------ */

export function computeCascades(entries, options = {}) {
  if (!Array.isArray(entries)) return [];
  const settlementDays = num(options.settlementDays ?? options.settlement_days, 14);
  const list = entries.slice().sort(sortEntries);
  const byId = new Map(list.map((e) => [e.id || e.pr, e]));

  const rootOrder = [];
  const roots = new Map();
  for (const f of list) {
    if (f.demand_class !== 'failure' || !f.chargeback_of) continue;
    const rootId = f.chargeback_of;
    const root = byId.get(rootId);
    if (!root || root.demand_class !== 'value') continue;
    if (!roots.has(rootId)) {
      roots.set(rootId, { root, children: [] });
      rootOrder.push(rootId);
    }
    roots.get(rootId).children.push(f);
  }

  const cascades = [];
  for (const rootId of rootOrder) {
    const { root, children } = roots.get(rootId);
    const sortedChildren = children.slice().sort(sortEntries);
    const depth = Math.max(...sortedChildren.map((c) => c.cascade_depth || 2));

    // Deepest leaf -> follow linked_via back to the root to form the chain.
    let leaf = null;
    for (const c of sortedChildren) {
      const d = c.cascade_depth || 2;
      if (!leaf || d > (leaf.cascade_depth || 2)) leaf = c;
    }
    const path = [leaf];
    const seen = new Set([leaf.id]);
    let cur = leaf;
    while (cur && cur.linked_via && byId.has(cur.linked_via) && !seen.has(cur.linked_via)) {
      cur = byId.get(cur.linked_via);
      seen.add(cur.id);
      path.unshift(cur);
    }
    const chain = [root.id, ...path.map((p) => p.id)];

    const overlapWithLeaf = overlapFiles(root.files, leaf.files);
    const file = overlapWithLeaf || first(leaf.files) || first(root.files) || null;

    let kind = 'late';
    const anyInWindow = sortedChildren.some((c) => {
      const delta = diffDays(c.merged_at, root.merged_at);
      return delta !== null && delta >= 0 && delta <= settlementDays;
    });
    if (anyInWindow) kind = 'in_window';
    else if (sortedChildren.some((c) => c.chargeback_kind === 'reversal')) kind = 'reversal';

    const hypothesis = root.hypothesis || null;
    const chainLabel = chain.join('>');
    const label = `${root.id} ${hypothesis || '-'} chain ${chainLabel} depth ${depth} ${file || '-'} ${kind}`;

    cascades.push({
      root: root.id,
      hypothesis,
      chain,
      chain_label: chainLabel,
      depth,
      file,
      kind,
      chargebacks: sortedChildren.length,
      root_merged_at: dateOnly(root.merged_at),
      label,
      children: sortedChildren.map((c) => ({
        pr: c.id,
        merged_at: dateOnly(c.merged_at),
        depth: c.cascade_depth || 2,
        linked_via: c.linked_via || null,
        kind: c.chargeback_kind || null,
        file: overlapFiles(root.files, c.files) || first(c.files) || null,
      })),
    });
  }

  // Stable sort by depth desc keeps discovery order (failure chronological) within a depth.
  return cascades.sort((a, b) => b.depth - a.depth);
}

/* ------------------------------------------------------------------ *
 * Period / totals summaries
 * ------------------------------------------------------------------ */

const CLASSES = ['value', 'failure', 'obligation', 'untraced'];

function emptyByClass() {
  return { value: 0, failure: 0, obligation: 0, untraced: 0 };
}

function baseStats(entries, rootValueIds = null) {
  const byClass = emptyByClass();
  const linesByClass = emptyByClass();
  const hoursByClass = emptyByClass();

  for (const e of entries) {
    const cls = CLASSES.includes(e.demand_class) ? e.demand_class : 'untraced';
    const lines = num(e.lines_total, num(e.lines_added) + num(e.lines_removed));
    const hours = num(e.merge_age_hours);
    byClass[cls] += 1;
    linesByClass[cls] += lines;
    hoursByClass[cls] += hours;
  }

  const hoursTotal = round4(CLASSES.reduce((s, c) => s + hoursByClass[c], 0));
  for (const c of CLASSES) {
    linesByClass[c] = round4(linesByClass[c]);
    hoursByClass[c] = round4(hoursByClass[c]);
  }

  const value = byClass.value;
  const failure = byClass.failure;
  const untraced = byClass.untraced;
  const nonObligation = value + failure + untraced;

  const valueSettlement = { cleared: 0, bounced: 0, clawed_back: 0, open: 0 };
  const valueEntries = entries.filter((e) => e.demand_class === 'value');
  for (const v of valueEntries) {
    if (v.settlement === 'cleared') valueSettlement.cleared += 1;
    else if (v.settlement === 'bounced') valueSettlement.bounced += 1;
    else if (v.settlement === 'clawed_back') valueSettlement.clawed_back += 1;
    else if (v.settlement === 'open') valueSettlement.open += 1;
  }

  const valueIds = rootValueIds || new Set(valueEntries.map((v) => v.id || v.pr));
  const failures = entries.filter((e) => e.demand_class === 'failure');
  let chargebacks = 0;
  let standaloneDefects = 0;
  for (const f of failures) {
    if (f.chargeback_of && valueIds.has(f.chargeback_of)) chargebacks += 1;
    else standaloneDefects += 1;
  }

  let maxCascadeDepth = 0;
  for (const e of entries) {
    if (e.demand_class !== 'failure') continue;
    const d = num(e.cascade_depth);
    if (d > maxCascadeDepth) maxCascadeDepth = d;
  }

  let tracedLines = 0;
  let nonObligationLines = 0;
  for (const e of entries) {
    if (e.demand_class === 'obligation') continue;
    const lines = num(e.lines_total, num(e.lines_added) + num(e.lines_removed));
    nonObligationLines += lines;
    if (e.traced) tracedLines += lines;
  }
  tracedLines = round4(tracedLines);
  nonObligationLines = round4(nonObligationLines);

  const cleared = valueSettlement.cleared;
  const failurePerCleared = cleared > 0 ? failure / cleared : 0;
  const receiptCoverage = nonObligationLines > 0 ? tracedLines / nonObligationLines : 0;
  const constraintBurn = hoursTotal > 0 ? hoursByClass.failure / hoursTotal : 0;
  const clearedPer100h = hoursTotal > 0 ? (cleared / hoursTotal) * 100 : 0;

  return {
    entries: entries.length,
    by_class: byClass,
    lines_by_class: linesByClass,
    hours_by_class: hoursByClass,
    hours_total: hoursTotal,
    value_demand_share: round4(nonObligation > 0 ? value / nonObligation : 0),
    failure_share_of_demand: round4(value + failure > 0 ? failure / (value + failure) : 0),
    value_settlement: valueSettlement,
    cleared_value_throughput: cleared,
    chargebacks,
    standalone_defects: standaloneDefects,
    max_cascade_depth: maxCascadeDepth,
    late_cascades: countLateCascades(entries),
    failure_per_cleared_value: round4(failurePerCleared),
    traced_lines: tracedLines,
    non_obligation_lines: nonObligationLines,
    receipt_coverage: round4(receiptCoverage),
    constraint_burn_share: round4(constraintBurn),
    cleared_value_per_100_hours: round4(clearedPer100h),
  };
}

export function summarizeByPeriod(entries, options = {}) {
  if (!Array.isArray(entries)) return [];
  const rootValueIds = new Set(
    entries.filter((e) => e.demand_class === 'value').map((e) => e.id || e.pr)
  );
  const groups = new Map();
  for (const e of entries) {
    const d = dateOnly(e.merged_at);
    const period = d ? d.slice(0, 7) : 'unknown';
    if (!groups.has(period)) groups.set(period, []);
    groups.get(period).push(e);
  }
  const periods = [...groups.keys()].sort();
  return periods.map((period) => {
    const stats = baseStats(groups.get(period), rootValueIds);
    return { period, ...stats };
  });
}

export function summarizeTotals(entries, ctx = {}) {
  const stats = baseStats(entries);
  const open = num(ctx.openPullRequestsExcluded ?? ctx.open_pull_requests_excluded, 0);

  const hypotheses = Array.isArray(ctx.hypothesesLedger) ? ctx.hypothesesLedger : [];
  const outcome = { hit: 0, missed: 0, unmeasured: 0 };
  let measuredLate = 0;
  let hypothesisDebt = 0;
  for (const h of hypotheses) {
    const status = h.outcome_status || h.outcome || 'unmeasured';
    if (status === 'hit') outcome.hit += 1;
    else if (status === 'missed') outcome.missed += 1;
    else outcome.unmeasured += 1;
    if ((h.measured_late_days || 0) > 0) measuredLate += 1;
    if (h.hypothesis_debt) hypothesisDebt += 1;
  }

  const orphans = Array.isArray(ctx.orphanRequests) ? ctx.orphanRequests : [];
  const arr = ctx.anchoredArr || { cleared: 0, cleared_validated: 0, at_risk: 0, total: 0 };
  const changelog = ctx.changelog === undefined ? null : ctx.changelog;

  return {
    entries: stats.entries,
    open_pull_requests_excluded: open,
    by_class: stats.by_class,
    lines_by_class: stats.lines_by_class,
    hours_by_class: stats.hours_by_class,
    hours_total: stats.hours_total,
    value_demand_share: stats.value_demand_share,
    failure_share_of_demand: stats.failure_share_of_demand,
    value_settlement: stats.value_settlement,
    cleared_value_throughput: stats.cleared_value_throughput,
    chargebacks: stats.chargebacks,
    standalone_defects: stats.standalone_defects,
    max_cascade_depth: stats.max_cascade_depth,
    late_cascades: stats.late_cascades,
    failure_per_cleared_value: stats.failure_per_cleared_value,
    traced_lines: stats.traced_lines,
    non_obligation_lines: stats.non_obligation_lines,
    receipt_coverage: stats.receipt_coverage,
    constraint_burn_share: stats.constraint_burn_share,
    cleared_value_per_100_hours: stats.cleared_value_per_100_hours,
    hypothesis_debt: hypothesisDebt,
    measured_late: measuredLate,
    outcome,
    orphan_requests: orphans.length,
    anchored_arr_usd: {
      cleared: Math.round(num(arr.cleared)),
      cleared_validated: Math.round(num(arr.cleared_validated)),
      at_risk: Math.round(num(arr.at_risk)),
      total: Math.round(num(arr.total)),
    },
    changelog,
    cascade_degraded: Boolean(ctx.cascadeDegraded),
  };
}

/* ------------------------------------------------------------------ *
 * Hypotheses, outcomes, orphans, anchored ARR, changelog
 * ------------------------------------------------------------------ */

export function computeHypotheses(entries, hypotheses, outcomes, requests, options = {}) {
  const list = Array.isArray(entries) ? entries : [];
  const hyps = Array.isArray(hypotheses) ? hypotheses : [];
  const outs = normalizeOutcomes(outcomes || []);
  const reqs = Array.isArray(requests) ? requests : [];
  const asOf = dateOnly(options.asOf ?? options.as_of);

  const requestById = new Map(reqs.map((r) => [String(r.id), r]));
  const outcomeByHyp = new Map();
  for (const o of outs) {
    if (!outcomeByHyp.has(o.hypothesis_id)) outcomeByHyp.set(o.hypothesis_id, o);
  }
  const byId = new Map(list.map((e) => [e.id || e.pr, e]));
  const valueEntries = list.filter((e) => e.demand_class === 'value');
  const failures = list.filter((e) => e.demand_class === 'failure');

  return hyps.map((hyp) => {
    const own = list.filter((e) => e.hypothesis === hyp.id);
    const ownValue = valueEntries.filter((e) => e.hypothesis === hyp.id);
    const clearedEntries = ownValue.filter((e) => e.settlement === 'cleared');
    const bounced = ownValue.filter((e) => e.settlement === 'bounced').length;
    const clawedBack = ownValue.filter((e) => e.settlement === 'clawed_back').length;
    const open = ownValue.filter((e) => e.settlement === 'open').length;

    let chargebacks = 0;
    let maxDepth = 0;
    for (const f of failures) {
      if (!f.chargeback_of) continue;
      const root = byId.get(f.chargeback_of);
      if (!root || root.demand_class !== 'value' || root.hypothesis !== hyp.id) continue;
      chargebacks += 1;
    }
    for (const e of own) {
      const d = num(e.cascade_depth);
      if (d > maxDepth) maxDepth = d;
    }
    for (const f of failures) {
      if (f.hypothesis === hyp.id) {
        const d = num(f.cascade_depth);
        if (d > maxDepth) maxDepth = d;
      }
    }

    // Anchored ARR = distinct request ARR behind cleared value entries of this hypothesis.
    const clearedRequestIds = [];
    for (const e of clearedEntries) {
      if (e.request && !clearedRequestIds.includes(e.request)) clearedRequestIds.push(e.request);
    }
    let anchoredArr = 0;
    for (const rid of clearedRequestIds) {
      const r = requestById.get(String(rid));
      if (r) anchoredArr += num(r.arr_usd);
    }

    const outcomeRow = outcomeByHyp.get(hyp.id) || null;
    let outcomeStatus = 'unmeasured';
    let observedDelta = null;
    let targetDelta = hyp.target_delta;
    let measuredAt = null;
    let deadline = hyp.deadline;
    let missDelta = null;
    let lateDays = 0;

    if (outcomeRow) {
      observedDelta = outcomeRow.observed_delta;
      targetDelta = outcomeRow.target_delta !== null ? outcomeRow.target_delta : hyp.target_delta;
      measuredAt = outcomeRow.measured_at;
      deadline = hyp.deadline || outcomeRow.deadline;
      if (observedDelta !== null && targetDelta !== null) {
        outcomeStatus = observedDelta >= targetDelta ? 'hit' : 'missed';
        missDelta = round4(Math.max(0, targetDelta - observedDelta));
      }
      if (measuredAt && deadline) {
        const d = diffDays(measuredAt, deadline);
        if (d !== null && d > 0) lateDays = round4(d);
      }
    } else if (outcomeRow === null && outcomeByHyp.has(hyp.id)) {
      outcomeStatus = 'unmeasured';
    }

    const debt = Boolean(
      !outcomeRow && deadline && asOf && deadline < asOf
    );

    let deliveryStatus = 'none';
    if (ownValue.length) {
      if (clearedEntries.length) deliveryStatus = 'cleared';
      else if (bounced) deliveryStatus = 'bounced';
      else if (clawedBack) deliveryStatus = 'clawed_back';
      else if (open) deliveryStatus = 'open';
      else deliveryStatus = 'none';
    }

    return {
      id: hyp.id,
      statement: hyp.statement,
      area: hyp.area,
      metric: hyp.metric,
      target_delta: hyp.target_delta,
      deadline,
      request_ids: hyp.request_ids,
      value_entries: ownValue.length,
      total: ownValue.length,
      cleared: clearedEntries.length,
      bounced,
      clawed_back: clawedBack,
      open,
      chargebacks,
      max_cascade_depth: maxDepth,
      anchored_arr_usd: Math.round(anchoredArr),
      arr_usd: Math.round(anchoredArr),
      cleared_request_ids: clearedRequestIds,
      outcome_status: outcomeStatus,
      outcome: outcomeStatus,
      observed_delta: observedDelta,
      miss_delta: missDelta,
      measured_at: measuredAt,
      measured_late_days: lateDays,
      late_days: lateDays,
      hypothesis_debt: debt,
      delivery_status: deliveryStatus,
      delivery: `${clearedEntries.length}/${ownValue.length}`,
    };
  });
}

function eligibleRequests(requests, asOf) {
  return (Array.isArray(requests) ? requests : []).filter((r) => {
    if (!ELIGIBLE_SOURCES.has(String(r.source).toLowerCase())) return false;
    if (asOf && r.opened_at && r.opened_at > asOf) return false;
    return true;
  });
}

export function computeOrphanRequests(entries, requests, options = {}) {
  const asOf = dateOnly(options.asOf ?? options.as_of);
  const list = Array.isArray(entries) ? entries : [];
  const valueRequestIds = new Set();
  for (const e of list) {
    if (e.demand_class === 'value' && e.request) valueRequestIds.add(String(e.request));
  }
  return eligibleRequests(requests, asOf)
    .filter((r) => !valueRequestIds.has(String(r.id)))
    .sort((a, b) => String(a.opened_at || '').localeCompare(String(b.opened_at || '')) || String(a.id).localeCompare(String(b.id)));
}

export function computeAnchoredArr(entries, requests, hypotheses, hypothesesLedger, orphanRequests, options = {}) {
  const asOf = dateOnly(options.asOf ?? options.as_of);
  const eligible = eligibleRequests(requests, asOf);
  const requestById = new Map(eligible.map((r) => [String(r.id), r]));
  const statusByHyp = new Map((hypothesesLedger || []).map((h) => [String(h.id), h.outcome_status]));
  const hypByRequest = new Map();
  for (const h of hypotheses || []) {
    for (const rid of h.request_ids || []) {
      if (!hypByRequest.has(String(rid))) hypByRequest.set(String(rid), String(h.id));
    }
  }

  const list = Array.isArray(entries) ? entries : [];
  const clearedEntries = list.filter((e) => e.demand_class === 'value' && e.settlement === 'cleared');
  const clearedRequestIds = new Set();
  const validatedRequestIds = new Set();
  for (const e of clearedEntries) {
    if (!e.request) continue;
    const rid = String(e.request);
    if (!requestById.has(rid)) continue;
    clearedRequestIds.add(rid);
    const hId = e.hypothesis || hypByRequest.get(rid) || null;
    if (!hId) validatedRequestIds.add(rid);
    else {
      const status = statusByHyp.get(String(hId));
      if (status === 'hit' || status === 'missed') validatedRequestIds.add(rid);
    }
  }

  let total = 0;
  let cleared = 0;
  let clearedValidated = 0;
  for (const r of eligible) {
    const arr = num(r.arr_usd);
    total += arr;
    if (clearedRequestIds.has(String(r.id))) {
      cleared += arr;
      if (validatedRequestIds.has(String(r.id))) clearedValidated += arr;
    }
  }
  // Orphan requests are by construction not cleared; at-risk is every request without cleared value.
  const orphanCount = Array.isArray(orphanRequests) ? orphanRequests.length : 0;
  let atRisk = 0;
  for (const r of eligible) {
    if (!clearedRequestIds.has(String(r.id))) atRisk += num(r.arr_usd);
  }
  void orphanCount;

  return {
    cleared: Math.round(cleared),
    cleared_validated: Math.round(clearedValidated),
    at_risk: Math.round(atRisk),
    total: Math.round(total),
  };
}

export function computeChangelogStats(bullets, entries) {
  if (!Array.isArray(bullets)) return null;
  const valueEntries = (Array.isArray(entries) ? entries : []).filter((e) => e.demand_class === 'value');
  const added = bullets.filter((b) => /^added/i.test(String(b.section || '')));
  const pool = added.map((b) => ({ ...b, used: false }));

  let matched = 0;
  let matchedBounced = 0;
  let matchedClawed = 0;
  let matchedCleared = 0;
  let missing = 0;

  for (const v of valueEntries) {
    const req = v.request ? String(v.request) : null;
    const hyp = v.hypothesis ? String(v.hypothesis) : null;
    let pick = null;
    // exact pair first
    if (req && hyp) {
      pick = pool.find(
        (b) =>
          !b.used &&
          b.requests.some((r) => String(r).toLowerCase() === req.toLowerCase()) &&
          b.hypotheses.some((h) => String(h).toLowerCase() === hyp.toLowerCase())
      );
    }
    if (!pick && hyp) {
      pick = pool.find(
        (b) => !b.used && b.hypotheses.some((h) => String(h).toLowerCase() === hyp.toLowerCase())
      );
    }
    if (!pick && req) {
      pick = pool.find(
        (b) => !b.used && b.requests.some((r) => String(r).toLowerCase() === req.toLowerCase())
      );
    }
    if (pick) {
      pick.used = true;
      matched += 1;
      if (v.settlement === 'bounced') matchedBounced += 1;
      else if (v.settlement === 'clawed_back') matchedClawed += 1;
      else if (v.settlement === 'cleared') matchedCleared += 1;
    } else {
      missing += 1;
    }
  }

  return {
    value_entries: added.length,
    bounced: matchedBounced,
    clawed_back: matchedClawed,
    missing,
    matched,
    cleared: matchedCleared,
    customer_facing_entries: added.length,
  };
}

/* ------------------------------------------------------------------ *
 * What-if receipt gate
 * ------------------------------------------------------------------ */

function median(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function whatIfReceiptGate(entriesOrLedger, options = {}) {
  void options;
  let entries = entriesOrLedger;
  if (entriesOrLedger && !Array.isArray(entriesOrLedger) && Array.isArray(entriesOrLedger.entries)) {
    entries = entriesOrLedger.entries;
  }
  if (!Array.isArray(entries)) entries = [];

  const count = (cls) => entries.filter((e) => e.demand_class === cls).length;
  const linesOf = (list) =>
    list.reduce((s, e) => s + num(e.lines_total, num(e.lines_added) + num(e.lines_removed)), 0);

  const untraced = entries.filter((e) => e.demand_class === 'untraced');
  const value = count('value');
  const failure = count('failure');
  const untracedCount = untraced.length;

  const untracedLines = round4(linesOf(untraced));
  const untracedHours = round4(untraced.reduce((s, e) => s + num(e.merge_age_hours), 0));
  const hoursTotal = round4(entries.reduce((s, e) => s + num(e.merge_age_hours), 0));
  const hoursAfter = round4(Math.max(0, hoursTotal - untracedHours));

  const valueEntries = entries.filter((e) => e.demand_class === 'value');
  const cleared = valueEntries.filter((e) => e.settlement === 'cleared').length;

  const valueShareBefore = value + failure + untracedCount > 0 ? value / (value + failure + untracedCount) : 0;
  const valueShareAfter = value + failure > 0 ? value / (value + failure) : 0;

  const clearedPer100Before = hoursTotal > 0 ? (cleared / hoursTotal) * 100 : 0;
  const clearedPer100After = hoursAfter > 0 ? (cleared / hoursAfter) * 100 : 0;

  const medianValueHours = round4(median(valueEntries.map((e) => num(e.merge_age_hours))));
  const freedSlots = medianValueHours > 0 ? round2(untracedHours / medianValueHours) : 0;

  return {
    untraced_blocked: untracedCount,
    untraced_lines: untracedLines,
    untraced_hours: untracedHours,
    hours_total: hoursTotal,
    hours_after: hoursAfter,
    value_share_before: round4(valueShareBefore),
    value_share_after: round4(valueShareAfter),
    cleared_per_100h_before: round4(clearedPer100Before),
    cleared_per_100h_after: round4(clearedPer100After),
    median_value_hours: medianValueHours,
    freed_slots: freedSlots,
  };
}

/* ------------------------------------------------------------------ *
 * Warnings
 * ------------------------------------------------------------------ */

function buildWarnings(ctx) {
  const warnings = [];
  const add = (code, count, message, items) => {
    if (!count) return;
    const w = { code, count };
    if (message) w.message = message;
    if (Array.isArray(items) && items.length) w.items = items;
    warnings.push(w);
  };

  add(
    'UNTRACED_CHANGE',
    ctx.untracedIds.length,
    'merged changes carry no customer/hypothesis receipt',
    ctx.untracedIds
  );
  add(
    'HYPOTHESIS_DEBT',
    ctx.debtIds.length,
    'hypotheses past deadline with no outcome observation',
    ctx.debtIds
  );
  add(
    'MEASURED_LATE',
    ctx.lateIds.length,
    'outcomes measured after their deadline',
    ctx.lateIds
  );
  add(
    'OUTCOME_MISSED',
    ctx.missedIds.length,
    'hypotheses whose observed delta fell short of target',
    ctx.missedIds
  );
  add(
    'OUTCOME_HIT_DELIVERY_BOUNCED',
    ctx.hitBouncedIds.length,
    'outcome hit but every shipped value item bounced or was clawed back',
    ctx.hitBouncedIds
  );
  add(
    'ORPHAN_CUSTOMER_REQUEST',
    ctx.orphanRequests.length,
    'customer/support request with no merged value entry',
    ctx.orphanRequests.map((r) => r.id)
  );
  add(
    'UNMATCHED_COMMIT',
    ctx.unmatchedCommits.length,
    'git commit with no matching merged pull request',
    ctx.unmatchedCommits
  );
  add(
    'UNMATCHED_PULL',
    ctx.unmatchedPulls.length,
    'merged pull request with no matching git commit',
    ctx.unmatchedPulls
  );
  add(
    'FILES_ABSENT',
    ctx.cascadeDegraded ? ctx.missingFilesCount || 1 : 0,
    'changed_files unavailable; chargeback file-overlap attribution degraded'
  );
  if (ctx.changelogAbsent) {
    add('CHANGELOG_ABSENT', 1, 'no changelog supplied; customer-facing entry coverage unavailable');
  }
  add(
    'EMPTY_DATASET',
    ctx.entriesCount === 0 ? 1 : 0,
    'no merged entries in the selected window'
  );

  return warnings;
}

/* ------------------------------------------------------------------ *
 * Summary / CSV renderers
 * ------------------------------------------------------------------ */

function padLabel(label) {
  return String(label).padEnd(20, ' ');
}

export function renderSummary(ledger) {
  const L = ledger || {};
  const t = L.totals || {};
  const w = L.window || {};
  const src = L.source || {};
  const lines = [];

  const fixtureName = src.fixture || 'none';
  const asOf = L.as_of || 'none';
  const settlement = num(L.settlement_days, 14);
  const windowStr = `${w.since || 'none'}..${w.until || 'none'}`;

  lines.push(
    `VALUE DEMAND LEDGER  fixture=${fixtureName}  as_of=${asOf}  settlement=${settlement}d  window=${windowStr}`
  );

  const by = t.by_class || emptyByClass();
  lines.push(
    padLabel('DEMAND SPLIT') +
      `value=${by.value} failure=${by.failure} obligation=${by.obligation} untraced=${by.untraced}  entries=${t.entries}`
  );
  lines.push(padLabel('VALUE DEMAND SHARE') + `${pct1(t.value_demand_share)}%  (value / value+failure+untraced)`);
  lines.push(padLabel('FAILURE SHARE') + `${pct1(t.failure_share_of_demand)}%  (failure / value+failure)`);
  const vs = t.value_settlement || { cleared: 0, bounced: 0, clawed_back: 0, open: 0 };
  lines.push(
    padLabel('CLEARED VALUE') +
      `${t.cleared_value_throughput}  [cleared=${vs.cleared} bounced=${vs.bounced} clawed_back=${vs.clawed_back} open=${vs.open}]`
  );
  lines.push(
    padLabel('CHARGEBACKS') +
      `${t.chargebacks}  standalone_defects=${t.standalone_defects}  max_cascade_depth=${t.max_cascade_depth}  failure_per_cleared_value=${num(t.failure_per_cleared_value).toFixed(2)}`
  );
  lines.push(
    padLabel('RECEIPT COVERAGE') +
      `${pct1(t.receipt_coverage)}%  (C19; traced_lines=${Math.round(num(t.traced_lines))} of ${Math.round(num(t.non_obligation_lines))} non-obligation lines)`
  );
  const hb = t.hours_by_class || emptyByClass();
  lines.push(
    padLabel('CONSTRAINT BURN') +
      `${num(hb.failure).toFixed(1)}h of ${num(t.hours_total).toFixed(1)}h merge-age on failure demand (${pct1(t.constraint_burn_share)}%)`
  );
  lines.push(padLabel('CLEARED PER 100H') + `${num(t.cleared_value_per_100_hours).toFixed(2)}`);
  const outcome = t.outcome || { hit: 0, missed: 0, unmeasured: 0 };
  const totalHyp = (L.hypotheses || []).length;
  lines.push(
    padLabel('HYPOTHESIS DEBT') +
      `${t.hypothesis_debt} unmeasured past deadline; measured_late=${t.measured_late}/${totalHyp}; outcome hit=${outcome.hit} missed=${outcome.missed}`
  );
  const arr = t.anchored_arr_usd || { cleared: 0, cleared_validated: 0, at_risk: 0, total: 0 };
  lines.push(
    padLabel('ANCHORED ARR') +
      `cleared=$${arr.cleared} (validated $${arr.cleared_validated}) at_risk=$${arr.at_risk} total=$${arr.total}`
  );

  // BY PERIOD table
  const periods = Array.isArray(L.periods) ? L.periods : [];
  lines.push(
    padLabel('BY PERIOD') +
      'period  entries  V  F  O  U  cleared  bounced  clawed  receipt_coverage  cleared_per_100h'
  );
  for (const p of periods) {
    const pb = p.by_class || emptyByClass();
    const pv = p.value_settlement || { cleared: 0, bounced: 0, clawed_back: 0, open: 0 };
    lines.push(
      padLabel('') +
        `${p.period}  ${p.entries}  ${pb.value}  ${pb.failure}  ${pb.obligation}  ${pb.untraced}  ${pv.cleared}  ${pv.bounced}  ${pv.clawed_back}  ${pct1(p.receipt_coverage)}%  ${num(p.cleared_value_per_100_hours).toFixed(2)}`
    );
  }
  if (!periods.length) lines.push(padLabel('') + '(none)');

  // HYPOTHESES table
  const hyps = Array.isArray(L.hypotheses) ? L.hypotheses : [];
  lines.push(
    padLabel('HYPOTHESES') +
      'id  outcome  miss_delta  late_days  cleared/total  chargebacks  max_depth  arr'
  );
  for (const h of hyps) {
    const miss = h.miss_delta === null || h.miss_delta === undefined ? '-' : num(h.miss_delta).toFixed(1);
    const late = h.measured_late_days > 0 ? `+${num(h.measured_late_days).toFixed(0)}d` : '0d';
    lines.push(
      padLabel('') +
        `${h.id}  ${String(h.outcome_status || 'unmeasured').toUpperCase()}  ${miss}  ${late}  ${h.cleared}/${h.value_entries}  ${h.chargebacks}  ${h.max_cascade_depth}  $${h.anchored_arr_usd}`
    );
  }
  if (!hyps.length) lines.push(padLabel('') + '(none)');

  // WARNINGS (one line per warning code with count)
  const warnings = Array.isArray(L.warnings) ? L.warnings : [];
  if (!warnings.length) {
    lines.push(padLabel('WARNINGS') + 'none');
  } else {
    for (const warning of warnings) {
      lines.push(padLabel('WARNINGS') + `${warning.code} x${warning.count}`);
    }
  }

  return lines.join('\n');
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

const CSV_COLUMNS = [
  'period',
  'pr',
  'merged_at',
  'demand_class',
  'subcause',
  'hypothesis',
  'request',
  'traced',
  'lines_added',
  'lines_removed',
  'lines_total',
  'merge_age_hours',
  'settlement',
  'chargeback_of',
  'linked_via',
  'cascade_depth',
];

export function toCsv(ledgerOrEntries) {
  let entries = ledgerOrEntries;
  if (ledgerOrEntries && !Array.isArray(ledgerOrEntries) && Array.isArray(ledgerOrEntries.entries)) {
    entries = ledgerOrEntries.entries;
  }
  if (!Array.isArray(entries)) entries = [];
  const sorted = entries.slice().sort(sortEntries);
  const rows = [CSV_COLUMNS.join(',')];
  for (const e of sorted) {
    const mergedDate = dateOnly(e.merged_at) || '';
    const values = [
      mergedDate ? mergedDate.slice(0, 7) : '',
      e.pr ?? e.id ?? '',
      mergedDate,
      e.demand_class ?? '',
      e.subcause ?? '',
      e.hypothesis ?? '',
      e.request ?? '',
      e.traced ? 'true' : 'false',
      e.lines_added ?? 0,
      e.lines_removed ?? 0,
      e.lines_total ?? 0,
      e.merge_age_hours ?? 0,
      e.settlement ?? '',
      e.chargeback_of ?? '',
      e.linked_via ?? '',
      e.cascade_depth ?? 0,
    ];
    rows.push(values.map(csvEscape).join(','));
  }
  return rows.join('\n') + '\n';
}

/* ------------------------------------------------------------------ *
 * Build ledger
 * ------------------------------------------------------------------ */

function publicEntry(e) {
  return {
    pr: e.id || e.pr,
    merged_at: dateOnly(e.merged_at),
    demand_class: e.demand_class,
    subcause: e.subcause,
    hypothesis: e.hypothesis || null,
    request: e.request || null,
    traced: Boolean(e.traced),
    traced_via: e.traced_via || null,
    files: Array.isArray(e.files) ? e.files.slice() : [],
    lines_added: num(e.lines_added, 0),
    lines_removed: num(e.lines_removed, 0),
    lines_total: num(e.lines_total, num(e.lines_added, 0) + num(e.lines_removed, 0)),
    merge_age_hours: round4(num(e.merge_age_hours, 0)),
    settlement: e.settlement ?? null,
    chargeback_of: e.chargeback_of ?? null,
    linked_via: e.linked_via ?? null,
    cascade_depth: num(e.cascade_depth, 0),
  };
}

export function buildLedger(inputs = {}, options = {}) {
  const settlementDays = num(options.settlementDays ?? options.settlement_days ?? inputs.settlementDays, 14);
  const since = dateOnly(options.since ?? inputs.since);
  const until = dateOnly(options.until ?? inputs.until);

  // ---- parse / normalize inputs -------------------------------------------------
  const commits = inputs.gitLog !== undefined && inputs.gitLog !== null ? parseGitLog(inputs.gitLog) : null;
  const pullsNorm = inputs.pulls !== undefined && inputs.pulls !== null ? normalizePulls(inputs.pulls) : null;
  const requests = normalizeRequests(inputs.requests || []);
  const hypotheses = normalizeHypotheses(inputs.hypotheses || []);
  let outcomeRows;
  if (typeof inputs.outcomes === 'string') {
    outcomeRows = parseCsv(inputs.outcomes);
  } else if (Array.isArray(inputs.outcomes)) {
    outcomeRows = inputs.outcomes;
  } else {
    outcomeRows = [];
  }
  const outcomes = normalizeOutcomes(outcomeRows);
  const changelogBullets = typeof inputs.changelog === 'string' ? parseChangelog(inputs.changelog) : null;
  const changelogAbsent = inputs.changelog === undefined || inputs.changelog === null;

  // ---- join pulls <-> git commits ------------------------------------------------
  const unmatchedCommits = [];
  const unmatchedPulls = [];
  const openPullIds = [];
  const rawEntries = [];
  const usedCommits = new Set();
  const commitList = commits || [];
  const commitBySha = new Map(commitList.map((c) => [c.hash.toLowerCase(), c]));
  const commitBySuffix = new Map();
  for (const c of commitList) {
    const m = /\(#(\d+)\)\s*$/.exec(c.subject || '');
    if (m && !commitBySuffix.has(Number(m[1]))) commitBySuffix.set(Number(m[1]), c);
  }

  const fromCommitRecord = (c, id, number) => {
    const subject = String(c.subject || '').replace(/\s*\(#\d+\)\s*$/, '');
    return {
      id,
      pr: id,
      number: number ?? null,
      title: subject,
      body: c.body || '',
      labels: [],
      merged_at: c.date,
      created_at: null,
      merge_age_hours: 0,
      additions: 0,
      deletions: 0,
      files: Array.isArray(c.files) ? c.files.slice() : [],
      commit_trailers: c.trailers || {},
      from_git: true,
    };
  };

  if (pullsNorm) {
    for (const p of pullsNorm) {
      const id = `#${p.number}`;
      if (!p.merged_at) {
        openPullIds.push(id);
        continue;
      }
      let commit = p.merge_commit_sha ? commitBySha.get(String(p.merge_commit_sha).toLowerCase()) : null;
      if (commit && usedCommits.has(commit.hash)) commit = null;
      if (!commit) {
        const cand = commitBySuffix.get(p.number);
        if (cand && !usedCommits.has(cand.hash)) commit = cand;
      }
      if (commit) usedCommits.add(commit.hash);
      else if (commits) unmatchedPulls.push(id);

      const files = p.changed_files.length
        ? p.changed_files.slice()
        : commit && Array.isArray(commit.files)
          ? commit.files.slice()
          : [];
      rawEntries.push({
        id,
        pr: id,
        number: p.number,
        title: p.title,
        body: p.body,
        labels: p.labels,
        merged_at: p.merged_at,
        created_at: p.created_at,
        merge_age_hours: p.merge_age_hours ?? 0,
        additions: p.additions,
        deletions: p.deletions,
        files,
        commit_trailers: commit ? commit.trailers || {} : {},
        from_pull: true,
      });
    }
    if (commits) {
      for (const c of commitList) {
        if (usedCommits.has(c.hash)) continue;
        const id = `git:${c.hash.slice(0, 7)}`;
        unmatchedCommits.push(id);
        rawEntries.push(fromCommitRecord(c, id, null));
      }
    }
  } else if (commits) {
    // git-log is the sole source
    for (const c of commitList) {
      const m = /\(#(\d+)\)\s*$/.exec(c.subject || '');
      if (m) rawEntries.push(fromCommitRecord(c, `#${Number(m[1])}`, Number(m[1])));
      else rawEntries.push(fromCommitRecord(c, `git:${c.hash.slice(0, 7)}`, null));
    }
  }

  // ---- as-of / window filters ----------------------------------------------------
  const allMergedDates = rawEntries.map((e) => dateOnly(e.merged_at)).filter(Boolean);
  const maxMerged = maxDate(allMergedDates);
  const defaultAsOf = maxMerged ? addDays(maxMerged, 1) : null;
  const asOf = dateOnly(options.asOf ?? options.as_of ?? inputs.asOf) || defaultAsOf;

  const inWindow = rawEntries.filter((e) => {
    const d = dateOnly(e.merged_at);
    if (!d) return false;
    if (asOf && d > asOf) return false;
    if (since && d < since) return false;
    if (until && d > until) return false;
    return true;
  });

  // ---- receipts & classification --------------------------------------------------
  const receipted = resolveReceipts(inWindow, { requests, hypotheses, changelog: changelogBullets || [] });
  for (const e of receipted) {
    const linesAdded = num(e.additions, 0);
    const linesRemoved = num(e.deletions, 0);
    e.lines_added = linesAdded;
    e.lines_removed = linesRemoved;
    e.lines_total = linesAdded + linesRemoved;
    const cls = classifyEntry(e);
    e.demand_class = cls.demand_class;
    e.subcause = cls.subcause;
  }

  const relevantForFiles = receipted.filter(
    (e) => e.demand_class === 'value' || e.demand_class === 'failure'
  );
  const cascadeDegraded =
    receipted.length > 0 &&
    relevantForFiles.length > 0 &&
    relevantForFiles.every((e) => !filesAvailable(e));
  const missingFilesCount = receipted.filter((e) => !filesAvailable(e)).length;

  // ---- chargebacks & settlement ----------------------------------------------------
  const charged = resolveChargebacks(receipted, { settlementDays, asOf });
  const settled = settleLedger(charged, { settlementDays, asOf });

  // ---- hypotheses / orphans / ARR / changelog --------------------------------------
  const hypothesesLedger = computeHypotheses(settled, hypotheses, outcomes, requests, { asOf });
  const orphanRequests = computeOrphanRequests(settled, requests, { asOf });
  const anchoredArr = computeAnchoredArr(
    settled,
    requests,
    hypotheses,
    hypothesesLedger,
    orphanRequests,
    { asOf }
  );
  const changelogStats = changelogAbsent ? null : computeChangelogStats(changelogBullets || [], settled);
  const cascades = computeCascades(settled, { settlementDays });

  const totals = summarizeTotals(settled, {
    openPullRequestsExcluded: openPullIds.length,
    hypothesesLedger,
    orphanRequests,
    anchoredArr,
    changelog: changelogStats,
    cascadeDegraded,
  });
  const periods = summarizeByPeriod(settled);

  // ---- warnings ---------------------------------------------------------------------
  const warnings = buildWarnings({
    untracedIds: settled.filter((e) => e.demand_class === 'untraced').map((e) => e.id),
    debtIds: hypothesesLedger.filter((h) => h.hypothesis_debt).map((h) => h.id),
    lateIds: hypothesesLedger.filter((h) => h.measured_late_days > 0).map((h) => h.id),
    missedIds: hypothesesLedger.filter((h) => h.outcome_status === 'missed').map((h) => h.id),
    hitBouncedIds: hypothesesLedger
      .filter((h) => h.outcome_status === 'hit' && h.value_entries > 0 && h.cleared === 0)
      .map((h) => h.id),
    orphanRequests,
    unmatchedCommits,
    unmatchedPulls,
    cascadeDegraded,
    missingFilesCount,
    changelogAbsent,
    entriesCount: settled.length,
  });

  const publicEntries = settled.map(publicEntry);

  return {
    schema: SCHEMA_VERSION,
    source: {
      fixture: inputs.fixtureName || null,
      git_log: inputs.gitLog !== undefined && inputs.gitLog !== null,
      pulls: inputs.pulls !== undefined && inputs.pulls !== null,
      requests: inputs.requests !== undefined && inputs.requests !== null,
      hypotheses: inputs.hypotheses !== undefined && inputs.hypotheses !== null,
      outcomes: inputs.outcomes !== undefined && inputs.outcomes !== null,
      changelog: !changelogAbsent,
    },
    as_of: asOf,
    settlement_days: settlementDays,
    window: { since: since || null, until: until || null },
    totals,
    periods,
    hypotheses: hypothesesLedger,
    cascades,
    orphan_requests: orphanRequests,
    warnings,
    entries: publicEntries,
  };
}

export default {
  SCHEMA_VERSION,
  parseGitLog,
  parseCsv,
  parseChangelog,
  parseTrailersFromText,
  normalizePulls,
  normalizeRequests,
  normalizeHypotheses,
  resolveReceipts,
  classifyEntry,
  resolveChargebacks,
  settleLedger,
  computeHypotheses,
  computeCascades,
  summarizeByPeriod,
  summarizeTotals,
  whatIfReceiptGate,
  renderSummary,
  toCsv,
  buildLedger,
  round4,
};
