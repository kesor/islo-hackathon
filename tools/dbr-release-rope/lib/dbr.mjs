/**
 * dbr-release-rope — pure decision library.
 *
 * Drum-Buffer-Rope applied to the repository's real constraint: the human
 * review-to-merge station. Nothing in this module touches the filesystem, the
 * network, `Date.now()` (except the documented last-resort fallback) or any
 * person's identity. Same inputs => byte-identical output.
 *
 * Mechanism (see README for the CRT mapping):
 *   drum   = measured merges/day of the review-to-merge constraint
 *   buffer = open work in front of the constraint, expressed in drum beats -> days
 *   freeze = immediately park the bottom quartile of in-flight streams by FPI
 *   rope   = cap in-flight streams at floor(drum * targetFlowDays); issue start permits
 */

const DAY_MS = 86400000;
const HOUR_MS = 3600000;

/** Exact key names that carry a person's identity and are stripped at parse time. */
const IDENTITY_KEYS = new Set([
  'author', 'authors', 'authorLogin', 'login', 'actor', 'user', 'username', 'by',
  'reviewer', 'reviewers', 'committer', 'assignee', 'assignees', 'mergedBy', 'createdBy',
  'avatarUrl', 'email',
]);

const CI_GREEN = new Set(['success', 'green', 'passed', 'passing', 'ok']);
const CI_PENDING = new Set(['pending', 'queued', 'in_progress', 'waiting']);

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
    this.code = 2;
  }
}

export class EmptyInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EmptyInputError';
    this.code = 3;
  }
}

export const DEFAULT_CONFIG = Object.freeze({
  freezeFraction: 0.25,
  targetFlowDays: 5,
  bufferMultiplier: 2.0,
  drumWindowDays: 28,
  waitGrowthThreshold: 0.25,
  streamEscalationThreshold: 0.5,
  sliceCeilingMultiple: 1.5,
  readyLabel: 'queue:ready',
  minConfidenceMerges: 8,
  weights: Object.freeze({
    finishDistance: 0.35,
    agePressure: 0.15,
    blockingImpact: 0.20,
    valueLink: 0.15,
    batchCreep: 0.075,
    wipDrag: 0.075,
  }),
});

/* ------------------------------------------------------------------ utils */

const num = (v, fallback = 0) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? n : fallback;
};

const numOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? n : null;
};

const toTime = (v) => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return null;
    // Heuristic: seconds-since-epoch exports are ~1e9, ms are ~1e12.
    return v < 1e11 ? Math.round(v * 1000) : Math.round(v);
  }
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t : null;
};

const iso = (ms) => (ms === null || ms === undefined ? null : new Date(ms).toISOString());

/**
 * Snap a float to 12 significant decimals. Keeps JSON tidy and byte-identical
 * across runs while staying far inside the 1e-9 tolerances the maths needs.
 */
const clean = (v) => (v === null || v === undefined || !Number.isFinite(v) ? v : Math.round(v * 1e12) / 1e12);
const round = (v, digits = 12) => {
  if (v === null || v === undefined || !Number.isFinite(v)) return v;
  const f = 10 ** digits;
  return Math.round(v * f) / f;
};

const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Linear-interpolated quantile over an ascending numeric array. */
export function quantile(sortedAsc, p) {
  if (!sortedAsc.length) return null;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = p * (sortedAsc.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

export const median = (values) => {
  const s = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  return quantile(s, 0.5);
};

export const p75 = (values) => {
  const s = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  return quantile(s, 0.75);
};

const mean = (values) => {
  const s = values.filter((v) => Number.isFinite(v));
  if (!s.length) return null;
  return s.reduce((a, b) => a + b, 0) / s.length;
};

/* ------------------------------------------------------- identity barrier */

/**
 * Deep-copy a value dropping every key that could name a person. This runs on
 * raw input before any other processing, so downstream code never even sees
 * an `author` or `login` field.
 */
export function stripIdentity(value) {
  if (Array.isArray(value)) return value.map(stripIdentity);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (IDENTITY_KEYS.has(k)) continue;
      out[k] = stripIdentity(v);
    }
    return out;
  }
  return value;
}

/* ------------------------------------------------------------- PR parsing */

const normLabel = (l) => (typeof l === 'string' ? l : l && typeof l === 'object' ? String(l.name ?? '') : '');

function normTimeline(raw) {
  if (!Array.isArray(raw)) return [];
  const events = [];
  raw.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const at = toTime(e.at ?? e.createdAt ?? e.date);
    if (at == null) return;
    events.push({
      order: i,
      type: String(e.type ?? '').toLowerCase(),
      at,
      additions: numOrNull(e.additions),
      state: e.state ? String(e.state).toUpperCase() : null,
      conclusion: e.conclusion ? String(e.conclusion).toLowerCase() : null,
    });
  });
  events.sort((a, b) => a.at - b.at || a.order - b.order);
  return events.map(({ order, ...rest }) => rest);
}

/**
 * Normalise a `gh pr list --json` style export into the shape the analysis
 * uses. Identity fields are dropped here (via stripIdentity) and never stored.
 * Malformed records become warnings, never NaN.
 */
