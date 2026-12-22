import { normalizePrs, PRIVATE_MIN } from './input.mjs';

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const waitLog = hours => Math.log(Math.max(hours, 1 / 60));
const authorCount = records => new Set(records.map(record => record.group).filter(Boolean)).size;

function by(records, key) {
  const grouped = new Map();
  for (const record of records) {
    const value = key(record);
    if (!grouped.has(value)) grouped.set(value, []);
    grouped.get(value).push(record);
  }
  return grouped;
}

function quantile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const offset = (sorted.length - 1) * p;
  const lower = Math.floor(offset);
  return sorted[lower] + (sorted[Math.ceil(offset)] - sorted[lower]) * (offset - lower);
}

export function pairPrs(prs) {
  const pairs = [];
  for (const [group, records] of by(prs.filter(pr => pr.group), pr => pr.group)) {
    const ordered = [...records].sort((a, b) => a.created - b.created || a.number - b.number || a.index - b.index);
    for (let i = 1; i < ordered.length; i++) {
      const prior = ordered[i - 1];
      const next = ordered[i];
      if (prior.t1 === null || prior.first > next.created || prior.created === next.created || !(next.size > 0)) continue;
      pairs.push({ group, month: next.month, x: waitLog(prior.t1), y: Math.log(next.size) });
    }
  }
  return pairs;
}

function groupMoments(pairs) {
  return [...by(pairs, pair => pair.group).values()].map(group => {
    const x = mean(group.map(point => point.x));
    const y = mean(group.map(point => point.y));
    const points = group.map(point => ({ ...point, x: point.x - x, y: point.y - y }));
    return {
      points, x, y,
      xx: points.reduce((sum, point) => sum + point.x ** 2, 0),
      xy: points.reduce((sum, point) => sum + point.x * point.y, 0)
    };
  }).filter(group => group.xx > 1e-12);
}

export function withinAuthorElasticity(pairs) {
  return estimate(groupMoments(pairs));
}

