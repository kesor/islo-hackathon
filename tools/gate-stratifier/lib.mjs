// gate-stratifier — pure, zero-dependency core (no IO, no node: imports).
// This file is also inlined verbatim into index.html's core-lib script block
// (with `export ` stripped) so the browser app and the Node CLI share one
// classification + sampling engine.

export const REPORT_SCHEMA = 'gate-stratifier/report@1';
export const VERIFY_SCHEMA = 'gate-stratifier/verify@1';
export const EXPLAIN_SCHEMA = 'gate-stratifier/explain@1';
export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export const REASON = Object.freeze({
  SENSITIVE_PATH: 'SENSITIVE_PATH',
  POLICY_SELF_PROTECTED: 'POLICY_SELF_PROTECTED',
  SIZE_EXCEEDS_TIER0: 'SIZE_EXCEEDS_TIER0',
  SIZE_EXCEEDS_TIER1: 'SIZE_EXCEEDS_TIER1',
  BLAST_AREAS: 'BLAST_AREAS',
  DEPENDENTS_HIGH: 'DEPENDENTS_HIGH',
  MISSING_REQUIRED_CHECK: 'MISSING_REQUIRED_CHECK',
  FAILING_CHECK: 'FAILING_CHECK',
  DRIFT_UNREVIEWED_DELTA: 'DRIFT_UNREVIEWED_DELTA',
  AREA_CUMULATIVE_CREEP: 'AREA_CUMULATIVE_CREEP',
  DOCS_FAST_PATH: 'DOCS_FAST_PATH'
});

export const TIER1_MAX_WINDOW_HOURS = 72;

/* ------------------------------------------------------------------ */
/* Hashing (pure JS SHA-256 + canonical JSON)                          */
/* ------------------------------------------------------------------ */

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr32(x, n) {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(input) {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const bitLen = data.length * 8;
  const paddedLen = (((data.length + 9) + 63) >> 6) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, '0')).join('');
}

export function round4(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return n;
  const r = Math.round(n * 10000) / 10000;
  return Object.is(r, -0) ? 0 : r;
}

function canonicalValue(v) {
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number') return round4(v);
    return v;
  }
  if (Array.isArray(v)) return v.map(canonicalValue);
  const out = {};
  for (const k of Object.keys(v).sort()) {
    const val = v[k];
    if (val === undefined) continue;
    out[k] = canonicalValue(val);
  }
  return out;
}

export function canonicalize(v) {
  return canonicalValue(v);
}

export function canonicalJson(v) {
  return JSON.stringify(canonicalValue(v));
}

export function policyDigest(policy) {
  return sha256Hex(canonicalJson(policy));
}

/* ------------------------------------------------------------------ */
/* Glob + path helpers                                                 */
/* ------------------------------------------------------------------ */

function escapeRegExpChar(c) {
  return /[.+^${}()|[\]\\]/.test(c) ? '\\' + c : c;
}

export function globToRegExp(glob) {
  if (typeof glob !== 'string') return null;
  let g = glob.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!g) return null;
  let re = '';
  let i = 0;
  while (i < g.length) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 3; continue; }
        re += '.*'; i += 2; continue;
      }
      re += '[^/]*'; i += 1; continue;
    }
    if (c === '?') { re += '[^/]'; i += 1; continue; }
    if (c === '{') {
      const close = g.indexOf('}', i);
      if (close > i + 1) {
        const parts = g.slice(i + 1, close).split(',').map((p) => p.replace(/[.+^${}()|[\]\\*?]/g, (m) => '\\' + m));
        re += '(?:' + parts.join('|') + ')';
        i = close + 1;
        continue;
      }
    }
    re += escapeRegExpChar(c);
    i += 1;
  }
  const hasSlash = g.includes('/');
  const prefix = hasSlash ? '^' : '(?:^|.*/)';
  try {
    return new RegExp(prefix + re + '$');
  } catch (e) {
    return null;
  }
}

export function pathMatchesGlob(path, glob) {
  const re = globToRegExp(glob);
  if (!re) return false;
  return re.test(normalizePath(path));
}

export function normalizePath(p) {
  let s = String(p == null ? '' : p).replace(/\\/g, '/').trim();
  while (s.startsWith('./')) s = s.slice(2);
  s = s.replace(/^\/+/, '').replace(/\/+/g, '/');
  return s;
}

const DOC_EXTENSIONS = ['.md', '.mdx', '.markdown', '.rst', '.txt', '.adoc'];

export function ownerArea(path) {
  const p = normalizePath(path);
  const idx = p.indexOf('/');
  return idx === -1 ? '(root)' : p.slice(0, idx);
}

/* ------------------------------------------------------------------ */
/* Policy normalisation + validation                                   */
/* ------------------------------------------------------------------ */

const DEFAULT_LIMITS = {
  tier0_max_files: 3,
  tier0_max_lines: 40,
  tier1_max_files: 20,
  tier1_max_lines: 400,
  area_tier2_threshold: 3,
  dependents_tier2_threshold: 50
};

const DEFAULT_SAMPLING = {
  confidence: 0.9,
  tolerable_escape_rate: 0.05,
  min_per_period: 1,
  max_per_period: 10,
  seed_commit: null
};

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

export function normalisePolicy(rawPolicy) {
  const policy = rawPolicy && typeof rawPolicy === 'object' ? rawPolicy : {};
  const warnings = [];
  const limitsRaw = policy.tier_limits && typeof policy.tier_limits === 'object' ? policy.tier_limits : {};
  const limits = {};
  for (const key of Object.keys(DEFAULT_LIMITS)) {
    const v = limitsRaw[key];
    if (isFiniteNumber(v) && v >= 0) limits[key] = v;
    else {
      limits[key] = DEFAULT_LIMITS[key];
      if (v !== undefined) warnings.push({ code: 'POLICY_WARNING', detail: `tier_limits.${key} is not a non-negative number; default ${DEFAULT_LIMITS[key]} used` });
    }
  }

  const sensitiveGlobs = [];
  const rawGlobs = Array.isArray(policy.sensitive_globs) ? policy.sensitive_globs : [];
  for (const g of rawGlobs) {
    if (!g || typeof g !== 'object' || typeof g.glob !== 'string' || !g.glob.trim()) {
      warnings.push({ code: 'POLICY_WARNING', detail: `sensitive_globs entry is malformed and was ignored: ${safeJson(g)}` });
      continue;
    }
    const weight = typeof g.weight === 'string' ? g.weight : '';
    if (weight !== 'tier2' && weight !== 'tier1' && weight !== 'docs') {
      warnings.push({ code: 'POLICY_WARNING', detail: `unknown weight "${weight}" for sensitive glob "${g.glob}"; glob ignored` });
      continue;
    }
    const re = globToRegExp(g.glob);
    if (!re) {
      warnings.push({ code: 'POLICY_WARNING', detail: `sensitive glob "${g.glob}" could not be compiled; glob ignored` });
      continue;
    }
    sensitiveGlobs.push({ glob: g.glob, weight, re });
  }

  const generatedPatterns = [];
  const rawGen = Array.isArray(policy.generated_patterns) ? policy.generated_patterns : [];
  for (const g of rawGen) {
    if (typeof g !== 'string' || !g.trim()) {
      warnings.push({ code: 'POLICY_WARNING', detail: `generated_patterns entry is malformed and was ignored: ${safeJson(g)}` });
      continue;
    }
    const re = globToRegExp(g);
    if (!re) {
      warnings.push({ code: 'POLICY_WARNING', detail: `generated pattern "${g}" could not be compiled; pattern ignored` });
      continue;
    }
    generatedPatterns.push({ glob: g, re });
  }

  const selfProtected = [];
  const rawSelf = Array.isArray(policy.self_protected_paths) ? policy.self_protected_paths : [];
  for (const p of rawSelf) {
    if (typeof p !== 'string' || !p.trim()) {
      warnings.push({ code: 'POLICY_WARNING', detail: `self_protected_paths entry is malformed and was ignored: ${safeJson(p)}` });
      continue;
    }
    const re = globToRegExp(p);
    if (!re) {
      warnings.push({ code: 'POLICY_WARNING', detail: `self-protected path "${p}" could not be compiled; entry ignored` });
      continue;
    }
    selfProtected.push({ glob: p, re });
  }

  const requiredChecks = [];
  const rawChecks = Array.isArray(policy.required_checks) ? policy.required_checks : [];
  for (const c of rawChecks) {
    if (typeof c !== 'string' || !c.trim()) {
      warnings.push({ code: 'POLICY_WARNING', detail: `required_checks entry is malformed and was ignored: ${safeJson(c)}` });
      continue;
    }
    requiredChecks.push(c);
  }

  const sampRaw = policy.sampling && typeof policy.sampling === 'object' ? policy.sampling : {};
  const sampling = {};
  sampling.confidence = isFiniteNumber(sampRaw.confidence) && sampRaw.confidence > 0 && sampRaw.confidence < 1 ? sampRaw.confidence : DEFAULT_SAMPLING.confidence;
  if (sampRaw.confidence !== undefined && sampling.confidence !== sampRaw.confidence) {
    warnings.push({ code: 'POLICY_WARNING', detail: `sampling.confidence must be between 0 and 1; default ${DEFAULT_SAMPLING.confidence} used` });
  }
  sampling.tolerable_escape_rate = isFiniteNumber(sampRaw.tolerable_escape_rate) && sampRaw.tolerable_escape_rate > 0 && sampRaw.tolerable_escape_rate < 1
    ? sampRaw.tolerable_escape_rate : DEFAULT_SAMPLING.tolerable_escape_rate;
  if (sampRaw.tolerable_escape_rate !== undefined && sampling.tolerable_escape_rate !== sampRaw.tolerable_escape_rate) {
    warnings.push({ code: 'POLICY_WARNING', detail: `sampling.tolerable_escape_rate must be between 0 and 1; default ${DEFAULT_SAMPLING.tolerable_escape_rate} used` });
  }
  sampling.min_per_period = isFiniteNumber(sampRaw.min_per_period) && sampRaw.min_per_period >= 0 ? Math.floor(sampRaw.min_per_period) : DEFAULT_SAMPLING.min_per_period;
  sampling.max_per_period = isFiniteNumber(sampRaw.max_per_period) && sampRaw.max_per_period >= 0 ? Math.floor(sampRaw.max_per_period) : DEFAULT_SAMPLING.max_per_period;
  sampling.seed_commit = typeof sampRaw.seed_commit === 'string' && sampRaw.seed_commit.trim() ? sampRaw.seed_commit.trim() : null;

  const docsGlobs = sensitiveGlobs.filter((g) => g.weight === 'docs');
  const hitGlobs = sensitiveGlobs.filter((g) => g.weight === 'tier1' || g.weight === 'tier2');

  return {
    version: typeof policy.policy_version === 'string' ? policy.policy_version : 'unversioned',
    limits,
    sensitiveGlobs,
    docsGlobs,
    hitGlobs,
    generatedPatterns,
    selfProtected,
    requiredChecks,
    sampling,
    warnings
  };
}