export function parsePrExport(rawPrs, { warnings = [] } = {}) {
  if (!Array.isArray(rawPrs)) {
    throw new UsageError('PR export must be a JSON array of pull request records');
  }
  const clean = stripIdentity(rawPrs);
  const seen = new Set();
  const prs = [];

  for (const raw of clean) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      warnings.push('skipped a PR record that is not an object');
      continue;
    }
    const number = numOrNull(raw.number);
    if (number === null) {
      warnings.push('skipped a PR record with no numeric number');
      continue;
    }
    if (seen.has(number)) {
      warnings.push(`PR #${number} skipped: duplicate number`);
      continue;
    }
    const state = String(raw.state ?? '').toUpperCase();
    if (!['MERGED', 'OPEN', 'CLOSED'].includes(state)) {
      warnings.push(`PR #${number} skipped: unknown state ${JSON.stringify(raw.state ?? null)}`);
      continue;
    }
    const createdAt = toTime(raw.createdAt);
    if (createdAt === null) {
      warnings.push(`PR #${number} skipped: null or unparseable createdAt`);
      continue;
    }
    const mergedAt = toTime(raw.mergedAt);
    if (state === 'MERGED' && mergedAt === null) {
      warnings.push(`PR #${number} skipped: MERGED with null mergedAt`);
      continue;
    }

    const additions = Math.max(0, num(raw.additions, 0));
    const deletions = Math.max(0, num(raw.deletions, 0));
    const timeline = normTimeline(raw.timeline);

    const pr = {
      number,
      title: String(raw.title ?? `PR #${number}`),
      state,
      isDraft: raw.isDraft === true || String(raw.isDraft).toLowerCase() === 'true',
      createdAt,
      reviewRequestedAt: toTime(raw.reviewRequestedAt),
      firstHumanReviewAt: toTime(raw.firstHumanReviewAt),
      approvedAt: toTime(raw.approvedAt),
      mergedAt: state === 'MERGED' ? mergedAt : null,
      additions,
      deletions,
      changedFiles: Math.max(0, num(raw.changedFiles, 0)),
      labels: Array.isArray(raw.labels) ? raw.labels.map(normLabel).filter(Boolean) : [],
      linkedIssue: normaliseLink(raw.linkedIssue),
      timeline,
    };
    pr.size = additions + deletions;
    pr.sizeClass = sizeClassOf(pr.size);
    pr.reworkRounds = countReworkRounds(timeline);
    pr.ci = latestCi(timeline);
    pr.ciGreen = pr.ci !== null && CI_GREEN.has(pr.ci);
    seen.add(number);
    prs.push(pr);
  }

  prs.sort((a, b) => a.number - b.number);
  return prs;
}

function normaliseLink(li) {
  if (li === null || li === undefined || li === '') return null;
  if (typeof li === 'object') {
    if (li.key) return String(li.key);
    if (li.number !== undefined && li.number !== null) return { number: numOrNull(li.number) };
    return null;
  }
  return String(li);
}

/** small <= 100 changed lines, medium <= 400, large > 400. */
export function sizeClassOf(size) {
  if (size <= 100) return 'small';
  if (size <= 400) return 'medium';
  return 'large';
}

function countReworkRounds(timeline) {
  let rounds = 0;
  for (const e of timeline) {
    if (e.type === 'reviewed' && e.state === 'CHANGES_REQUESTED') rounds += 1;
  }
  return rounds;
}

function latestCi(timeline) {
  for (let i = timeline.length - 1; i >= 0; i -= 1) {
    const e = timeline[i];
    if (e.type !== 'ci') continue;
    const v = (e.conclusion || e.state || '').toLowerCase();
    if (!v) return null;
    if (CI_GREEN.has(v)) return 'success';
    if (CI_PENDING.has(v)) return 'pending';
    return 'failure';
  }
  return null;
}

/* ------------------------------------------------------------ issue parse */

export function parseIssues(rawIssues, { warnings = [] } = {}) {
  if (rawIssues === null || rawIssues === undefined) return [];
  if (!Array.isArray(rawIssues)) {
    throw new UsageError('issues export must be a JSON array of issue records');
  }
  const clean = stripIdentity(rawIssues);
  const out = [];
  const seen = new Set();
  for (const raw of clean) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      warnings.push('skipped an issue record that is not an object');
      continue;
    }
    const number = numOrNull(raw.number);
    if (number === null) {
      warnings.push('skipped an issue record with no numeric number');
      continue;
    }
    if (seen.has(number)) {
      warnings.push(`issue ${number} skipped: duplicate number`);
      continue;
    }
    const key = raw.key ? String(raw.key) : `ISSUE-${number}`;
    const cl = raw.customerLink && typeof raw.customerLink === 'object' ? raw.customerLink : null;
    const hypothesis = cl ? String(cl.hypothesis ?? '').trim() : '';
    const metric = cl ? String(cl.metric ?? '').trim() : '';
    out.push({
      number,
      key,
      title: String(raw.title ?? key),
      state: String(raw.state ?? 'open').toLowerCase() === 'closed' ? 'closed' : 'open',
      labels: Array.isArray(raw.labels) ? raw.labels.map(normLabel).filter(Boolean) : [],
      dependsOn: Array.isArray(raw.dependsOn) ? raw.dependsOn.map((d) => String(d)) : [],
      customerLink: hypothesis || metric ? { hypothesis, metric } : null,
      readySince: toTime(raw.readySince),
      estimatedLines: numOrNull(raw.estimatedLines),
    });
    seen.add(number);
  }
  out.sort((a, b) => cmpStr(a.key, b.key) || a.number - b.number);
  return out;
}

/* ----------------------------------------------------------- config merge */