function estimate(groups) {
  if (groups.length < PRIVATE_MIN) return null;
  return groups.reduce((sum, group) => sum + group.xy, 0) / groups.reduce((sum, group) => sum + group.xx, 0);
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function bootstrapCI(pairs, { iterations = 1000, seed = 42 } = {}) {
  return interval(groupMoments(pairs), iterations, seed);
}

function interval(groups, iterations, seed) {
  if (groups.length < PRIVATE_MIN) return null;
  const random = randomGenerator(seed);
  const slopes = [];
  for (let draw = 0; draw < iterations; draw++) {
    let xx = 0;
    let xy = 0;
    for (let index = 0; index < groups.length; index++) {
      const group = groups[Math.floor(random() * groups.length)];
      xx += group.xx;
      xy += group.xy;
    }
    slopes.push(xy / xx);
  }
  return slopes.length ? [quantile(slopes, 0.025), quantile(slopes, 0.975)] : null;
}

function density(x, model) {
  return model.weight / model.sd * Math.exp(-0.5 * ((x - model.mu) / model.sd) ** 2);
}

function mixture(values, lowerSeed, upperSeed) {
  const initialSpread = Math.max(0.25, (quantile(values, .75) - quantile(values, .25)) / 1.35);
  let main = { weight: 0.8, mu: quantile(values, lowerSeed), sd: initialSpread };
  let tail = { weight: 0.2, mu: quantile(values, upperSeed), sd: initialSpread };
  let likelihood = -Infinity;
  let weights = [];
  for (let iteration = 0; iteration < 150; iteration++) {
    let score = 0;
    weights = values.map(value => {
      const a = density(value, main);
      const b = density(value, tail);
      score += Math.log(Math.max(1e-300, a + b));
      return a + b > 0 ? b / (a + b) : 0.5;
    });
    if (Math.abs(score - likelihood) < 1e-7 || iteration === 149) {
      likelihood = score;
      break;
    }
    likelihood = score;
    function update(componentWeights) {
      const total = componentWeights.reduce((sum, weight) => sum + weight, 0);
      if (total < 1e-8) return null;
      const mu = values.reduce((sum, value, index) => sum + componentWeights[index] * value, 0) / total;
      const variance = values.reduce((sum, value, index) => sum + componentWeights[index] * (value - mu) ** 2, 0) / total;
      return { mu, sd: Math.max(0.1, Math.sqrt(variance)), weight: total / values.length };
    }
    const nextMain = update(weights.map(weight => 1 - weight));
    const nextTail = update(weights);
    if (!nextMain || !nextTail) break;
    main = nextMain;
    tail = nextTail;
  }
  if (main.mu > tail.mu) return { main: tail, tail: main, weights: weights.map(weight => 1 - weight), likelihood };
  return { main, tail, weights, likelihood };
}

export function fitTwoRegimes(prs) {
  const sample = prs.filter(pr => pr.group && pr.size > 0);
  if (sample.length < 20 || authorCount(sample) < PRIVATE_MIN) return null;
  const values = sample.map(pr => Math.log(pr.size));
  const fits = [[.25, .75], [.45, .90], [.50, .97]].map(([lo, hi]) => mixture(values, lo, hi));
  const { main, tail, weights, likelihood } = fits.reduce((best, fit) => fit.likelihood > best.likelihood ? fit : best);
  const mu = mean(values);
  const sd = Math.max(0.1, Math.sqrt(mean(values.map(value => (value - mu) ** 2))));
  const single = values.reduce((sum, value) => sum + Math.log(Math.max(1e-300, density(value, { mu, sd, weight: 1 }))), 0);
  const assignedTail = sample.filter((_, index) => weights[index] >= .5);
  const assignedMain = sample.filter((_, index) => weights[index] < .5);
  if (authorCount(assignedMain) < PRIVATE_MIN || authorCount(assignedTail) < PRIVATE_MIN) return null;
  const tailMean = Math.exp(tail.mu + tail.sd ** 2 / 2);
  const supported = 2 * (likelihood - single) > 3 * Math.log(values.length);
  const agentLike = supported && tail.weight >= .05 && tail.weight <= .40 && tailMean >= 180 && tailMean <= 300 &&
    tail.mu - main.mu >= Math.max(Math.log(3), 2 * Math.hypot(main.sd, tail.sd));
  const taggedTail = assignedTail.filter(pr => pr.tagged);
  return {
    main: { share: main.weight, median_lines: Math.exp(main.mu), log_sd: main.sd },
    tail: { share: tail.weight, mean_lines: tailMean, median_lines: Math.exp(tail.mu), log_sd: tail.sd },
    two_regimes_supported: supported,
    agent_like: agentLike,
    tagged_tail_share: authorCount(taggedTail) >= PRIVATE_MIN ? taggedTail.length / assignedTail.length : null
  };
}

function topLevel(path) {
  return path.replace(/^\.\//, '').split('/')[0];
}

export function scopeCreep(prs) {
  const observations = [];
  for (const pr of prs) {
    if (!pr.group || pr.requested === null || pr.commits.some(commit => commit.at === null)) continue;
    const before = pr.commits.filter(commit => commit.at <= pr.requested);
    const after = pr.commits.filter(commit => commit.at > pr.requested);
    if (!pr.originalPaths && (!before.length || before.some(commit => commit.paths === null))) continue;
    const original = new Set((pr.originalPaths ?? before.flatMap(commit => commit.paths)).map(topLevel));
    const grew = after.some(commit => commit.paths?.some(path => !original.has(topLevel(path))));
    if (grew || (pr.commits.length && after.every(commit => commit.paths !== null))) observations.push({ group: pr.group, grew });
  }
  if (authorCount(observations) < PRIVATE_MIN) return { rate: null, measured: null };
  return { rate: observations.filter(pr => pr.grew).length / observations.length, measured: observations.length };
}

function monthlyStats(prs, changelog) {
  const coverage = changelog ? [...changelog.keys()].sort() : [];
  return [...by(prs.filter(pr => pr.group), pr => pr.month)].sort(([a], [b]) => a.localeCompare(b))
    .filter(([, cohort]) => authorCount(cohort) >= PRIVATE_MIN).map(([month, cohort]) => {
      const size = cohort.filter(pr => pr.size !== null);
      const waits = cohort.filter(pr => pr.t1 !== null);
      return {
        month, pr_count: cohort.length,
        median_size: authorCount(size) >= PRIVATE_MIN ? quantile(size.map(pr => pr.size), .5) : null,
        p90_size: authorCount(size) >= PRIVATE_MIN ? quantile(size.map(pr => pr.size), .9) : null,
        median_t1_h: authorCount(waits) >= PRIVATE_MIN ? quantile(waits.map(pr => pr.t1), .5) : null,
        changelog_entries: month >= coverage[0] && month <= coverage.at(-1) ? changelog.get(month) ?? 0 : null
      };
    });
}

export function deriveRope(prs, pairs, elasticity, baselineMonth = null) {
  if (!(elasticity > 0)) return null;
  const months = [...by(prs.filter(pr => pr.group && pr.size > 0), pr => pr.month)].sort(([a], [b]) => a.localeCompare(b));
  const baseline = months.find(([month, cohort]) => (!baselineMonth || month === baselineMonth) &&
    authorCount(cohort) >= PRIVATE_MIN && authorCount(pairs.filter(pair => pair.month === month)) >= PRIVATE_MIN);
  if (!baseline) return null;
  const [month, cohort] = baseline;
  const baselinePairs = pairs.filter(pair => pair.month === month);
  const baselineSizes = cohort.map(pr => pr.size);
  const referenceSize = quantile(baselineSizes, .5);
  const referenceWait = Math.exp(mean(baselinePairs.map(pair => pair.x)));
  const sizeCeiling = Math.max(1, Math.floor(Math.min(quantile(baselineSizes, .75), referenceSize * 1.10)));
  const waits = prs.filter(pr => pr.group && pr.t1 !== null);
  if (authorCount(waits) < PRIVATE_MIN) return null;
  const currentWait = quantile(waits.map(pr => pr.t1), .5);
  const modeledTarget = referenceWait * (Math.min(referenceSize, sizeCeiling) / referenceSize) ** (1 / elasticity);
  const target = Math.min(currentWait, modeledTarget);
  return {
    baseline_month: month, baseline_median_lines: referenceSize,
    size_ceiling_lines: sizeCeiling, t1_target_hours: target,
    projected_lead_time_days_saved: Math.max(0, currentWait - target) / 24
  };
}

export function overproduction(monthly) {
  const comparable = monthly.filter(month => month.median_size !== null);
  const width = Math.min(3, Math.floor(comparable.length / 2));
  const changelog = monthly.length && monthly.some(month => month.changelog_entries !== null) ?
    Object.fromEntries(monthly.map(row => [row.month, row.changelog_entries])) : null;
  if (!width) return { flag: null, size_trend: null, pr_volume_trend: null, changelog_entries_per_month: changelog };
  const early = comparable.slice(0, width);
  const late = comparable.slice(-width);
  const change = key => mean(late.map(row => row[key])) - mean(early.map(row => row[key]));
  const size = change('median_size');
  const volume = change('pr_count');
  const customer = [...early, ...late].every(row => row.changelog_entries !== null) ? change('changelog_entries') : null;
  return {
    flag: customer === null ? null : size > 0 && volume > 0 && customer <= 0,
    size_trend: size, pr_volume_trend: volume, changelog_trend: customer, changelog_entries_per_month: changelog
  };
}

function scatter(groups) {
  const points = groups.flatMap(group => group.points);
  if (!points.length) return [];
  const xMin = points.reduce((min, point) => Math.min(min, point.x), Infinity);
  const xMax = points.reduce((max, point) => Math.max(max, point.x), -Infinity);
  const width = (xMax - xMin) / 12;
  const yMin = points.reduce((min, point) => Math.min(min, point.y), Infinity);
  const yMax = points.reduce((max, point) => Math.max(max, point.y), -Infinity);
  const height = (yMax - yMin) / 8 || 1;
  return [...by(points, point => `${Math.min(11, Math.floor((point.x - xMin) / width))}:${Math.min(7, Math.floor((point.y - yMin) / height))}`).values()]
    .filter(bin => authorCount(bin) >= PRIVATE_MIN)
    .map(bin => ({ x: mean(bin.map(point => point.x)), y: mean(bin.map(point => point.y)), count: bin.length }));
}

function histogram(prs) {
  const sample = prs.filter(pr => pr.group && pr.size > 0);
  if (authorCount(sample) < PRIVATE_MIN) return [];
  const ordered = [...by(sample, pr => Math.floor(Math.log2(pr.size)))].sort(([a], [b]) => a - b);
  const bins = [];
  let pending = [];
  let low = ordered[0][0];
  let high = low;
  for (const [bucket, records] of ordered) {
    if (!pending.length) low = bucket;
    high = bucket;
    pending = pending.concat(records);
    if (authorCount(pending) >= PRIVATE_MIN) {
      bins.push({ from_lines: 2 ** low, to_lines: 2 ** (high + 1), count: pending.length });
      pending = [];
    }
  }
  if (pending.length) {
    const last = bins.at(-1);
    last.to_lines = 2 ** (high + 1);
    last.count += pending.length;
  }
  return bins;
}

export function analyze(input, { gitLog, agentPattern, changelog = null, minPairs = 30, iterations = 1000, seed = 42 } = {}) {
  const prs = normalizePrs(input, { gitLog, agentPattern });
  const pairs = pairPrs(prs);
  const groups = groupMoments(pairs);
  const elasticity = estimate(groups);
  const pairsUsed = elasticity === null ? null : groups.reduce((sum, group) => sum + group.points.length, 0);
  const ci = pairsUsed !== null && pairsUsed >= minPairs ? interval(groups, iterations, seed) : null;
  const verdict = ci && ci[0] > 0 ? 'spiral_confirmed' : ci && ci[1] <= .10 ? 'no_spiral' : 'inconclusive';
  const regimes = fitTwoRegimes(prs);
  const batching = verdict === 'spiral_confirmed';
  const agentTail = regimes?.agent_like;
  const monthly = monthlyStats(prs, changelog);
  const scope = scopeCreep(prs);
  const contributing = new Set(groups.map(group => group.points[0].group));
  const modeled = pairs.filter(pair => contributing.has(pair.group));
  const rope = batching ? deriveRope(prs, modeled, elasticity) : null;
  const t1Center = elasticity === null ? null : mean(modeled.map(pair => pair.x));
  const sizeCenter = elasticity === null ? null : mean(modeled.map(pair => pair.y));
  return {
    schema_version: 1, verdict, pairs_used: pairsUsed, min_pairs: minPairs, elasticity, ci95: ci, regimes,
    diagnosis: batching ? agentTail ? 'both' : 'batching' : agentTail ? 'agent_tail' : 'neither',
    scope_creep_rate: scope.rate, scope_creep_measured: scope.measured, rope,
    overproduction: overproduction(monthly), monthly,
    scatter: elasticity === null ? [] : scatter(groups), histogram: histogram(prs),
    rope_band: rope && rope.t1_target_hours > 0 ? {
      x: waitLog(rope.t1_target_hours) - t1Center, y: Math.log(rope.size_ceiling_lines) - sizeCenter
    } : null
  };
}