function safeJson(v) {
  try { return JSON.stringify(v); } catch (e) { return String(v); }
}

/* ------------------------------------------------------------------ */
/* File + change analysis                                              */
/* ------------------------------------------------------------------ */

function toNonNegInt(v) {
  return isFiniteNumber(v) && v > 0 ? Math.floor(v) : 0;
}

export function classifyFile(file, policy) {
  const rawPath = file && typeof file === 'object' ? (file.path ?? file.filename ?? '') : '';
  const path = normalizePath(rawPath);
  const additions = toNonNegInt(file && file.additions);
  const deletions = toNonNegInt(file && file.deletions);
  const lines = additions + deletions;
  const binary = Boolean(file && file.binary === true);
  const status = file && typeof file.status === 'string' ? file.status : 'modified';

  let docsHit = false;
  for (const g of policy.docsGlobs) { if (g.re.test(path)) { docsHit = true; break; } }
  const lower = path.toLowerCase();
  const docsExt = DOC_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const docs = docsHit || docsExt || lower.startsWith('docs/');

  let generated = false;
  for (const g of policy.generatedPatterns) { if (g.re.test(path)) { generated = true; break; } }

  let category = 'code';
  if (generated) category = 'generated';
  else if (docs) category = 'docs';
  else if (binary) category = 'binary';

  const effective = category === 'code';
  return {
    path,
    additions,
    deletions,
    lines,
    binary,
    status,
    docs,
    generated,
    category,
    counted_as_effective: effective,
    owner_area: ownerArea(path)
  };
}

function analyseChangeShape(change, policy) {
  const files = (Array.isArray(change.files) ? change.files : []).map((f) => classifyFile(f, policy))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  let effectiveLines = 0;
  let docsLines = 0;
  let generatedLines = 0;
  let totalLines = 0;
  let binaryFiles = 0;
  const areas = [];
  let docsOnly = files.length > 0;
  for (const f of files) {
    totalLines += f.lines;
    if (f.generated) generatedLines += f.lines;
    else if (f.docs) docsLines += f.lines;
    if (f.category === 'code') effectiveLines += f.lines;
    if (f.binary) binaryFiles += 1;
    if (!f.docs) docsOnly = false;
    if (!areas.includes(f.owner_area)) areas.push(f.owner_area);
  }
  areas.sort();
  return {
    files,
    fileCount: files.length,
    effectiveLines,
    docsLines,
    generatedLines,
    totalLines,
    binaryFiles,
    areas,
    docsOnly
  };
}

function changeState(change) {
  const s = change && typeof change.state === 'string' ? change.state : 'merged';
  return s;
}

function changeMergedAt(change) {
  const v = change && (change.merged_at ?? change.mergedAt);
  return typeof v === 'string' && v.trim() ? v : null;
}

function changeIdOf(change, index) {
  if (change && change.id != null && String(change.id).trim()) return String(change.id);
  return `change-${index + 1}`;
}

/* ------------------------------------------------------------------ */
/* Required checks + drift extraction                                  */
/* ------------------------------------------------------------------ */

function evaluateChecks(change, policy) {
  const provided = Array.isArray(change && change.checks) ? change.checks : [];
  const byName = new Map();
  for (const c of provided) {
    if (!c || typeof c !== 'object' || typeof c.name !== 'string') continue;
    let conclusion = typeof c.conclusion === 'string' ? c.conclusion.toLowerCase() : 'missing';
    if (!['success', 'failure', 'pending', 'missing'].includes(conclusion)) conclusion = 'missing';
    const prev = byName.get(c.name);
    // Worst conclusion wins: failure > missing/pending > success
    const rank = { success: 0, missing: 1, pending: 1, failure: 2 };
    if (!prev || rank[conclusion] > rank[prev]) byName.set(c.name, conclusion);
  }
  const required = [];
  const failing = [];
  const missing = [];
  const success = [];
  for (const name of policy.requiredChecks) {
    const conclusion = byName.has(name) ? byName.get(name) : 'missing';
    required.push({ name, status: conclusion === 'success' ? 'success' : conclusion === 'failure' ? 'failed' : conclusion === 'pending' ? 'pending' : 'missing' });
    if (conclusion === 'failure') failing.push(name);
    else if (conclusion === 'success') success.push(name);
    else missing.push({ name, status: conclusion === 'pending' ? 'pending' : 'missing' });
  }
  required.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  failing.sort();
  missing.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  success.sort();
  return { required, failing, missing, success };
}

function evaluateDrift(change) {
  const drift = change && change.drift && typeof change.drift === 'object' ? change.drift : null;
  if (!drift) return { present: false, unreviewed_delta_lines: 0, audit_ref: null, fired: false };
  const linesRaw = drift.unreviewed_delta_lines;
  const lines = isFiniteNumber(linesRaw) ? linesRaw : 0;
  const auditRef = typeof drift.audit_ref === 'string' ? drift.audit_ref : null;
  return { present: true, unreviewed_delta_lines: lines, audit_ref: auditRef, fired: lines > 0 };
}

/* ------------------------------------------------------------------ */
/* Cumulative area creep (split-evasion guard)                         */
/* ------------------------------------------------------------------ */