export function mergeConfig(base = {}, override = {}) {
  const b = base && typeof base === 'object' ? base : {};
  const o = override && typeof override === 'object' ? override : {};
  const pick = (k) => (numOrNull(o[k]) !== null ? numOrNull(o[k]) : numOrNull(b[k]) !== null ? numOrNull(b[k]) : DEFAULT_CONFIG[k]);
  const weights = {};
  for (const k of Object.keys(DEFAULT_CONFIG.weights)) {
    weights[k] = pick2(o.weights, b.weights, k);
  }
  const readyLabel = typeof o.readyLabel === 'string' && o.readyLabel ? o.readyLabel
    : typeof b.readyLabel === 'string' && b.readyLabel ? b.readyLabel
      : DEFAULT_CONFIG.readyLabel;
  return {
    freezeFraction: clamp(pick('freezeFraction'), 0, 0.5),
    targetFlowDays: Math.max(0, pick('targetFlowDays')),
    bufferMultiplier: Math.max(0, pick('bufferMultiplier')),
    drumWindowDays: Math.max(1, pick('drumWindowDays')),
    waitGrowthThreshold: Math.max(0, pick('waitGrowthThreshold')),
    streamEscalationThreshold: Math.max(0, pick('streamEscalationThreshold')),
    sliceCeilingMultiple: Math.max(0, pick('sliceCeilingMultiple')),
    readyLabel,
    minConfidenceMerges: Math.max(1, pick('minConfidenceMerges')),
    weights,
  };
}