export function computeAreaCreep(entries, policy) {
  // entries: array of {id, mergedMs, effectiveLines, areas, state}
  // Only changes that individually fit within tier1_max_lines participate:
  // a single oversized change is already forced to Tier 2 by SIZE_EXCEEDS_TIER1
  // and must not poison the rolling area window for its neighbours.
  const threshold = policy.limits.tier1_max_lines;
  const merged = entries.filter((e) => e.state !== 'open' && e.effectiveLines > 0 && e.effectiveLines <= threshold)
    .slice()
    .sort((a, b) => {
      const at = a.mergedMs;
      const bt = b.mergedMs;
      if (at !== bt) return at - bt;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  const windowMs = TIER1_MAX_WINDOW_HOURS * 3600 * 1000;
  const history = new Map(); // area -> [{ms, lines}]
  const fired = new Map(); // id -> [{area, cumulative_lines}]
  for (const e of merged) {
    const hits = [];
    for (const area of e.areas) {
      const list = (history.get(area) || []).filter((h) => h.ms >= e.mergedMs - windowMs && h.ms <= e.mergedMs);
      let cumulative = e.effectiveLines;
      for (const h of list) cumulative += h.lines;
      if (cumulative > threshold) hits.push({ area, cumulative_lines: cumulative });
      list.push({ ms: e.mergedMs, lines: e.effectiveLines });
      history.set(area, list);
    }
    if (hits.length) {
      hits.sort((a, b) => (a.area < b.area ? -1 : a.area > b.area ? 1 : 0));
      fired.set(e.id, hits);
    }
  }
  return fired;
}

/* ------------------------------------------------------------------ */
/* Per-change classification (deterministic rule order)                */
/* ------------------------------------------------------------------ */

const RULE_ORDER = [
  'normalise',
  'sensitive_glob',
  'self_protected',
  'size_and_spread',
  'reach',
  'required_checks',
  'drift',
  'area_cumulative_creep',
  'docs_relaxation'
];

function reason(code, detail) {
  return { code, detail };
}

function sortReasons(reasons) {
  return reasons.slice().sort((a, b) => {
    if (a.code !== b.code) return a.code < b.code ? -1 : 1;
    if (a.detail !== b.detail) return a.detail < b.detail ? -1 : 1;
    return 0;
  });
}

function classifyOne(change, id, analysis, policy, creepHits) {
  const steps = [];
  const reasons = [];
  let tier = 0;
  let blocked = false;
  let selfProtectedHit = false;
  let sensitiveHitTier2 = false;
  let sensitiveHitTier1 = false;
  let missingCheck = false;
  const state = changeState(change);

  // Step 1: normalise
  steps.push({
    step: 1,
    rule: 'normalise',
    fired: true,
    code: null,
    detail: `${analysis.fileCount} file(s): ${analysis.effectiveLines} effective line(s), ${analysis.docsLines} docs line(s), ${analysis.generatedLines} generated line(s) excluded, ${analysis.binaryFiles} binary file(s), ${analysis.areas.length} owner area(s)`,
    evidence: {
      file_count: analysis.fileCount,
      effective_lines: analysis.effectiveLines,
      docs_lines: analysis.docsLines,
      generated_lines_excluded: analysis.generatedLines,
      total_lines: analysis.totalLines,
      binary_files: analysis.binaryFiles,
      areas: analysis.areas,
      docs_only: analysis.docsOnly
    }
  });

  // Step 2: sensitive globs
  const sensitiveHits = [];
  for (const f of analysis.files) {
    for (const g of policy.sensitiveGlobs) {
      if (g.weight === 'docs') continue;
      if (g.re.test(f.path)) {
        sensitiveHits.push({ path: f.path, glob: g.glob, weight: g.weight });
        if (g.weight === 'tier2') sensitiveHitTier2 = true;
        else if (g.weight === 'tier1') sensitiveHitTier1 = true;
      }
    }
  }
  if (sensitiveHitTier2) {
    tier = 2;
    for (const h of sensitiveHits.filter((x) => x.weight === 'tier2')) {
      reasons.push(reason(REASON.SENSITIVE_PATH, `${h.path} matches sensitive glob ${h.glob} (weight tier2)`));
    }
  } else if (sensitiveHitTier1) {
    tier = Math.max(tier, 1);
    for (const h of sensitiveHits.filter((x) => x.weight === 'tier1')) {
      reasons.push(reason(REASON.SENSITIVE_PATH, `${h.path} matches sensitive glob ${h.glob} (weight tier1)`));
    }
  }
  steps.push({
    step: 2,
    rule: 'sensitive_glob',
    fired: sensitiveHitTier2 || sensitiveHitTier1,
    code: sensitiveHitTier2 || sensitiveHitTier1 ? REASON.SENSITIVE_PATH : null,
    detail: sensitiveHitTier2 || sensitiveHitTier1
      ? `${sensitiveHits.length} sensitive path match(es); floor is Tier ${sensitiveHitTier2 ? 2 : 1}`
      : `no file matched a tier1/tier2 sensitive glob (checked ${policy.hitGlobs.length} glob(s))`,
    evidence: { hits: sensitiveHits }
  });

  // Step 3: self-protected paths
  const selfHits = [];
  for (const f of analysis.files) {
    for (const sp of policy.selfProtected) {
      if (sp.re.test(f.path)) selfHits.push({ path: f.path, pattern: sp.glob });
    }
  }
  if (selfHits.length) {
    selfProtectedHit = true;
    tier = 2;
    for (const h of selfHits) reasons.push(reason(REASON.POLICY_SELF_PROTECTED, `${h.path} is a self-protected path (${h.pattern}); the tiering rules cannot be quietly loosened`));
  }
  steps.push({
    step: 3,
    rule: 'self_protected',
    fired: selfHits.length > 0,
    code: selfHits.length ? REASON.POLICY_SELF_PROTECTED : null,
    detail: selfHits.length ? `${selfHits.length} self-protected path hit(s) force Tier 2` : 'no self-protected path touched',
    evidence: { hits: selfHits }
  });

  // Step 4: size and spread
  const L = policy.limits;
  const sizeReasons = [];
  const overTier1Lines = analysis.effectiveLines > L.tier1_max_lines;
  const overTier1Files = analysis.fileCount > L.tier1_max_files;
  const overTier0Lines = analysis.effectiveLines > L.tier0_max_lines;
  const overTier0Files = analysis.fileCount > L.tier0_max_files;
  let sizeFired = false;
  if (overTier1Lines || overTier1Files) {
    tier = 2;
    sizeFired = true;
    const parts = [];
    if (overTier1Lines) parts.push(`effective_lines=${analysis.effectiveLines} > tier1_max_lines=${L.tier1_max_lines}`);
    if (overTier1Files) parts.push(`files=${analysis.fileCount} > tier1_max_files=${L.tier1_max_files}`);
    reasons.push(reason(REASON.SIZE_EXCEEDS_TIER1, parts.join('; ')));
    sizeReasons.push(REASON.SIZE_EXCEEDS_TIER1);
  } else if (overTier0Lines || overTier0Files) {
    tier = Math.max(tier, 1);
    sizeFired = true;
    const parts = [];
    if (overTier0Lines) parts.push(`effective_lines=${analysis.effectiveLines} > tier0_max_lines=${L.tier0_max_lines}`);
    if (overTier0Files) parts.push(`files=${analysis.fileCount} > tier0_max_files=${L.tier0_max_files}`);
    reasons.push(reason(REASON.SIZE_EXCEEDS_TIER0, parts.join('; ')));
    sizeReasons.push(REASON.SIZE_EXCEEDS_TIER0);
  }
  const areasFired = analysis.areas.length >= L.area_tier2_threshold;
  if (areasFired) {
    tier = 2;
    reasons.push(reason(REASON.BLAST_AREAS, `blast_areas=${analysis.areas.length} >= area_tier2_threshold=${L.area_tier2_threshold} (areas: ${analysis.areas.join(', ')})`));
  }
  steps.push({
    step: 4,
    rule: 'size_and_spread',
    fired: sizeFired || areasFired,
    code: sizeReasons[0] || (areasFired ? REASON.BLAST_AREAS : null),
    detail: sizeFired || areasFired ? 'size/spread thresholds exceeded; see reasons' : `within Tier-0 limits (files<=${L.tier0_max_files}, effective_lines<=${L.tier0_max_lines}) and areas ${analysis.areas.length} < ${L.area_tier2_threshold}`,
    evidence: {
      effective_lines: analysis.effectiveLines,
      file_count: analysis.fileCount,
      areas: analysis.areas,
      tier0_max_files: L.tier0_max_files,
      tier0_max_lines: L.tier0_max_lines,
      tier1_max_files: L.tier1_max_files,
      tier1_max_lines: L.tier1_max_lines,
      area_tier2_threshold: L.area_tier2_threshold,
      over_tier1: overTier1Lines || overTier1Files,
      over_tier0: overTier0Lines || overTier0Files,
      blast_areas_fired: areasFired
    }
  });

  // Step 5: reach
  const dependents = isFiniteNumber(change && change.dependents_count) ? Math.floor(change.dependents_count) : 0;
  const dependentsFired = dependents >= L.dependents_tier2_threshold;
  if (dependentsFired) {
    tier = 2;
    reasons.push(reason(REASON.DEPENDENTS_HIGH, `dependents_count=${dependents} >= dependents_tier2_threshold=${L.dependents_tier2_threshold}`));
  }
  steps.push({
    step: 5,
    rule: 'reach',
    fired: dependentsFired,
    code: dependentsFired ? REASON.DEPENDENTS_HIGH : null,
    detail: dependentsFired ? `dependents_count=${dependents} reaches the Tier-2 reach threshold` : `dependents_count=${dependents} < ${L.dependents_tier2_threshold}`,
    evidence: { dependents_count: dependents, dependents_tier2_threshold: L.dependents_tier2_threshold }
  });

  // Step 6: required checks
  const checks = evaluateChecks(change, policy);
  if (checks.failing.length) {
    tier = 2;
    blocked = true;
    reasons.push(reason(REASON.FAILING_CHECK, `required check(s) failed: ${checks.failing.join(', ')}`));
  }
  if (checks.missing.length) {
    missingCheck = true;
    tier = Math.min(2, tier + 1);
    for (const m of checks.missing) {
      reasons.push(reason(REASON.MISSING_REQUIRED_CHECK, `required check '${m.name}' is ${m.status === 'pending' ? 'pending' : 'missing'}; tier elevated by one`));
    }
  }
  steps.push({
    step: 6,
    rule: 'required_checks',
    fired: checks.failing.length > 0 || checks.missing.length > 0,
    code: checks.failing.length ? REASON.FAILING_CHECK : checks.missing.length ? REASON.MISSING_REQUIRED_CHECK : null,
    detail: checks.failing.length
      ? `failed: ${checks.failing.join(', ')}; blocked at Tier 2`
      : checks.missing.length
        ? `missing/not-successful: ${checks.missing.map((m) => `${m.name} (${m.status})`).join(', ')}; tier elevated by one`
        : `all ${checks.success.length} required check(s) passed (${checks.success.join(', ')})`,
    evidence: { required_checks: checks.required }
  });

  // Step 7: drift (imported from approval-drift-audit; never re-diffed here)
  const drift = evaluateDrift(change);
  if (drift.fired) {
    tier = 2;
    reasons.push(reason(REASON.DRIFT_UNREVIEWED_DELTA, `drift.unreviewed_delta_lines=${drift.unreviewed_delta_lines} > 0 (audit_ref: ${drift.audit_ref == null ? 'not supplied' : drift.audit_ref}); excluded from the sample pool`));
  }
  steps.push({
    step: 7,
    rule: 'drift',
    fired: drift.fired,
    code: drift.fired ? REASON.DRIFT_UNREVIEWED_DELTA : null,
    detail: drift.fired
      ? `${drift.unreviewed_delta_lines} unreviewed delta line(s) recorded by approval-drift-audit (${drift.audit_ref == null ? 'no audit_ref' : drift.audit_ref}); Tier 2 and sample exclusion`
      : drift.present
        ? 'drift block present with 0 unreviewed delta lines; no escalation'
        : 'no drift block attached; no post-approval delta recorded',
    evidence: {
      present: drift.present,
      unreviewed_delta_lines: drift.unreviewed_delta_lines,
      audit_ref: drift.audit_ref
    }
  });

  // Step 8: cumulative area creep
  const creep = creepHits ? creepHits.get(id) : null;
  let creepApplied = false;
  if (creep && creep.length && tier < 2 && !(analysis.docsOnly && !sensitiveHitTier1 && !sensitiveHitTier2)) {
    tier = Math.min(2, tier + 1);
    creepApplied = true;
    for (const h of creep) {
      reasons.push(reason(REASON.AREA_CUMULATIVE_CREEP, `area '${h.area}': ${h.cumulative_lines} effective line(s) merged within ${TIER1_MAX_WINDOW_HOURS}h > tier1_max_lines=${L.tier1_max_lines}; escalated one tier`));
    }
  }
  steps.push({
    step: 8,
    rule: 'area_cumulative_creep',
    fired: creepApplied,
    code: creepApplied ? REASON.AREA_CUMULATIVE_CREEP : null,
    detail: creepApplied
      ? `area(s) ${creep.map((h) => `${h.area} (${h.cumulative_lines} lines/${TIER1_MAX_WINDOW_HOURS}h)`).join(', ')} exceed tier1_max_lines=${L.tier1_max_lines}; escalate one tier`
      : creep && creep.length
        ? `area(s) ${creep.map((h) => `${h.area} (${h.cumulative_lines} lines/${TIER1_MAX_WINDOW_HOURS}h)`).join(', ')} exceed tier1_max_lines=${L.tier1_max_lines}, but the change is already Tier 2`
        : `no owner area exceeded ${L.tier1_max_lines} effective lines within a rolling ${TIER1_MAX_WINDOW_HOURS}h window`,
    evidence: { creep_hits: creep || [], applied: creepApplied, window_hours: TIER1_MAX_WINDOW_HOURS, tier1_max_lines: L.tier1_max_lines }
  });

  // Step 9: docs relaxation
  const docsRelaxable = analysis.docsOnly && !sensitiveHitTier2 && !sensitiveHitTier1 && !selfProtectedHit && !blocked && !missingCheck && !drift.fired && !dependentsFired;
  const rawSizeOverTier0 = analysis.totalLines > L.tier0_max_lines || analysis.fileCount > L.tier0_max_files;
  let docsFastPath = false;
  if (docsRelaxable) {
    // Undo size / creep / area escalations for docs-only changes.
    const hadEscalation = tier > 0;
    tier = 0;
    for (let i = reasons.length - 1; i >= 0; i--) {
      const c = reasons[i].code;
      if (c === REASON.SIZE_EXCEEDS_TIER0 || c === REASON.SIZE_EXCEEDS_TIER1 || c === REASON.BLAST_AREAS || c === REASON.AREA_CUMULATIVE_CREEP) reasons.splice(i, 1);
    }
    if (rawSizeOverTier0) {
      docsFastPath = true;
      reasons.push(reason(REASON.DOCS_FAST_PATH, `docs-only change (${analysis.docsLines} docs line(s), ${analysis.fileCount} file(s)) stays Tier 0 despite exceeding tier0_max_lines=${L.tier0_max_lines}: no code, config or sensitive path is touched`));
    } else if (hadEscalation) {
      docsFastPath = true;
      reasons.push(reason(REASON.DOCS_FAST_PATH, 'docs-only change stays Tier 0 via the docs fast path'));
    }
  }
  steps.push({
    step: 9,
    rule: 'docs_relaxation',
    fired: docsFastPath,
    code: docsFastPath ? REASON.DOCS_FAST_PATH : null,
    detail: docsRelaxable
      ? (rawSizeOverTier0 || docsFastPath
        ? 'docs-only change with no sensitive hit relaxes back to Tier 0 (DOCS_FAST_PATH)'
        : 'docs-only change is already within Tier-0 limits; no relaxation needed')
      : 'relaxation not applicable (not docs-only, or a sensitive/self-protected/check/drift rule holds the tier)',
    evidence: {
      docs_only: analysis.docsOnly,
      docs_lines: analysis.docsLines,
      total_lines: analysis.totalLines,
      file_count: analysis.fileCount,
      relaxable: docsRelaxable,
      raw_size_over_tier0: rawSizeOverTier0,
      sensitive_hit: sensitiveHitTier2 || sensitiveHitTier1,
      self_protected: selfProtectedHit,
      missing_check: missingCheck,
      drift: drift.fired,
      dependents_high: dependentsFired
    }
  });

  const sortedReasons = sortReasons(reasons);

  return {
    id,
    tier,
    blocked,
    reasons: sortedReasons,
    state,
    analysis,
    checks,
    drift,
    steps
  };
}

/* ------------------------------------------------------------------ */
/* Sampling mathematics                                                */
/* ------------------------------------------------------------------ */

export function requiredSampleSize(confidence, tolerable) {
  if (!isFiniteNumber(confidence) || !isFiniteNumber(tolerable)) return 0;
  if (confidence <= 0) return 0;
  if (confidence >= 1) return Infinity;
  if (tolerable >= 1) return 1;
  if (tolerable <= 0) return Infinity;
  return Math.ceil(Math.log(1 - confidence) / Math.log(1 - tolerable));
}

export function zeroDefectUpperBound(n, confidence) {
  if (!isFiniteNumber(n) || n <= 0) return 1;
  return 1 - Math.pow(1 - confidence, 1 / n);
}

export function binomialCdf(x, n, p) {
  if (!isFiniteNumber(n) || n <= 0) return 1;
  const kMax = Math.max(0, Math.min(n, Math.floor(x)));
  if (kMax >= n) return 1;
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  const logp = Math.log(p);
  const logq = Math.log1p(-p);
  let logTerm = n * logq; // k = 0
  let sum = Math.exp(logTerm);
  for (let k = 1; k <= kMax; k++) {
    logTerm += Math.log((n - k + 1) / k) + logp - logq;
    sum += Math.exp(logTerm);
  }
  return Math.min(1, sum);
}

export function clopperPearsonUpper(x, n, confidence) {
  if (!isFiniteNumber(n) || n <= 0) return 1;
  const xi = Math.max(0, Math.floor(x));
  if (xi >= n) return 1;
  const target = 1 - confidence;
  if (target <= 0) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (binomialCdf(xi, n, mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function sampleSizeClamp(requiredN, poolSize, minPerPeriod, maxPerPeriod) {
  if (poolSize <= 0) return 0;
  const upper = Math.max(0, Math.min(maxPerPeriod, poolSize));
  const lower = Math.max(0, Math.min(minPerPeriod, upper));
  if (!Number.isFinite(requiredN)) return upper;
  return Math.max(Math.min(requiredN, upper), lower);
}

/* ------------------------------------------------------------------ */
/* Seed commit resolution + draw                                       */
/* ------------------------------------------------------------------ */

export function lookupSeedCommitTime(sha, changesDoc, extraTimes) {
  if (!sha) return null;
  if (extraTimes && typeof extraTimes === 'object' && typeof extraTimes[sha] === 'string') return extraTimes[sha];
  const map = changesDoc && changesDoc.seed_commits;
  if (map && typeof map === 'object') {
    const v = map[sha];
    if (typeof v === 'string') return v;
    if (v && typeof v === 'object' && typeof v.committed_at === 'string') return v.committed_at;
  }
  return null;
}

export function computeSeed(policyDigestValue, window, seedCommit) {
  return sha256Hex(canonicalJson({
    policy_digest: policyDigestValue,
    window: { from: window.from ?? null, to: window.to ?? null },
    seed_commit: seedCommit ?? null
  }));
}

export function drawSample(poolIds, seed, n) {
  const keyed = poolIds.map((id) => ({ id, key: sha256Hex(seed + ':' + id) }));
  keyed.sort((a, b) => {
    if (a.key !== b.key) return a.key < b.key ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  const take = Math.max(0, Math.min(n, keyed.length));
  const ordered = keyed.slice(0, take).map((k) => k.id);
  const ranked = keyed.map((k, i) => ({ id: k.id, key: k.key, rank: i + 1, sampled: i < take }));
  return { ordered, ranked, keys: keyed };
}

/* ------------------------------------------------------------------ */
/* Outcomes (prior-period retrospective audit) + adaptive loop         */
/* ------------------------------------------------------------------ */

export function normaliseOutcomes(outcomes) {
  if (!outcomes || typeof outcomes !== 'object') return null;
  const results = Array.isArray(outcomes.results) ? outcomes.results : null;
  let x = null;
  if (isFiniteNumber(outcomes.escapes)) x = Math.max(0, Math.floor(outcomes.escapes));
  else if (Array.isArray(outcomes.escapes)) x = outcomes.escapes.length;
  else if (results) {
    x = results.filter((r) => {
      const k = r && typeof r === 'object' ? (r.outcome ?? r.kind ?? 'none') : 'none';
      return typeof k === 'string' && k.toLowerCase() !== 'none';
    }).length;
  } else if (isFiniteNumber(outcomes.x)) x = Math.max(0, Math.floor(outcomes.x));
  else x = 0;

  let n = null;
  if (isFiniteNumber(outcomes.audited)) n = Math.max(0, Math.floor(outcomes.audited));
  else if (results) n = results.length;
  else if (isFiniteNumber(outcomes.n)) n = Math.max(0, Math.floor(outcomes.n));
  else n = 0;

  return {
    period: typeof outcomes.period === 'string' ? outcomes.period : null,
    n,
    x,
    confidence: isFiniteNumber(outcomes.confidence) ? outcomes.confidence : null,
    escapes_detail: Array.isArray(outcomes.escapes)
      ? outcomes.escapes.map((e) => (typeof e === 'string' ? { id: e, kind: 'escape' } : { id: e && e.id != null ? String(e.id) : null, kind: e && typeof e.kind === 'string' ? e.kind : 'escape', linked_change: e && e.linked_change != null ? String(e.linked_change) : null }))
      : results
        ? results.filter((r) => r && (r.outcome ?? r.kind ?? 'none') !== 'none').map((r) => ({ id: r.id != null ? String(r.id) : null, kind: String(r.outcome ?? r.kind), linked_change: r.linked_change != null ? String(r.linked_change) : null }))
        : []
  };
}

export function smallestSampleForBound(x, confidence, tolerable, startAt) {
  const start = Math.max(1, Math.floor(startAt || 1));
  for (let cand = start; cand <= 20000; cand++) {
    if (clopperPearsonUpper(x, cand, confidence) <= tolerable) return cand;
    // Safety valve: once the bound is trending down slowly we still scan on.
  }
  return null;
}

function evaluatePriorAudit(outcomes, policy) {
  const norm = normaliseOutcomes(outcomes);
  if (!norm) return null;
  const confidence = isFiniteNumber(norm.confidence) ? norm.confidence : policy.sampling.confidence;
  const tolerable = policy.sampling.tolerable_escape_rate;
  const upper = norm.n > 0 ? clopperPearsonUpper(norm.x, norm.n, confidence) : 1;
  const status = upper > tolerable ? 'underpowered' : 'powered';
  let minSample = null;
  if (status === 'underpowered') {
    const startAt = Math.max(norm.n, Number.isFinite(requiredSampleSize(confidence, tolerable)) ? requiredSampleSize(confidence, tolerable) : norm.n);
    minSample = smallestSampleForBound(norm.x, confidence, tolerable, startAt);
  }
  const tier0Lines = policy.limits.tier0_max_lines;
  return {
    period: norm.period,
    audited: norm.n,
    escapes: norm.x,
    confidence,
    one_sided_upper_bound: round4(upper),
    tolerable_escape_rate: tolerable,
    status,
    escapes_detail: norm.escapes_detail,
    recommendation: status === 'underpowered'
      ? {
          min_sample_size: minSample,
          tier0_max_lines_current: tier0Lines,
          tier0_max_lines_suggestion: Math.max(1, Math.floor(tier0Lines / 2)),
          note: minSample != null
            ? `Raise the sample to n'=${minSample} at the observed escape count, or halve tier0_max_lines from ${tier0Lines} to ${Math.max(1, Math.floor(tier0Lines / 2))}`
            : `Halve tier0_max_lines from ${tier0Lines} to ${Math.max(1, Math.floor(tier0Lines / 2))}`
        }
      : null
  };
}

/* ------------------------------------------------------------------ */
/* Control-confidence statement                                        */
/* ------------------------------------------------------------------ */

function pct1(x) {
  return (x * 100).toFixed(1) + '%';
}

export function buildControlStatement(sampling) {
  const confPct = Math.round(sampling.confidence * 100);
  const tolPct = pct1(sampling.tolerable_escape_rate);
  if (sampling.pool_size === 0) {
    let s = `No Tier-0 changes in this window; no sampling claim is made (target ${tolPct}%).`;
    if (!sampling.seed_committed) s = `UNCOMMITTED DRAW — NOT AUDIT-READY. ${s}`;
    return s;
  }
  const budget = Math.max(1, Math.floor(sampling.n));
  const projected = zeroDefectUpperBound(budget, sampling.confidence);
  const boundPct = pct1(sampling.achieved_upper_bound);
  let s;
  if (sampling.achieved_upper_bound <= sampling.tolerable_escape_rate + 1e-12) {
    s = `With ${confPct}% confidence, escape rate among auto-merged Tier-0 changes ≤ ${boundPct} (target ${tolPct} — met).`;
    if (projected > sampling.tolerable_escape_rate + 1e-12) {
      // exact bound meets target even though the rounded display may not; nothing extra needed
    }
  } else {
    const req = sampling.required_n_unclamped;
    let why;
    if (sampling.clamped) {
      if (sampling.max_per_period < req) why = `raise max_per_period to ${req}`;
      else why = `increase the Tier-0 sample pool to ${req} or raise max_per_period`;
    } else {
      why = `raise the sample size to n=${req}`;
    }
    s = `With ${confPct}% confidence, escape rate among auto-merged Tier-0 changes ≤ ${boundPct} (target ${tolPct} — unmet; ${why} to claim the target).`;
  }
  if (!sampling.seed_committed) s = `UNCOMMITTED DRAW — NOT AUDIT-READY. ${s}`;
  return s;
}

/* ------------------------------------------------------------------ */
/* Evidence map                                                        */
/* ------------------------------------------------------------------ */

function buildEvidenceMap(report, policy) {
  const gaps = [];
  const s = report.sampling;
  if (!s.seed_committed) gaps.push('seed commit is not provably pre-committed before window close; draw is not audit-ready');
  if (s.sampling_status === 'underpowered') {
    gaps.push(`achieved one-sided upper escape-rate bound ${pct1(s.achieved_upper_bound)} exceeds tolerable ${pct1(s.tolerable_escape_rate)}`);
  }
  if (s.prior_audit && s.prior_audit.status === 'underpowered') {
    gaps.push(`prior-period audit (${s.prior_audit.escapes} escape(s) in ${s.prior_audit.audited} sampled) has a ${pct1(s.prior_audit.one_sided_upper_bound)} upper bound, above tolerable ${pct1(s.tolerable_escape_rate)}`);
  }
  if (report.blocked.length > 0) gaps.push(`${report.blocked.length} change(s) blocked on failing required checks: ${report.blocked.join(', ')}`);
  const missingCount = report.changes.filter((c) => c.reasons.some((r) => r.code === REASON.MISSING_REQUIRED_CHECK)).length;
  if (missingCount > 0) gaps.push(`${missingCount} change(s) had missing or non-successful required checks and were escalated`);
  const driftCount = report.changes.filter((c) => c.reasons.some((r) => r.code === REASON.DRIFT_UNREVIEWED_DELTA)).length;
  if (driftCount > 0) gaps.push(`${driftCount} change(s) had unreviewed post-approval delta lines and were forced to Tier 2`);
  if (report.policy_warnings.length > 0) gaps.push(`${report.policy_warnings.length} policy warning(s) present`);
  if (report.notes.includes('no changes in window')) gaps.push('no changes in window: no control assertion is made for this period');

  const total = report.window.changes;
  const artifacts = ['tier', 'reasons', 'evidence_hash', 'policy_digest', 'seed', 'seed_commit', 'sample', 'checks', 'drift', 'ledger_head'];
  const tierBreakdown = { '0': report.tier_histogram['0'], '1': report.tier_histogram['1'], '2': report.tier_histogram['2'] };
  const confPct = Math.round(s.confidence * 100);
  const boundPct = pct1(s.achieved_upper_bound);
  return [
    {
      id: 'SOC 2 CC8.1',
      framework: 'SOC 2',
      control: 'CC8.1',
      claim: `Changes to production are authorised through a versioned, hashed policy (${report.policy.version}, digest ${report.policy.digest.slice(0, 12)}…): Tier 2 changes require two human reviewers, Tier 1 changes a domain-owner reviewer, and Tier 0 changes merge only after all required automated checks pass and are subject to a pre-committed seeded acceptance sample of ${s.n} of ${s.pool_size} Tier-0 changes (seed ${String(s.seed).slice(0, 8)}…). Achieved one-sided bound: with ${confPct}% confidence the escape rate among auto-merged Tier-0 changes is ≤ ${boundPct}.`,
      covered_changes: total,
      tier_breakdown: tierBreakdown,
      sample_covered: s.n,
      artifacts: artifacts.slice(),
      gaps: gaps.slice()
    },
    {
      id: 'PCI DSS 6.2.3',
      framework: 'PCI DSS',
      control: '6.2.3',
      claim: `Tier-0 (low blast-radius) changes are NOT covered by pre-merge human review; they are covered by required automated checks (${policy.requiredChecks.join(', ') || 'none configured'}) plus a pre-committed seeded retrospective acceptance sample drawn by sha256(seed + ':' + change_id) taking the first ${s.n} of ${s.pool_size} Tier-0 changes, reporting the achieved one-sided upper escape-rate bound (with ${confPct}% confidence, ≤ ${boundPct}). Tier 1 and Tier 2 changes receive human review; any change touching a sensitive path, a self-protected path, a failing/missing required check, or an unreviewed post-approval delta is forced to Tier 2${s.clamped ? `; the sample is clamped below the unclamped required n=${s.required_n_unclamped}` : ''}.`,
      covered_changes: total,
      tier_breakdown: tierBreakdown,
      sample_covered: s.n,
      artifacts: artifacts.slice(),
      gaps: gaps.slice()
    }
  ];
}

/* ------------------------------------------------------------------ */
/* Ledger (hash-chained JSONL records)                                 */
/* ------------------------------------------------------------------ */

export function ledgerRecordBase(changeRecord, report, extra) {
  return {
    change_id: changeRecord.id,
    tier: changeRecord.tier,
    blocked: changeRecord.blocked,
    reasons: changeRecord.reasons.map((r) => r.code),
    sampled: changeRecord.sampled,
    evidence_hash: changeRecord.evidence_hash,
    policy_digest: report.policy.digest,
    policy_version: report.policy.version,
    window: { from: report.window.from, to: report.window.to },
    seed: report.sampling.seed,
    seed_commit: report.sampling.seed_commit,
    ...(extra || {})
  };
}

export function buildLedgerRecords(report, existingRecords, startOverride) {
  const base = Array.isArray(existingRecords) ? existingRecords.slice() : [];
  let prevHash = base.length ? base[base.length - 1].record_hash : GENESIS_HASH;
  let index = base.length ? base[base.length - 1].index + 1 : 0;
  const appended = [];
  for (const c of report.changes) {
    const payload = ledgerRecordBase(c, report, { index });
    payload.prev_hash = prevHash;
    const recordHash = sha256Hex(canonicalJson(payload));
    const record = { ...payload, record_hash: recordHash };
    appended.push(record);
    prevHash = recordHash;
    index += 1;
  }
  const records = base.concat(appended);
  const head = records.length ? records[records.length - 1].record_hash : GENESIS_HASH;
  return { records, appended, ledger_head: head };
}

export function ledgerToJsonl(records) {
  return records.map((r) => canonicalJson(r)).join('\n') + (records.length ? '\n' : '');
}

export function parseLedgerJsonl(text) {
  const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim().length > 0);
  const records = [];
  const errors = [];
  lines.forEach((line, i) => {
    try {
      records.push(JSON.parse(line));
    } catch (e) {
      errors.push({ line: i + 1, detail: 'invalid JSON: ' + e.message });
    }
  });
  return { records, errors };
}

export function verifyLedger({ records, policy = null, changesDoc = null, seedCommitOverride = null, seedCommitTimes = null }) {
  const recs = Array.isArray(records) ? records : [];
  let prev = GENESIS_HASH;
  let valid = 0;
  let firstBreak = null;
  for (let i = 0; i < recs.length; i++) {
    const rec = recs[i];
    if (!rec || typeof rec !== 'object') {
      firstBreak = { index: i, code: 'LEDGER_RECORD_MALFORMED', detail: 'record is not an object', prev_hash_intact_up_to: valid - 1 };
      break;
    }
    if (rec.index !== i) {
      firstBreak = { index: i, code: 'LEDGER_INDEX_MISMATCH', detail: `record index ${safeJson(rec.index)} does not equal position ${i}`, prev_hash_intact_up_to: valid - 1 };
      break;
    }
    if (rec.prev_hash !== prev) {
      firstBreak = { index: i, code: 'LEDGER_PREV_HASH_MISMATCH', detail: `record prev_hash does not equal previous record_hash`, prev_hash_intact_up_to: valid - 1 };
      break;
    }
    const { record_hash: storedHash, ...rest } = rec;
    const expected = sha256Hex(canonicalJson(rest));
    if (storedHash !== expected) {
      firstBreak = { index: i, code: 'LEDGER_RECORD_HASH_MISMATCH', detail: `record_hash mismatch at index ${i}: stored ${String(storedHash).slice(0, 12)}… != recomputed ${expected.slice(0, 12)}…`, prev_hash_intact_up_to: valid - 1 };
      break;
    }
    prev = storedHash;
    valid += 1;
  }
  const tampered = valid < recs.length;
  const lastRecord = recs.length ? recs[recs.length - 1] : null;
  const ledgerHead = lastRecord && typeof lastRecord.record_hash === 'string' ? lastRecord.record_hash : (recs.length ? null : GENESIS_HASH);

  let policyInfo = null;
  let gaps = [];
  if (tampered) {
    gaps.push({ code: 'LEDGER_TAMPERED', severity: 'blocking', detail: firstBreak ? firstBreak.detail : 'ledger chain does not verify' });
  }

  let recordedDigest = null;
  for (const r of recs) { if (r && typeof r.policy_digest === 'string') { recordedDigest = r.policy_digest; break; } }
  if (policy) {
    const providedDigest = policyDigest(policy);
    const match = recordedDigest != null && recordedDigest === providedDigest;
    policyInfo = { recorded_digest: recordedDigest, provided_digest: providedDigest, match };
    if (!match) {
      gaps.push({ code: 'POLICY_DIGEST_MISMATCH', severity: 'blocking', detail: `ledger was produced under policy digest ${recordedDigest ? recordedDigest.slice(0, 12) + '…' : '(none)'} but the supplied policy hashes to ${providedDigest.slice(0, 12)}…` });
    }
  } else {
    policyInfo = { recorded_digest: recordedDigest, provided_digest: null, match: null };
  }

  let replay = null;
  if (policy && changesDoc) {
    const report = buildReport({ changesDoc, policy, seedCommitOverride, seedCommitTimes });
    const replayedById = new Map(report.changes.map((c) => [c.id, c]));
    const mismatches = [];
    let matches = 0;
    for (const r of recs) {
      const replayed = replayedById.get(r.change_id);
      if (!replayed) {
        mismatches.push({ id: r.change_id, recorded_tier: r.tier, replayed_tier: null, reason: 'change not present in supplied changes file' });
      } else if (replayed.tier !== r.tier || Boolean(replayed.blocked) !== Boolean(r.blocked)) {
        mismatches.push({ id: r.change_id, recorded_tier: r.tier, replayed_tier: replayed.tier, recorded_blocked: Boolean(r.blocked), replayed_blocked: Boolean(replayed.blocked) });
      } else {
        matches += 1;
      }
    }
    replay = { matches, mismatches, replayed_histogram: report.tier_histogram };
  } else if (changesDoc && !policy) {
    replay = { matches: 0, mismatches: [], note: 'policy not supplied; classification replay skipped' };
  }

  const ok = !tampered && gaps.length === 0 && (!replay || replay.mismatches.length === 0);
  if (replay && replay.mismatches.length > 0 && policyInfo && policyInfo.match) {
    gaps.push({ code: 'CLASSIFICATION_NOT_REPRODUCIBLE', severity: 'blocking', detail: `${replay.mismatches.length} recorded tier(s) do not reproduce under the supplied policy` });
  }
  return {
    schema: VERIFY_SCHEMA,
    ok,
    records: recs.length,
    valid_records: valid,
    first_break: firstBreak,
    ledger_head: ledgerHead,
    policy: policyInfo,
    replayed: replay,
    gaps
  };
}

/* ------------------------------------------------------------------ */
/* Report builder                                                      */
/* ------------------------------------------------------------------ */

function changeEvidenceHash(changeRecord, policyDigestValue, window) {
  return sha256Hex(canonicalJson({
    id: changeRecord.id,
    tier: changeRecord.tier,
    blocked: changeRecord.blocked,
    reasons: changeRecord.reasons.map((r) => r.code),
    policy_digest: policyDigestValue,
    window: { from: window.from ?? null, to: window.to ?? null }
  }));
}

export function buildReport({ changesDoc, policy: rawPolicy, outcomes = null, seedCommitOverride = null, seedCommitTimes = null, now = null }) {
  const rawPolicyObj = rawPolicy && typeof rawPolicy === 'object' ? rawPolicy : {};
  const policy = normalisePolicy(rawPolicyObj);
  const digest = policyDigest(rawPolicyObj);
  const doc = Array.isArray(changesDoc) ? { changes: changesDoc } : (changesDoc && typeof changesDoc === 'object' ? changesDoc : {});
  const rawChanges = Array.isArray(doc.changes) ? doc.changes.slice() : [];
  const winRaw = doc.window && typeof doc.window === 'object' ? doc.window : {};
  const window = {
    from: typeof winRaw.from === 'string' ? winRaw.from : null,
    to: typeof winRaw.to === 'string' ? winRaw.to : null
  };
  const reviewTime = doc.review_time && typeof doc.review_time === 'object' ? doc.review_time : {};
  const medianStandard = isFiniteNumber(reviewTime.median_review_minutes_standard) ? reviewTime.median_review_minutes_standard : 45;
  const medianTier2 = isFiniteNumber(reviewTime.median_review_minutes_tier2) ? reviewTime.median_review_minutes_tier2 : 120;
  const auditPerChange = isFiniteNumber(reviewTime.sample_audit_minutes) ? reviewTime.sample_audit_minutes : 45;

  // Deterministic order for creep: chronological, id tie-break.
  const entryByIndex = rawChanges.map((change, i) => {
    const id = changeIdOf(change, i);
    const analysis = analyseChangeShape(change || {}, policy);
    const mergedAt = changeMergedAt(change);
    const ms = mergedAt ? Date.parse(mergedAt) : NaN;
    return {
      change,
      id,
      index: i,
      analysis,
      state: changeState(change),
      mergedAt,
      mergedMs: Number.isFinite(ms) ? ms : (window.to && Number.isFinite(Date.parse(window.to)) ? Date.parse(window.to) : 0)
    };
  });

  const creepInput = entryByIndex.map((e) => ({
    id: e.id,
    mergedMs: e.mergedMs,
    effectiveLines: e.analysis.effectiveLines,
    areas: e.analysis.areas,
    state: e.state
  }));
  const creepHits = computeAreaCreep(creepInput, policy);

  const classified = entryByIndex.map((e) => classifyOne(e.change, e.id, e.analysis, policy, creepHits));

  // Origin aggregate (never per change, never per person).
  const originTotals = { human: 0, agent: 0, other: 0 };
  for (const e of entryByIndex) {
    const o = e.change && typeof e.change.origin === 'string' ? e.change.origin.toLowerCase() : '';
    if (o === 'human') originTotals.human += 1;
    else if (o === 'agent') originTotals.agent += 1;
    else originTotals.other += 1;
  }

  // Sampling inputs.
  const seedCommit = (typeof seedCommitOverride === 'string' && seedCommitOverride.trim())
    ? seedCommitOverride.trim()
    : policy.sampling.seed_commit;
  const seedCommitTime = lookupSeedCommitTime(seedCommit, doc, seedCommitTimes);
  let seedCommitted = false;
  let seedGapDetail = null;
  if (!seedCommit) {
    seedGapDetail = 'no seed_commit supplied in policy.sampling.seed_commit or --seed-commit; the draw is not pre-committed';
  } else if (!seedCommitTime || !Number.isFinite(Date.parse(seedCommitTime))) {
    seedGapDetail = `seed commit ${seedCommit} has no verifiable committer timestamp; provide it via changes.seed_commits, git, or --seed-commit`;
  } else if (!window.to || !Number.isFinite(Date.parse(window.to))) {
    seedGapDetail = `window.to is missing or not a valid ISO-8601 timestamp; cannot prove seed commit ${seedCommit} existed before the window closed`;
  } else if (Date.parse(seedCommitTime) > Date.parse(window.to)) {
    seedGapDetail = `seed commit ${seedCommit} was committed at ${seedCommitTime}, after window.to ${window.to}; the draw was not pre-committed`;
  } else {
    seedCommitted = true;
  }

  const seed = computeSeed(digest, window, seedCommit);

  const gaps = [];
  const policyWarnings = policy.warnings.map((w) => ({ code: w.code, severity: 'info', detail: w.detail }));
  if (!seedCommitted) {
    gaps.push({ code: 'SEED_NOT_PRECOMMITTED', severity: 'blocking', detail: seedGapDetail });
  }

  // Sample eligibility per change.
  const changesOut = [];
  const pool = [];
  for (const c of classified) {
    const a = c.analysis;
    const eligible = !c.blocked && c.tier === 0 && !c.drift.fired && c.state !== 'open';
    let why;
    if (c.blocked) why = 'blocked: a required check failed';
    else if (c.drift.fired) why = 'excluded permanently: drift.unreviewed_delta_lines > 0 forced Tier 2';
    else if (c.tier !== 0) why = `tier ${c.tier} requires human review`;
    else if (c.state === 'open') why = 'not merged yet';
    else why = 'auto-merged Tier-0 change: included in the seeded acceptance-sample pool';

    const rec = {
      id: c.id,
      tier: c.tier,
      blocked: c.blocked,
      reasons: c.reasons,
      sampled: false,
      evidence_hash: '',
      state: c.state,
      merged_at: changeMergedAt(c.change ?? null),
      files_count: a.fileCount,
      effective_lines: a.effectiveLines,
      docs_lines: a.docsLines,
      generated_lines_excluded: a.generatedLines,
      total_lines: a.totalLines,
      binary_files: a.binaryFiles,
      areas: a.areas,
      docs_only: a.docsOnly,
      dependents_count: isFiniteNumber(c.change && c.change.dependents_count) ? Math.floor(c.change.dependents_count) : 0,
      checks: c.checks.required,
      drift: c.drift.present ? { unreviewed_delta_lines: c.drift.unreviewed_delta_lines, audit_ref: c.drift.audit_ref } : null,
      sample_eligibility: { eligible, why }
    };
    rec.evidence_hash = changeEvidenceHash(rec, digest, window);
    changesOut.push(rec);
    if (eligible) pool.push(rec.id);
    if (c.blocked) gaps.push({ code: 'FAILING_CHECK', severity: 'blocking', detail: `${c.id}: ${c.reasons.filter((r) => r.code === REASON.FAILING_CHECK).map((r) => r.detail).join('; ')}`, change: c.id });
    if (c.checks.missing.length) gaps.push({ code: 'MISSING_REQUIRED_CHECK', severity: 'warning', detail: `${c.id}: required check(s) ${c.checks.missing.map((m) => m.name).join(', ')} not successful; tier elevated`, change: c.id });
    if (c.drift.fired) gaps.push({ code: 'DRIFT_UNREVIEWED_DELTA', severity: 'warning', detail: `${c.id}: drift.unreviewed_delta_lines=${c.drift.unreviewed_delta_lines} (audit_ref: ${c.drift.audit_ref == null ? 'not supplied' : c.drift.audit_ref}) forced Tier 2 and sample exclusion`, change: c.id });
  }
  changesOut.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  // Sampling calculation.
  const conf = policy.sampling.confidence;
  const tol = policy.sampling.tolerable_escape_rate;
  const requiredN = requiredSampleSize(conf, tol);
  const requiredNRounded = Number.isFinite(requiredN) ? requiredN : null;
  const poolSize = pool.length;
  const n = sampleSizeClamp(requiredN, poolSize, policy.sampling.min_per_period, policy.sampling.max_per_period);
  const clamped = n !== requiredN;
  const achieved = zeroDefectUpperBound(n, conf);
  const drawn = drawSample(pool, seed, n);
  const sampledSet = new Set(drawn.ordered);
  const rankById = new Map(drawn.ranked.map((r) => [r.id, r.rank]));
  for (const rec of changesOut) {
    rec.sampled = sampledSet.has(rec.id);
    if (rec.sampled) rec.sample_rank = rankById.get(rec.id);
  }

  const priorAudit = evaluatePriorAudit(outcomes, policy);

  let samplingStatus;
  if (poolSize === 0) samplingStatus = 'empty';
  else if (achieved > tol + 1e-12 || (priorAudit && priorAudit.status === 'underpowered')) samplingStatus = 'underpowered';
  else samplingStatus = 'powered';

  if (priorAudit && priorAudit.status === 'underpowered') {
    const rec = priorAudit.recommendation;
    gaps.push({
      code: 'RECOMMEND_TIGHTEN',
      severity: 'warning',
      detail: `Prior-period audit ${priorAudit.period ? '(' + priorAudit.period + ') ' : ''}observed ${priorAudit.escapes} escape(s) in ${priorAudit.audited} sampled change(s): one-sided ${Math.round(priorAudit.confidence * 100)}% upper bound ${pct1(priorAudit.one_sided_upper_bound)} > tolerable ${pct1(priorAudit.tolerable_escape_rate)}. ${rec.note}.`,
      recommendation: {
        min_sample_size: rec.min_sample_size,
        tier0_max_lines_current: rec.tier0_max_lines_current,
        tier0_max_lines_suggestion: rec.tier0_max_lines_suggestion,
        observed_escapes: priorAudit.escapes,
        observed_audited: priorAudit.audited,
        observed_upper_bound: priorAudit.one_sided_upper_bound
      }
    });
  }

  gaps.sort((a, b) => {
    if (a.code !== b.code) return a.code < b.code ? -1 : 1;
    const ac = a.change || '';
    const bc = b.change || '';
    if (ac !== bc) return ac < bc ? -1 : 1;
    return a.detail < b.detail ? -1 : a.detail > b.detail ? 1 : 0;
  });

  const tierHistogram = { '0': 0, '1': 0, '2': 0 };
  for (const rec of changesOut) tierHistogram[String(rec.tier)] += 1;

  const blockedIds = changesOut.filter((c) => c.blocked).map((c) => c.id).sort();
  const tier0Count = tierHistogram['0'];
  const reviewMinutesAvoided = tier0Count * medianStandard;
  const sampleAuditMinutes = n * auditPerChange;
  const netMinutes = reviewMinutesAvoided - sampleAuditMinutes;

  const notes = [];
  if (rawChanges.length === 0) notes.push('no changes in window');
  if (poolSize === 0 && rawChanges.length > 0) notes.push('no Tier-0 changes in the sample pool');

  const sampling = {
    confidence: conf,
    tolerable_escape_rate: tol,
    required_n_unclamped: requiredNRounded,
    n,
    clamped,
    achieved_upper_bound: round4(achieved),
    seed,
    seed_commit: seedCommit,
    seed_committed: seedCommitted,
    seed_commit_time: seedCommitTime || null,
    pool_size: poolSize,
    min_per_period: policy.sampling.min_per_period,
    max_per_period: policy.sampling.max_per_period,
    sample: drawn.ordered,
    sampling_status: samplingStatus,
    prior_audit: priorAudit
  };
  sampling.control_confidence_statement = buildControlStatement(sampling);

  const report = {
    schema: REPORT_SCHEMA,
    policy: { version: policy.version, digest },
    window: { from: window.from, to: window.to, changes: rawChanges.length },
    tier_histogram: tierHistogram,
    blocked: blockedIds,
    gaps,
    policy_warnings: policyWarnings,
    notes,
    sampling,
    control_confidence_statement: sampling.control_confidence_statement,
    constraint_impact: {
      median_review_minutes_standard: medianStandard,
      median_review_minutes_tier2: medianTier2,
      tier0_auto_merged: tier0Count,
      tier1_human_review: tierHistogram['1'],
      tier2_human_review: tierHistogram['2'],
      review_minutes_avoided: reviewMinutesAvoided,
      sample_audit_minutes_per_change: auditPerChange,
      sample_audit_minutes: sampleAuditMinutes,
      net_constraint_minutes_returned: netMinutes,
      net_constraint_hours_returned: round4(netMinutes / 60),
      tier2_review_minutes_required: tierHistogram['2'] * medianTier2
    },
    origin_totals: originTotals,
    changes: changesOut,
    ledger_head: GENESIS_HASH,
    ledger_records: null
  };

  report.evidence_map = buildEvidenceMap(report, policy);

  const ledger = buildLedgerRecords(report);
  report.ledger_head = ledger.ledger_head;
  report.ledger_records = ledger.appended;

  // The canonical report payload excludes the bulky ledger_records array.
  return canonicalizePublicReport(report);
}

function canonicalizePublicReport(report) {
  // Round floats for stable, byte-identical output; strip undefined.
  const clone = { ...report };
  delete clone.ledger_records;
  return canonicalize(clone);
}

export function ledgerRecordsFromReport(report) {
  // Rebuild the deterministic ledger records from a (canonical) report.
  const rebuilt = [];
  let prev = GENESIS_HASH;
  let index = 0;
  for (const c of report.changes) {
    const payload = {
      change_id: c.id,
      tier: c.tier,
      blocked: c.blocked,
      reasons: c.reasons.map((r) => r.code),
      sampled: c.sampled,
      evidence_hash: c.evidence_hash,
      policy_digest: report.policy.digest,
      policy_version: report.policy.version,
      window: { from: report.window.from, to: report.window.to },
      seed: report.sampling.seed,
      seed_commit: report.sampling.seed_commit,
      index,
      prev_hash: prev
    };
    const recordHash = sha256Hex(canonicalJson(payload));
    rebuilt.push({ ...payload, record_hash: recordHash });
    prev = recordHash;
    index += 1;
  }
  return rebuilt;
}

/* ------------------------------------------------------------------ */
/* Explain (ordered rule chain for one change)                         */
/* ------------------------------------------------------------------ */

export function explainChange({ changesDoc, policy: rawPolicy, changeId, outcomes = null, seedCommitOverride = null, seedCommitTimes = null }) {
  const rawPolicyObj = rawPolicy && typeof rawPolicy === 'object' ? rawPolicy : {};
  const policy = normalisePolicy(rawPolicyObj);
  const doc = Array.isArray(changesDoc) ? { changes: changesDoc } : (changesDoc || {});
  const rawChanges = Array.isArray(doc.changes) ? doc.changes : [];
  const report = buildReport({ changesDoc: doc, policy: rawPolicyObj, outcomes, seedCommitOverride, seedCommitTimes });
  const entryByIndex = rawChanges.map((change, i) => {
    const id = changeIdOf(change, i);
    const analysis = analyseChangeShape(change || {}, policy);
    const mergedAt = changeMergedAt(change);
    const ms = mergedAt ? Date.parse(mergedAt) : NaN;
    const windowTo = doc.window && typeof doc.window.to === 'string' ? doc.window.to : null;
    return {
      change,
      id,
      index: i,
      analysis,
      state: changeState(change),
      mergedAt,
      mergedMs: Number.isFinite(ms) ? ms : (windowTo && Number.isFinite(Date.parse(windowTo)) ? Date.parse(windowTo) : 0)
    };
  });
  const target = entryByIndex.find((e) => e.id === String(changeId));
  if (!target) return null;
  const creepHits = computeAreaCreep(entryByIndex.map((e) => ({ id: e.id, mergedMs: e.mergedMs, effectiveLines: e.analysis.effectiveLines, areas: e.analysis.areas, state: e.state })), policy);
  const c = classifyOne(target.change, target.id, target.analysis, policy, creepHits);
  const rec = report.changes.find((r) => r.id === target.id);
  const rank = report.sampling.sample.indexOf(target.id);
  return {
    schema: EXPLAIN_SCHEMA,
    change_id: target.id,
    tier: c.tier,
    blocked: c.blocked,
    sampled: Boolean(rec && rec.sampled),
    sample_rank: rank === -1 ? null : rank + 1,
    sample_pool_size: report.sampling.pool_size,
    n: report.sampling.n,
    eligibility: rec ? rec.sample_eligibility : null,
    reason_chain: c.steps.map((s) => ({
      step: s.step,
      rule: s.rule,
      fired: s.fired,
      code: s.code,
      detail: s.detail,
      evidence: s.evidence
    })),
    reasons: c.reasons,
    files: target.analysis.files.map((f) => ({
      path: f.path,
      category: f.category,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      lines: f.lines,
      counted_as_effective: f.counted_as_effective,
      owner_area: f.owner_area
    })),
    checks: c.checks,
    drift: c.drift,
    rule_order: RULE_ORDER.slice(),
    policy: report.policy,
    seed: report.sampling.seed,
    seed_commit: report.sampling.seed_commit,
    seed_committed: report.sampling.seed_committed
  };
}

/* ------------------------------------------------------------------ */
/* Text + Markdown formatters                                          */
/* ------------------------------------------------------------------ */

function dateOnly(iso) {
  if (typeof iso !== 'string' || !iso) return 'unknown';
  return iso.slice(0, 10);
}

export function formatText(report) {
  const h = report.tier_histogram;
  const s = report.sampling;
  const ci = report.constraint_impact;
  const lines = [];
  lines.push(`GATE STRATIFIER — window ${dateOnly(report.window.from)}..${dateOnly(report.window.to)}, ${report.window.changes} changes`);
  lines.push(`Tier 2 (human, 2 reviewers): ${h['2']}   Tier 1 (domain reviewer): ${h['1']}   Tier 0 (automated + sample): ${h['0']}`);
  const seedShort = String(s.seed || '').slice(0, 8);
  const commitShort = s.seed_commit ? String(s.seed_commit).slice(0, 8) : 'none';
  const commitLabel = s.seed_committed ? `committed at ${commitShort}` : 'UNCOMMITTED';
  const reqLabel = s.required_n_unclamped == null ? 'unbounded' : s.required_n_unclamped;
  if (s.clamped) {
    lines.push(`Sampling: required n=${reqLabel} -> clamped to ${s.n} of ${s.pool_size} Tier-0 changes (seed ${seedShort}…, ${commitLabel})`);
  } else {
    lines.push(`Sampling: required n=${reqLabel} -> sampled ${s.n} of ${s.pool_size} Tier-0 changes (seed ${seedShort}…, ${commitLabel})`);
  }
  lines.push(`CONTROL: ${s.control_confidence_statement}`);
  lines.push(`Constraint impact: ${ci.review_minutes_avoided} review-minutes avoided on Tier 0, ${ci.sample_audit_minutes} spent auditing the sample, net ${ci.net_constraint_minutes_returned} minutes (${ci.net_constraint_hours_returned} h) returned to the constraint.`);
  const blocking = report.gaps.filter((g) => g.severity === 'blocking').length;
  const warnings = report.gaps.filter((g) => g.severity !== 'blocking').length;
  lines.push(`Gaps: ${blocking} blocking, ${warnings} advisory${report.policy_warnings.length ? `, ${report.policy_warnings.length} policy warning(s)` : ''}`);
  for (const g of report.gaps) lines.push(`  - [${g.severity}] ${g.code}: ${g.detail}`);
  for (const n of report.notes) lines.push(`Note: ${n}`);
  if (report.blocked.length) lines.push(`Blocked: ${report.blocked.join(', ')}`);
  lines.push(`Sample (seed order): ${s.sample.length ? s.sample.join(', ') : '(none)'}`);
  return lines.join('\n') + '\n';
}

export function formatMarkdown(report) {
  const h = report.tier_histogram;
  const s = report.sampling;
  const ci = report.constraint_impact;
  const lines = [];
  lines.push('# Gate Stratifier — Audit Memo');
  lines.push('');
  lines.push(`- **Schema:** ${report.schema}`);
  lines.push(`- **Policy:** ${report.policy.version} (sha256 \`${report.policy.digest}\`)`);
  lines.push(`- **Window:** ${report.window.from} .. ${report.window.to} (${report.window.changes} changes)`);
  lines.push(`- **Seed:** \`${s.seed}\` (seed_commit \`${s.seed_commit || 'none'}\`, committed: ${s.seed_committed ? 'yes' : 'NO — not audit-ready'})`);
  lines.push('');
  lines.push('## Control-confidence statement');
  lines.push('');
  lines.push(`> ${s.control_confidence_statement}`);
  lines.push('');
  lines.push('## Tiering');
  lines.push('');
  lines.push('| Tier | Lane | Changes |');
  lines.push('| --- | --- | --- |');
  lines.push(`| Tier 2 | Human escalation, 2 reviewers | ${h['2']} |`);
  lines.push(`| Tier 1 | Single domain reviewer | ${h['1']} |`);
  lines.push(`| Tier 0 | Automated checks + seeded acceptance sample | ${h['0']} |`);
  lines.push('');
  lines.push('## Sampling');
  lines.push('');
  lines.push(`- Required sample size before clamping: ${s.required_n_unclamped == null ? 'unbounded' : s.required_n_unclamped}`);
  lines.push(`- Sample actually drawn: n=${s.n} of pool ${s.pool_size} (clamped: ${s.clamped ? 'yes' : 'no'})`);
  lines.push(`- Achieved one-sided upper bound: ${(s.achieved_upper_bound * 100).toFixed(1)}% at ${Math.round(s.confidence * 100)}% confidence (tolerable: ${(s.tolerable_escape_rate * 100).toFixed(1)}%)`);
  lines.push(`- Status: ${s.sampling_status}`);
  lines.push('');
  lines.push(`### Sample — n=${s.n} (seed order; sorted by sha256(seed + ':' + change_id))`);
  lines.push('');
  if (s.sample.length === 0) lines.push('_No Tier-0 changes sampled._');
  else for (const id of s.sample) lines.push(`- ${id}`);
  lines.push('');
  lines.push('## Constraint impact');
  lines.push('');
  lines.push(`- Tier-0 review minutes avoided: ${ci.review_minutes_avoided} (${ci.tier0_auto_merged} changes × ${ci.median_review_minutes_standard} min)`);
  lines.push(`- Sample audit minutes spent: ${ci.sample_audit_minutes} (${s.n} × ${ci.sample_audit_minutes_per_change} min)`);
  lines.push(`- Net constraint minutes returned: ${ci.net_constraint_minutes_returned} (${ci.net_constraint_hours_returned} h)`);
  lines.push('');
  lines.push('## Evidence map');
  lines.push('');
  lines.push('| Framework | Control | Covered changes | Claim |');
  lines.push('| --- | --- | --- | --- |');
  for (const e of report.evidence_map) lines.push(`| ${e.framework} | ${e.control} | ${e.covered_changes} | ${e.claim.replace(/\|/g, '\\|')} |`);
  lines.push('');
  lines.push('### Evidence gaps');
  lines.push('');
  const eg = report.evidence_map[0] ? report.evidence_map[0].gaps : [];
  if (eg.length === 0) lines.push('- none');
  else for (const g of eg) lines.push(`- ${g}`);
  lines.push('');
  lines.push('## Gaps');
  lines.push('');
  if (report.gaps.length === 0) lines.push('- none');
  else for (const g of report.gaps) lines.push(`- [${g.severity}] **${g.code}** — ${g.detail}`);
  lines.push('');
  lines.push(`Ledger head: \`${report.ledger_head}\``);
  return lines.join('\n') + '\n';
}

export function formatExplainText(ex) {
  const lines = [];
  lines.push(`EXPLAIN ${ex.change_id} — Tier ${ex.tier}${ex.blocked ? ' (BLOCKED)' : ''}${ex.sampled ? ` — sampled (rank ${ex.sample_rank} of n=${ex.n})` : ' — not sampled'}`);
  lines.push(`Eligibility: ${ex.eligibility ? (ex.eligibility.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE') + ' — ' + ex.eligibility.why : 'n/a'}`);
  lines.push('Rule chain (evaluated in deterministic order):');
  for (const s of ex.reason_chain) {
    lines.push(`  ${s.step}. ${s.rule}${s.fired ? ' [FIRED' + (s.code ? ' ' + s.code : '') + ']' : ' [no]'} — ${s.detail}`);
  }
  lines.push('Reasons that fixed the tier:');
  if (ex.reasons.length === 0) lines.push('  (none — no threshold or rule fired; default Tier 0)');
  else for (const r of ex.reasons) lines.push(`  - ${r.code}: ${r.detail}`);
  lines.push('Files:');
  for (const f of ex.files) lines.push(`  - ${f.path} [${f.category}${f.counted_as_effective ? ', effective' : ', excluded from effective lines'}] +${f.additions}/-${f.deletions} (${f.status})`);
  lines.push(`Checks: ${ex.checks.required.map((c) => `${c.name}=${c.status}`).join(', ') || '(none required)'}`);
  if (ex.drift && ex.drift.present) lines.push(`Drift: unreviewed_delta_lines=${ex.drift.unreviewed_delta_lines} audit_ref=${ex.drift.audit_ref == null ? 'none' : ex.drift.audit_ref}`);
  return lines.join('\n') + '\n';
}

/* ------------------------------------------------------------------ */
/* Operating-characteristic helper                                     */
/* ------------------------------------------------------------------ */

export function detectionProbability(n, p) {
  if (!isFiniteNumber(n) || n <= 0) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return 1 - Math.pow(1 - p, n);
}