function pick2(a, b, k) {
  const av = a && typeof a === 'object' ? numOrNull(a[k]) : null;
  const bv = b && typeof b === 'object' ? numOrNull(b[k]) : null;
  if (av !== null) return av;
  if (bv !== null) return bv;
  return DEFAULT_CONFIG.weights[k];
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ------------------------------------------------------------------- time */

/** Latest timestamp anywhere in the export. */
export function latestTimestamp(prs) {
  let max = null;
  const bump = (t) => { if (t !== null && (max === null || t > max)) max = t; };
  for (const pr of prs) {
    bump(pr.createdAt); bump(pr.reviewRequestedAt); bump(pr.firstHumanReviewAt);
    bump(pr.approvedAt); bump(pr.mergedAt);
    for (const e of pr.timeline) bump(e.at);
  }
  return max;
}

export function earliestTimestamp(prs) {
  let min = null;
  const bump = (t) => { if (t !== null && (min === null || t < min)) min = t; };
  for (const pr of prs) {
    bump(pr.createdAt); bump(pr.reviewRequestedAt); bump(pr.firstHumanReviewAt);
    bump(pr.approvedAt); bump(pr.mergedAt);
    for (const e of pr.timeline) bump(e.at);
  }
  return min;
}

export function resolveNow(prs, nowOverride, warnings = []) {
  const override = toTime(nowOverride);
  if (nowOverride !== undefined && nowOverride !== null && override === null) {
    throw new UsageError(`--now is not a valid ISO timestamp: ${nowOverride}`);
  }
  if (override !== null) return override;
  const derived = latestTimestamp(prs);
  if (derived !== null) return derived;
  warnings.push('no timestamp found anywhere in the export: observation clock fell back to system time, output is not reproducible');
  return Date.now();
}

/* ------------------------------------------------------------------- drum */

/**
 * The constraint's beat, derived from history and never assumed.
 * drumRate = PRs merged in the trailing `drumWindowDays` / observed days.
 */
export function computeDrum(prs, { now, drumWindowDays, minConfidenceMerges }) {
  const windowStart = now - drumWindowDays * DAY_MS;
  const earliest = earliestTimestamp(prs);
  const spanDays = earliest === null ? drumWindowDays : (now - earliest) / DAY_MS;
  const observedDays = spanDays >= drumWindowDays ? drumWindowDays : Math.max(1, spanDays);

  const mergedInWindow = prs.filter(
    (p) => p.state === 'MERGED' && p.mergedAt !== null && p.mergedAt >= windowStart && p.mergedAt <= now,
  );

  const mergeDays = mergedInWindow.map((p) => (p.mergedAt - p.createdAt) / DAY_MS).filter((v) => Number.isFinite(v) && v >= 0);
  const reviewWaits = mergedInWindow
    .filter((p) => p.reviewRequestedAt !== null && p.firstHumanReviewAt !== null)
    .map((p) => Math.max(0, (p.firstHumanReviewAt - p.reviewRequestedAt) / DAY_MS))
    .filter((v) => Number.isFinite(v));

  const mergesInWindow = mergedInWindow.length;
  const mergesPerDay = observedDays > 0 ? mergesInWindow / observedDays : 0;

  const sizeClassRework = { small: null, medium: null, large: null };
  for (const cls of ['small', 'medium', 'large']) {
    const rounds = mergedInWindow.filter((p) => p.sizeClass === cls).map((p) => p.reworkRounds);
    sizeClassRework[cls] = rounds.length ? round(mean(rounds), 12) : null;
  }
  const globalRework = mergedInWindow.length
    ? round(mean(mergedInWindow.map((p) => p.reworkRounds)), 12)
    : 0;

  return {
    mergesPerDay,
    mergesInWindow,
    observedDays: round(observedDays, 12),
    medianMergeDays: median(mergeDays),
    p75ReviewWaitDays: p75(reviewWaits),
    globalReworkRounds: globalRework,
    sizeClassRework,
    medianMergedPrSize: median(mergedInWindow.map((p) => p.size)),
    confidence: mergesInWindow < minConfidenceMerges ? 'low' : 'ok',
    windowStart,
  };
}

export function expectedReworkRounds(sizeClass, drum) {
  const byClass = drum.sizeClassRework ? drum.sizeClassRework[sizeClass] : null;
  if (byClass !== null && byClass !== undefined) return byClass;
  if (drum.globalReworkRounds !== null && drum.globalReworkRounds !== undefined) return drum.globalReworkRounds;
  return 0;
}

const prBeats = (pr, drum) => 1 + expectedReworkRounds(pr.sizeClass, drum);

/* ----------------------------------------------------------------- buffer */

export function computeBuffer(activePrs, drum, { bufferMultiplier }, warnings = []) {
  const inFlightBeats = round(activePrs.reduce((a, pr) => a + prBeats(pr, drum), 0), 12);
  const rate = drum.mergesPerDay;
  const queueDays = rate > 0 ? round(inFlightBeats / rate, 12) : null;

  let targetDays = null;
  const wait = drum.p75ReviewWaitDays !== null ? drum.p75ReviewWaitDays : drum.medianMergeDays;
  if (wait !== null && wait > 0) targetDays = round(bufferMultiplier * wait, 12);

  let ratio = null;
  let status;
  if (queueDays === null) {
    status = 'red';
    warnings.push('drum rate is 0 merges/day: no merge in the trailing window, buffer-queue days cannot be expressed (reported as null)');
  } else if (targetDays === null || targetDays <= 0) {
    status = inFlightBeats > 0 ? 'red' : 'green';
    warnings.push('no review-wait history in the trailing window: buffer target is unavailable (reported as null)');
  } else {
    ratio = queueDays / targetDays;
    status = ratio <= 1.0 ? 'green' : ratio <= 1.5 ? 'amber' : 'red';
  }

  return {
    inFlightBeats,
    queueDays,
    targetDays,
    ratio: ratio === null ? null : round(ratio, 12),
    status,
    inFlightBeatsAfterFreeze: inFlightBeats,
    queueDaysAfterFreeze: queueDays,
  };
}

/* ---------------------------------------------------------------- streams */

function streamKeyFor(pr, issueIndex) {
  const li = pr.linkedIssue;
  if (li === null || li === undefined) return { streamKey: `pr#${pr.number}`, issue: null };
  if (typeof li === 'object' && li !== null) {
    const found = li.number !== null && li.number !== undefined ? issueIndex.byNumber.get(li.number) : null;
    if (found) return { streamKey: found.key, issue: found };
    return { streamKey: `ISSUE-${li.number}`, issue: null };
  }
  const key = String(li);
  const found = issueIndex.byKey.get(key) || issueIndex.byNumber.get(Number(key));
  return { streamKey: key, issue: found || null };
}

export function indexIssues(issues) {
  const byKey = new Map();
  const byNumber = new Map();
  for (const i of issues) {
    byKey.set(i.key, i);
    byNumber.set(i.number, i);
  }
  return { byKey, byNumber, list: issues };
}

/**
 * Group pull requests into WIP streams. A stream is a linked issue key; a pull
 * request with no linked issue becomes its own `pr#<n>` stream. Never grouped
 * by person. Drafts are not in flight.
 */
export function buildStreamGroups(prs, issueIndex) {
  const buckets = new Map();
  for (const pr of prs) {
    const { streamKey, issue } = streamKeyFor(pr, issueIndex);
    if (!buckets.has(streamKey)) buckets.set(streamKey, { streamKey, issue, all: [], open: [] });
    const b = buckets.get(streamKey);
    b.all.push(pr);
    if (pr.state === 'OPEN' && !pr.isDraft) b.open.push(pr);
    if (!b.issue && issue) b.issue = issue;
  }
  const groups = [...buckets.values()];
  for (const g of groups) {
    g.all.sort((a, b) => a.createdAt - b.createdAt || a.number - b.number);
    g.open.sort((a, b) => a.number - b.number);
  }
  groups.sort((a, b) => cmpStr(a.streamKey, b.streamKey));
  return groups;
}

/* --------------------------------------------------------------- spirals */

/**
 * Per-stream, never per-author.
 *  (a) wait-growth: the PR's own commit timeline shows >= waitGrowthThreshold
 *      proportional growth in additions after review was requested.
 *  (b) stream-escalation: the newest PR in a stream is >= (1 + threshold) x the
 *      median size of the same stream's earlier PRs (needs >= 2 PRs).
 */
export function detectSpirals(groups, config) {
  const spirals = [];
  const flaggedStreams = new Map();

  const flag = (streamKey, type) => {
    if (!flaggedStreams.has(streamKey)) flaggedStreams.set(streamKey, new Set());
    flaggedStreams.get(streamKey).add(type);
  };

  for (const g of groups) {
    for (const pr of g.open) {
      const atReview = additionsAtReviewRequest(pr);
      if (atReview === null) continue;
      const growthRatio = (pr.additions - atReview) / Math.max(1, atReview);
      if (growthRatio >= config.waitGrowthThreshold) {
        spirals.push({
          streamKey: g.streamKey,
          type: 'wait-growth',
          evidence: {
            prNumber: pr.number,
            additionsAtReviewRequest: atReview,
            finalAdditions: pr.additions,
            growthRatio: round(growthRatio, 12),
            threshold: config.waitGrowthThreshold,
          },
        });
        flag(g.streamKey, 'wait-growth');
      }
    }

    if (g.all.length >= 2 && g.open.length > 0) {
      const newest = g.all.reduce((a, b) => (b.createdAt > a.createdAt || (b.createdAt === a.createdAt && b.number > a.number) ? b : a));
      const earlier = g.all.filter((p) => p !== newest);
      if (earlier.length >= 1 && g.open.includes(newest)) {
        const base = median(earlier.map((p) => p.size));
        if (base !== null && base > 0) {
          const limit = (1 + config.streamEscalationThreshold) * base;
          if (newest.size >= limit) {
            spirals.push({
              streamKey: g.streamKey,
              type: 'stream-escalation',
              evidence: {
                prNumber: newest.number,
                sizes: earlier.map((p) => p.size),
                medianEarlierSize: round(base, 12),
                newestSize: newest.size,
                ratio: round(newest.size / base, 12),
                threshold: config.streamEscalationThreshold,
              },
            });
            flag(g.streamKey, 'stream-escalation');
          }
        }
      }
    }
  }

  spirals.sort((a, b) => cmpStr(a.streamKey, b.streamKey) || cmpStr(a.type, b.type) || (a.evidence.prNumber ?? 0) - (b.evidence.prNumber ?? 0));
  return { spirals, flaggedStreams };
}

/** Additions recorded at the last commit at or before review was requested. */
export function additionsAtReviewRequest(pr) {
  const commits = pr.timeline.filter((e) => e.type === 'committed' && Number.isFinite(e.additions));
  if (!commits.length) return null;
  const cut = pr.reviewRequestedAt ?? commits[0].at;
  let chosen = null;
  for (const c of commits) {
    if (c.at <= cut) chosen = c;
  }
  if (chosen === null) chosen = commits[0];
  return chosen.additions;
}

/* ------------------------------------------------------------ FPI scoring */

export function remainingStepsOf(openPrs) {
  let steps = 0;
  for (const pr of openPrs) {
    if (pr.firstHumanReviewAt === null) steps += 1; // un-reviewed
    if (pr.approvedAt === null) steps += 1; // un-approved
    if (!pr.ciGreen) steps += 1; // CI not green
  }
  return steps;
}

export function buildStreams(groups, issues, { now, drum, config, flaggedStreams }) {
  const openIssues = issues.filter((i) => i.state === 'open');
  const dependentsOf = new Map();
  for (const issue of openIssues) {
    for (const dep of issue.dependsOn) {
      if (!dependentsOf.has(dep)) dependentsOf.set(dep, []);
      dependentsOf.get(dep).push(issue.key);
    }
  }
  const openByKey = new Map(issues.map((i) => [i.key, i]));

  const streams = [];
  for (const g of groups) {
    if (!g.open.length) continue; // not in flight
    const issue = g.issue || openByKey.get(g.streamKey) || null;
    const openPrNumbers = g.open.map((p) => p.number).sort((a, b) => a - b);
    const oldestCreatedAt = Math.min(...g.open.map((p) => p.createdAt));
    const oldestOpenAgeDays = Math.max(0, (now - oldestCreatedAt) / DAY_MS);
    const remainingSteps = remainingStepsOf(g.open);
    const dependentKeys = (dependentsOf.get(g.streamKey) || []).slice().sort(cmpStr);
    const openDependents = dependentKeys.length;
    const blockedBy = issue ? issue.dependsOn.filter((k) => {
      const dep = openByKey.get(k);
      return dep ? dep.state === 'open' : true;
    }).slice().sort(cmpStr) : [];

    const finishLine = g.open.some((p) => p.approvedAt !== null && p.ciGreen);
    const flags = flaggedStreams.get(g.streamKey) || new Set();
    const batchCreep = flags.size > 0 ? 1 : 0;
    const wipDrag = 1 - 1 / g.open.length;
    const valueLinked = Boolean(issue && issue.customerLink);
    const valueLink = valueLinked ? 1 : 0;
    const finishDistance = 1 / (1 + remainingSteps);
    const medianMergeDays = drum.medianMergeDays;
    const agePressure = medianMergeDays && medianMergeDays > 0
      ? Math.min(1, oldestOpenAgeDays / (2 * medianMergeDays))
      : 0;
    const blockingImpact = Math.min(1, openDependents / 3);

    const signals = { finishDistance, agePressure, blockingImpact, valueLink, batchCreep, wipDrag };

    streams.push({
      streamKey: g.streamKey,
      title: issue ? issue.title : g.open[0].title,
      fpi: 0,
      remainingSteps,
      openPrNumbers,
      openPrCount: g.open.length,
      oldestOpenAgeDays,
      batchCreep: batchCreep === 1,
      signals,
      valueLinked,
      blockedBy,
      openDependents,
      dependentKeys,
      beats: round(g.open.reduce((a, pr) => a + prBeats(pr, drum), 0), 12),
      finishLine,
      guard: null,
      guardReason: null,
      frozen: false,
      status: 'active',
    });
  }

  return scoreStreams(streams, config);
}

export function scoreStreams(streams, config) {
  const w = config.weights;
  const sum = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  for (const s of streams) {
    const g = s.signals;
    const positive = w.finishDistance * g.finishDistance
      + w.agePressure * g.agePressure
      + w.blockingImpact * g.blockingImpact
      + w.valueLink * g.valueLink;
    const penalty = w.batchCreep * g.batchCreep + w.wipDrag * g.wipDrag;
    s.fpi = clamp(round(100 * ((positive - penalty) / sum), 12), 0, 100);
    if (s.finishLine) {
      s.guard = 'finish-line';
      s.guardReason = `holds an approved, CI-green PR (#${s.openPrNumbers.join(', #')})`;
    } else if (s.openDependents > 0) {
      s.guard = 'dependency-pinned';
      s.guardReason = `${s.openDependents} open dependent${s.openDependents === 1 ? '' : 's'} (${s.dependentKeys.join(', ')})`;
    }
    s.status = s.guard || 'active';
  }
  streams.sort((a, b) => a.fpi - b.fpi || cmpStr(a.streamKey, b.streamKey));
  return streams;
}

/* ---------------------------------------------------------- freeze select */

export function selectFreezeSet(streams, config, warnings = []) {
  const activeStreams = streams.length;
  const ordered = streams.slice().sort((a, b) => a.fpi - b.fpi || cmpStr(a.streamKey, b.streamKey));
  const eligible = ordered.filter((s) => !s.guard);

  const rawTarget = config.freezeFraction <= 0 ? 0 : Math.max(1, Math.round(config.freezeFraction * activeStreams));
  const targetCount = Math.min(rawTarget, eligible.length, activeStreams);

  const chosen = [];
  const skipped = [];
  for (const s of ordered) {
    if (chosen.length >= targetCount) break;
    if (s.guard) { skipped.push(s); continue; }
    chosen.push(s);
    s.frozen = true;
    s.status = 'frozen';
  }

  const rankOf = new Map(ordered.map((s, i) => [s.streamKey, i]));
  for (const g of skipped) {
    const substitute = chosen.find((c) => rankOf.get(c.streamKey) > rankOf.get(g.streamKey));
    warnings.push(
      `guard: ${g.streamKey} is ${g.guard} (${g.guardReason}) and was skipped in the freeze band — next-lowest eligible stream ${substitute ? substitute.streamKey : '(none)'} frozen in its place`,
    );
  }

  const excludedByGuard = ordered
    .filter((s) => s.guard)
    .map((s) => ({ streamKey: s.streamKey, reason: `${s.guard}: ${s.guardReason}` }));

  if (activeStreams === 0) {
    warnings.push('no active streams: nothing is in flight, nothing to freeze');
  } else if (eligible.length === 0) {
    warnings.push('no eligible freeze candidates: every active stream is protected by a guard');
  } else if (targetCount === 0 && config.freezeFraction > 0) {
    warnings.push('freeze fraction rounds to zero streams at this active-stream count');
  }

  const candidates = ordered.map((s) => ({
    streamKey: s.streamKey,
    title: s.title,
    fpi: s.fpi,
    status: s.guard || (s.frozen ? 'frozen' : 'active'),
    reasons: reasonsFor(s),
    openPrNumbers: s.openPrNumbers,
    remainingSteps: s.remainingSteps,
    freedBeats: s.frozen ? s.beats : 0,
  }));

  const freedBeats = round(ordered.filter((s) => s.frozen).reduce((a, s) => a + s.beats, 0), 12);

  return {
    fraction: config.freezeFraction,
    targetCount,
    frozenCount: chosen.length,
    candidates,
    freedBeats,
    excludedByGuard,
  };
}

function reasonsFor(s) {
  const r = [];
  if (s.guard === 'finish-line') r.push(`finish-line: ${s.guardReason}`);
  if (s.guard === 'dependency-pinned') r.push(`dependency-pinned: ${s.guardReason}`);
  if (s.batchCreep) r.push('batch-creep: flagged spiral');
  if (s.valueLinked) r.push('customer-linked');
  else r.push('no customer link');
  if (s.openPrCount > 1) r.push(`${s.openPrCount} open PRs on one stream`);
  if (s.blockedBy.length) r.push(`blocked by ${s.blockedBy.join(', ')}`);
  if (s.remainingSteps === 0) r.push('0 remaining steps');
  else if (s.remainingSteps >= 3) r.push(`${s.remainingSteps} remaining steps`);
  return r;
}

/* -------------------------------------------------------------------- rope */

export function selectReadyIssues(issues, streams, config, now) {
  const activeKeys = new Set(streams.map((s) => s.streamKey));
  const hasOpenPr = new Set();
  for (const s of streams) hasOpenPr.add(s.streamKey);
  const ready = issues.filter(
    (i) => i.state === 'open'
      && i.labels.includes(config.readyLabel)
      && !activeKeys.has(i.key)
      && !hasOpenPr.has(i.key),
  );
  ready.sort((a, b) => {
    const ac = a.customerLink ? 0 : 1;
    const bc = b.customerLink ? 0 : 1;
    if (ac !== bc) return ac - bc;
    const ae = a.estimatedLines === null ? Infinity : a.estimatedLines;
    const be = b.estimatedLines === null ? Infinity : b.estimatedLines;
    if (ae !== be) return ae - be;
    const ar = a.readySince === null ? Infinity : a.readySince;
    const br = b.readySince === null ? Infinity : b.readySince;
    if (ar !== br) return ar - br;
    return cmpStr(a.key, b.key);
  });
  return ready.map((i) => ({
    ...i,
    readySinceDays: i.readySince === null ? null : round(Math.max(0, (now - i.readySince) / DAY_MS), 12),
  }));
}

export function computeRope({ streams, freeze, issues, drum, config, now }, warnings = []) {
  const ropeLengthStreams = Math.floor(drum.mergesPerDay * config.targetFlowDays);
  const activeStreams = streams.length;
  const activeStreamsAfterFreeze = activeStreams - freeze.frozenCount;
  const slack = ropeLengthStreams - activeStreamsAfterFreeze;
  const queued = selectReadyIssues(issues, streams, config, now);
  const permitsIssued = Math.min(Math.max(0, slack), queued.length);
  const sliceCeilingLines = drum.medianMergedPrSize === null || drum.medianMergedPrSize === undefined
    ? null
    : Math.round(drum.medianMergedPrSize * config.sliceCeilingMultiple);

  if (drum.medianMergedPrSize === null || drum.medianMergedPrSize === undefined) {
    warnings.push('no merged PR history in the trailing window: slice ceiling for start permits is unavailable');
  }

  let nextTrigger = null;
  if (slack <= 0 && streams.length > 0) {
    const rank = streams.slice().sort(
      (a, b) => b.fpi - a.fpi || a.remainingSteps - b.remainingSteps || cmpStr(a.streamKey, b.streamKey),
    );
    const pick = rank[0];
    nextTrigger = {
      when: 'stream-finish',
      streamKey: pick.streamKey,
      remainingSteps: pick.remainingSteps,
      beats: pick.remainingSteps,
      expectedDays: drum.mergesPerDay > 0 ? round(pick.remainingSteps / drum.mergesPerDay, 12) : null,
    };
  }

  const permits = queued.slice(0, permitsIssued).map((i) => ({
    streamKey: i.key,
    title: i.title,
    why: whyPermit(i),
    sliceCeilingLines,
    readySinceDays: i.readySinceDays,
  }));

  return {
    rope: {
      lengthStreams: ropeLengthStreams,
      activeStreams,
      activeStreamsAfterFreeze,
      slack,
      permitsIssued,
      queuedStreams: queued.length,
      sliceCeilingLines,
      nextTrigger,
    },
    permits,
    queued,
  };
}

function whyPermit(issue) {
  const parts = [];
  parts.push(issue.customerLink ? 'customer-linked' : 'no customer link');
  parts.push(issue.estimatedLines === null ? 'slice size unestimated' : `estimated slice ${issue.estimatedLines} lines`);
  if (issue.readySinceDays !== null) parts.push(`ready ${issue.readySinceDays}d`);
  return parts.join(' · ');
}

/* ---------------------------------------------------------------- analyze */

/**
 * The whole decision, from raw export to report. Pure: no I/O, no clock reads
 * other than the documented fallback.
 */
export function analyze(input = {}) {
  const warnings = [];
  const rawPrs = input.prs;
  if (!Array.isArray(rawPrs)) {
    throw new UsageError('analyze() needs a PR export array');
  }
  if (rawPrs.length === 0) {
    throw new EmptyInputError('PR export contains zero records: nothing to analyze');
  }

  const config = mergeConfig(DEFAULT_CONFIG, input.config || {});
  const prs = parsePrExport(rawPrs, { warnings });
  if (prs.length === 0) {
    throw new EmptyInputError('no usable PR records after parsing: every record was malformed (see warnings)');
  }
  const issues = parseIssues(input.issues ?? [], { warnings });
  const issueIndex = indexIssues(issues);
  const now = resolveNow(prs, input.now, warnings);

  const drumRaw = computeDrum(prs, {
    now,
    drumWindowDays: config.drumWindowDays,
    minConfidenceMerges: config.minConfidenceMerges,
  });

  if (drumRaw.confidence === 'low') {
    warnings.push(`low confidence: only ${drumRaw.mergesInWindow} merge${drumRaw.mergesInWindow === 1 ? '' : 's'} in the trailing ${config.drumWindowDays} days (need ${config.minConfidenceMerges})`);
  }

  const drum = {
    mergesPerDay: round(drumRaw.mergesPerDay, 12),
    mergesInWindow: drumRaw.mergesInWindow,
    observedDays: drumRaw.observedDays,
    medianMergeDays: drumRaw.medianMergeDays === null ? null : round(drumRaw.medianMergeDays, 12),
    p75ReviewWaitDays: drumRaw.p75ReviewWaitDays === null ? null : round(drumRaw.p75ReviewWaitDays, 12),
    globalReworkRounds: drumRaw.globalReworkRounds,
    sizeClassRework: drumRaw.sizeClassRework,
    medianMergedPrSize: drumRaw.medianMergedPrSize === null ? null : round(drumRaw.medianMergedPrSize, 12),
    confidence: drumRaw.confidence,
  };
  const drumForMath = {
    ...drum,
    sizeClassRework: drumRaw.sizeClassRework,
    globalReworkRounds: drumRaw.globalReworkRounds,
    medianMergeDays: drumRaw.medianMergeDays,
  };

  const openPrs = prs.filter((p) => p.state === 'OPEN' && !p.isDraft);
  const drafts = prs.filter((p) => p.state === 'OPEN' && p.isDraft);
  if (drafts.length) warnings.push(`${drafts.length} draft PR${drafts.length === 1 ? '' : 's'} not counted as in flight`);

  const bufferBase = computeBuffer(openPrs, drumForMath, config, warnings);

  const groups = buildStreamGroups(prs, issueIndex);
  const { spirals, flaggedStreams } = detectSpirals(groups, config);
  const streams = buildStreams(groups, issues, { now, drum: drumForMath, config, flaggedStreams });

  const freeze = selectFreezeSet(streams, config, warnings);
  const { rope, permits } = computeRope({ streams, freeze, issues, drum: drumForMath, config, now }, warnings);

  const bufferAfter = drum.mergesPerDay > 0
    ? round((bufferBase.inFlightBeats - freeze.freedBeats) / drum.mergesPerDay, 12)
    : null;

  const buffer = {
    ...bufferBase,
    inFlightBeatsAfterFreeze: round(bufferBase.inFlightBeats - freeze.freedBeats, 12),
    queueDaysAfterFreeze: bufferAfter,
  };

  const streamsOut = streams.map((s) => ({
    streamKey: s.streamKey,
    title: s.title,
    fpi: s.fpi,
    remainingSteps: s.remainingSteps,
    openPrNumbers: s.openPrNumbers,
    oldestOpenAgeDays: round(s.oldestOpenAgeDays, 12),
    batchCreep: s.batchCreep,
    signals: {
      finishDistance: round(s.signals.finishDistance, 12),
      agePressure: round(s.signals.agePressure, 12),
      blockingImpact: round(s.signals.blockingImpact, 12),
      valueLink: s.signals.valueLink,
      batchCreep: s.signals.batchCreep,
      wipDrag: round(s.signals.wipDrag, 12),
    },
    valueLinked: s.valueLinked,
    blockedBy: s.blockedBy,
    frozen: s.frozen,
    status: s.frozen ? 'frozen' : s.guard || 'active',
  })).sort((a, b) => b.fpi - a.fpi || cmpStr(a.streamKey, b.streamKey));

  const windowStart = now - config.drumWindowDays * DAY_MS;

  const report = {
    tool: 'dbr-release-rope',
    version: 1,
    generatedAt: iso(now),
    prCount: prs.length,
    window: {
      start: iso(windowStart),
      end: iso(now),
      days: drum.observedDays,
    },
    config: {
      freezeFraction: config.freezeFraction,
      targetFlowDays: config.targetFlowDays,
      bufferMultiplier: config.bufferMultiplier,
      drumWindowDays: config.drumWindowDays,
      waitGrowthThreshold: config.waitGrowthThreshold,
      streamEscalationThreshold: config.streamEscalationThreshold,
      sliceCeilingMultiple: config.sliceCeilingMultiple,
      readyLabel: config.readyLabel,
      weights: { ...config.weights },
    },
    drum,
    buffer,
    rope,
    freeze,
    streams: streamsOut,
    spirals,
    permits,
    warnings: dedupe(warnings),
  };

  return report;
}

function dedupe(list) {
  const seen = new Set();
  const out = [];
  for (const s of list) {
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

/* ------------------------------------------------------------ text render */

export function renderText(report) {
  const L = [];
  const r = (v, d = 2) => (v === null || v === undefined ? 'n/a' : Number(v).toFixed(d));
  L.push('DBR RELEASE ROPE — constraint-paced WIP freeze & start-permit board');
  L.push(`DRUM    ${r(report.drum.mergesPerDay, 3)} merges/day  (${report.drum.mergesInWindow} merges / ${r(report.drum.observedDays, 1)}d, ${report.window.start.slice(0, 10)}..${report.window.end.slice(0, 10)}, confidence ${report.drum.confidence})`);
  L.push(`        median merge ${r(report.drum.medianMergeDays)}d · p75 review wait ${r(report.drum.p75ReviewWaitDays)}d · rework small ${r(report.drum.sizeClassRework.small)} / medium ${r(report.drum.sizeClassRework.medium)} / large ${r(report.drum.sizeClassRework.large)}`);
  L.push(`BUFFER  ${r(report.buffer.queueDays, 1)} queue days vs ${r(report.buffer.targetDays, 1)} target = ${r(report.buffer.ratio)}x  [${report.buffer.status.toUpperCase()}]`);
  L.push(`        in-flight beats ${r(report.buffer.inFlightBeats, 2)} · after freeze ${r(report.buffer.inFlightBeatsAfterFreeze, 2)} · freed ${r(report.freeze.freedBeats, 2)} beats`);
  L.push(`ROPE    length ${report.rope.lengthStreams} streams · active ${report.rope.activeStreams} -> ${report.rope.activeStreamsAfterFreeze} after freeze · slack ${report.rope.slack} · slice ceiling ${report.rope.sliceCeilingLines === null ? 'n/a' : `${report.rope.sliceCeilingLines} lines`}`);

  L.push(`FREEZE  bottom ${Math.round(report.freeze.fraction * 100)}% of ${report.rope.activeStreams} active streams -> ${report.freeze.frozenCount} frozen (target ${report.freeze.targetCount}), freed ${r(report.freeze.freedBeats, 2)} beats`);
  let i = 0;
  for (const c of report.freeze.candidates.slice(0, 8)) {
    i += 1;
    const tag = c.status === 'frozen' ? 'FROZEN' : c.status.toUpperCase();
    L.push(`  ${i}. ${c.streamKey.padEnd(12)} FPI ${r(c.fpi, 1).padStart(5)}  freed ${r(c.freedBeats, 2)} beat  [${tag}]  PR #${c.openPrNumbers.join(', #')} · ${c.reasons.slice(0, 2).join(' · ')}`);
  }
  for (const e of report.freeze.excludedByGuard) {
    L.push(`  guard: ${e.streamKey} — ${e.reason}`);
  }
  if (!report.freeze.frozenCount) L.push('  no stream frozen at this freeze fraction');

  if (report.permits.length) {
    L.push(`START PERMITS  ${report.permits.length} issued · slice ceiling ${report.rope.sliceCeilingLines === null ? 'n/a' : `${report.rope.sliceCeilingLines} lines`}`);
    for (const p of report.permits) {
      L.push(`  + ${p.streamKey} — ${p.why}`);
    }
  } else if (report.rope.nextTrigger) {
    const t = report.rope.nextTrigger;
    L.push(`START PERMITS  none: rope slack ${report.rope.slack}. Next trigger: ${t.streamKey} finishing (${t.remainingSteps} remaining step${t.remainingSteps === 1 ? '' : 's'}, ~${r(t.expectedDays, 1)}d at the drum beat)`);
  } else {
    L.push('START PERMITS  none: no ready queue:ready issue and no slack');
  }

  if (report.spirals.length) {
    const s = report.spirals[0];
    const ev = s.type === 'wait-growth'
      ? `PR #${s.evidence.prNumber} +${Math.round(s.evidence.growthRatio * 100)}% additions after review request`
      : `PR #${s.evidence.prNumber} ${s.evidence.newestSize} lines vs ${s.evidence.medianEarlierSize} median earlier`;
    L.push(`SPIRALS ${report.spirals.length} flag${report.spirals.length === 1 ? '' : 's'}: ${s.streamKey} ${s.type} (${ev})`);
  }
  L.push(`BUFFER AFTER FREEZE  ${r(report.buffer.queueDays, 1)} -> ${r(report.buffer.queueDaysAfterFreeze, 1)} queue days (target ${r(report.buffer.targetDays, 1)}) — before ${report.buffer.status}, after ${statusOf(report.buffer.queueDaysAfterFreeze, report.buffer.targetDays)}`);
  if (report.warnings.length) L.push(`WARNINGS ${report.warnings.length}: ${report.warnings[0]}`);
  L.push('Ranks streams, never people. Identity fields are stripped by stripIdentity() at parse time.');
  return L.join('\n');
}

function statusOf(queueDays, targetDays) {
  if (queueDays === null || targetDays === null || targetDays <= 0) return 'red';
  const ratio = queueDays / targetDays;
  return ratio <= 1 ? 'green' : ratio <= 1.5 ? 'amber' : 'red';
}

export const _internals = { DAY_MS, HOUR_MS, IDENTITY_KEYS, round, cmpStr };
