export const demandTypes = ['Value Demand', 'Failure Demand', 'Unlinked Inventory'];
const [valueDemand, failureDemand, inventory] = demandTypes;
const costKeys = ['ci', 'review', 'ai'];
const failureLabels = new Set(['bug', 'defect', 'regression', 'incident', 'failure-demand']);
const valueLabels = new Set(['customer-request', 'feature-hypothesis', 'value-demand']);

export function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function trailers(body) {
  const result = new Map();
  const block = (body ?? '').trim().split(/\r?\n\s*\r?\n/).at(-1);
  let key;
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(/^([\w-]+):[ \t]*(.+)$/);
    if (match) {
      key = match[1].toLowerCase();
      if (!result.has(key)) result.set(key, []);
      result.get(key).push(match[2].trim());
    } else if (key && /^[ \t]+\S/.test(line)) {
      const values = result.get(key);
      values[values.length - 1] += ` ${line.trim()}`;
    } else {
      return new Map();
    }
  }
  return result;
}

function canonicalRef(ref, project, kind) {
  ref = ref.trim().replace(/[.,;)`]+$/, '');
  if (/^[#!]\d+$/.test(ref)) return ref;
  const qualified = ref.match(/^([\w.-]+\/[\w.-]+)(#\d+)$/);
  if (qualified && project?.toLowerCase().endsWith('/' + qualified[1].toLowerCase())) {
    return qualified[2];
  }
  const match = ref.match(/^https?:\/\/([^/]+)\/(.+?)\/(?:-\/)?(issues|pull|merge_requests)\/(\d+)\/?(?:[?#].*)?$/i);
  if (!match) return ref;
  const [, host, path, type, number] = match;
  const isPR = type.toLowerCase() !== 'issues';
  if (isPR !== (kind === 'pr')) return ref;
  const prefix = `${host}/${path}`.toLowerCase();
  const marker = type.toLowerCase() === 'merge_requests' ? '!' : '#';
  if (prefix === project?.toLowerCase()) return marker + number;
  const separator = /\/-\/(issues|merge_requests)\//i.test(ref) ? '/-/' : '/';
  return `https://${prefix}${separator}${type.toLowerCase()}/${number}`;
}

function linkList(text, project, kind) {
  const pattern = kind === 'issue'
    ? /https?:\/\/[^\s<>()]+?\/(?:-\/)?issues\/\d+(?=[\s.,;#?)/]|$)|(?<![\w/#])(?:[\w.-]+\/[\w.-]+)?#\d+\b/gi
    : /https?:\/\/[^\s<>()]+?\/(?:pull|(?:-\/)?merge_requests)\/\d+(?=[\s.,;#?)/]|$)|(?<![\w/])[#!]\d+\b/gi;
  return Array.from(text.matchAll(pattern), ([ref]) => canonicalRef(ref, project, kind));
}

function money(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(value))) return null;
  const [whole, fraction = ''] = String(value).split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

function firstMoney(values) {
  return values.map(money).find(value => value !== null) ?? null;
}

function dollars(cents) {
  if (!Number.isSafeInteger(cents)) throw new Error('USD total exceeds safe integer precision');
  return cents / 100;
}

function metadataMap(entries, name, project, kind) {
  if (entries === undefined) return new Map();
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    throw new Error(`metadata.${name} must be an object keyed by reference`);
  }
  return new Map(Object.entries(entries).map(([key, entry]) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) ||
        ['title', 'body'].some(field => entry[field] != null && typeof entry[field] !== 'string') ||
        (entry.labels != null && !Array.isArray(entry.labels)) ||
        (entry.observedAt != null && !isDate(entry.observedAt))) {
      throw new Error(`Invalid metadata.${name} record for ${key}`);
    }
    return [canonicalRef(key, project, kind), entry];
  }));
}

function evidence(record, project, at, issueRef) {
  const body = record.body ?? '';
  const title = record.title ?? '';
  const fields = trailers(body);
  const get = key => fields.get(key) ?? [];
  const labels = new Set((record.labels ?? []).map(label =>
    String(label?.name ?? label).toLowerCase()));
  const demand = get('demand').at(-1)?.toLowerCase();
  const failureReasons = [
    ['failure', 'failure demand'].includes(demand) && 'Failure demand trailer',
    [...labels].some(label => failureLabels.has(label)) && `${issueRef ?? 'PR'} defect or incident label`,
    (/^revert(?:\([^)]+\))?!?:|^revert\s+["“]/i.test(title) ||
      /^This reverts commit [a-f\d]+[.]?$/im.test(body)) && 'Reverted change',
    /^hotfix(?:\([^)]+\))?!?:/i.test(title) && 'Hotfix',
    get('regression-of').length > 0 && 'Regression link',
    get('incident').length > 0 && 'Incident link'
  ].filter(Boolean);
  const customerRefs = [...new Set(
    [...get('customer-request'), ...get('support-ticket')].map(ref => canonicalRef(ref, project, 'issue'))
  )];
  if (customerRefs.length === 0 && issueRef &&
      ([...labels].some(label => valueLabels.has(label)) || ['value', 'value demand'].includes(demand))) {
    customerRefs.push(issueRef);
  }
  const hypothesisRef = get('hypothesis').at(-1);
  const deadline = get('hypothesis-deadline').filter(isDate).at(-1);
  const hypothesisStatus = get('hypothesis-status').map(status => status.toLowerCase())
    .filter(status => ['open', 'validated', 'rejected'].includes(status)).at(-1);
  const hypothesis = hypothesisRef ? { ref: hypothesisRef, deadline, status: hypothesisStatus } : null;
  const outcomeRef = get('outcome-ref').at(-1);
  const outcomeStatus = get('outcome-status').at(-1)?.toLowerCase();
  const outcome = outcomeRef && ['pending', 'validated', 'rejected'].includes(outcomeStatus) ? {
    ref: outcomeRef,
    status: outcomeStatus,
    sales: firstMoney(get('sales-usd')),
    tvc: firstMoney(get('tvc-usd'))
  } : null;
  const issueText = body.split(/\r?\n/).filter(line =>
    !/^(?:pull-request:|merge-request:|see merge request )/i.test(line)
  ).join('\n');
  return {
    at, failureReasons, customerRefs, hypothesis, outcome,
    issues: issueRef ? [] : [...new Set(linkList(issueText, project, 'issue'))],
    costs: Object.fromEntries(costKeys.map(key => [key, firstMoney(get(`${key}-cost-usd`))]))
  };
}

function detectedPR(change, project) {
  const fields = trailers(change.body);
  const explicit = [...(fields.get('pull-request') ?? []), ...(fields.get('merge-request') ?? [])];
  for (const value of explicit) {
    const [ref] = linkList(value, project, 'pr');
    if (ref) return ref;
  }
  return change.title.match(/^Merge pull request (#\d+)\b/)?.[1] ??
    change.title.match(/\(([#!]\d+)\)$/)?.[1] ??
    ((change.body ?? '').match(/^See merge request \S+(!\d+)\s*$/m)?.[1] ?? null);
}

function addCosts(summary, entry) {
  let complete = true;
  for (const key of costKeys) {
    const amount = entry.costs[key];
    if (amount === null) {
      complete = false;
    } else {
      summary.costs[key] += amount;
      summary.costCoverage[key]++;
    }
  }
  if (complete) summary.costCoverage.complete++;
}

function rollup(entries, requests, hypotheses, outcomes) {
  const counts = Object.fromEntries(demandTypes.map(type => [type, 0]));
  const costs = Object.fromEntries(costKeys.map(key => [key, 0]));
  const costCoverage = { ci: 0, review: 0, ai: 0, complete: 0 };
  for (const entry of entries) {
    counts[entry.demand]++;
    addCosts({ costs, costCoverage }, entry);
  }
  const observedCost = Object.values(costs).reduce((sum, cost) => sum + cost, 0);
  const cost = Object.fromEntries(costKeys.map(key => [
    key, costCoverage[key] ? dollars(costs[key]) : null
  ]));
  cost.total = costKeys.some(key => costCoverage[key]) ? dollars(observedCost) : null;
  const financial = outcomes.filter(outcome => outcome.sales !== null && outcome.tvc !== null);
  const throughput = financial.reduce((sum, outcome) => sum + outcome.sales - outcome.tvc, 0);
  return {
    changes: entries.length,
    counts,
    valueToFailureRatio: counts[failureDemand] ? counts[valueDemand] / counts[failureDemand] : null,
    releasedRequests: requests.length,
    shippedHypotheses: hypotheses.length,
    validatedOutcomes: outcomes.length,
    measuredOutcomes: financial.length,
    monetaryThroughputUsd: financial.length ? dollars(throughput) : null,
    costUsd: cost,
    costCoverage
  };
}

export function analyze(stream, metadata = {}) {
  const { id, name, asOf, project, changes, releaseDates = {}, partialHistory = false } = stream;
  if (!isDate(asOf)) throw new Error('As-of date must be a valid YYYY-MM-DD date');
  const issues = metadataMap(metadata.issues, 'issues', project, 'issue');
  const pullRequests = metadataMap(metadata.pullRequests, 'pullRequests', project, 'pr');
  const available = record => record && (!record.observedAt || record.observedAt <= asOf);
  const groups = new Map();
  for (const change of changes) {
    if (!isDate(change.date)) throw new Error(`Invalid landing date for ${change.id}`);
    if (change.date > asOf) continue;
    const pr = detectedPR(change, project);
    const key = pr ? `pr:${pr}` : `commit:${change.id}`;
    if (!groups.has(key)) groups.set(key, { first: change, pr, changes: [] });
    groups.get(key).changes.push(change);
  }

  const requests = new Map();
  const shippedHypotheses = new Map();
  const hypothesisStates = new Map();
  const outcomeStates = new Map();
  const entries = [];
  for (const { first, pr, changes: members } of groups.values()) {
    const release = first.release && !(releaseDates[first.release] > asOf) ? first.release : null;
    const prRecord = pr ? pullRequests.get(pr) : null;
    const changeSources = members.flatMap(change => [
      change, ...(change.evidence ?? []).filter(record => record.date <= asOf)
    ]);
    const primarySources = available(prRecord) ? [prRecord, ...changeSources] : changeSources;
    const primarySignals = primarySources.map(source => evidence(source, project, source.observedAt ?? source.date ?? asOf));
    const issueRefs = [...new Set(primarySignals.flatMap(signal => signal.issues))];
    const issueSignals = issueRefs.filter(ref => available(issues.get(ref)))
      .map(ref => evidence(issues.get(ref), project, issues.get(ref).observedAt ?? asOf, ref));
    const signals = [...primarySignals, ...issueSignals];
    const customerRefs = [...new Set(signals.flatMap(signal => signal.customerRefs))];
    const hypotheses = signals.flatMap(signal => signal.hypothesis ?? []);
    const isHypothesis = hypotheses.length > 0;
    const failureReasons = [...new Set(signals.flatMap(signal => signal.failureReasons))];
    const demand = failureReasons.length ? failureDemand
      : customerRefs.length || isHypothesis ? valueDemand : inventory;

    if (demand === valueDemand && release) {
      for (const ref of customerRefs) {
        if (!requests.has(ref)) requests.set(ref, release);
      }
      for (const item of hypotheses) {
        if (!shippedHypotheses.has(item.ref)) shippedHypotheses.set(item.ref, release);
      }
    }

    for (const { at, hypothesis, outcome } of signals) {
      if (hypothesis) {
        const state = hypothesisStates.get(hypothesis.ref) ?? {
          ref: hypothesis.ref, deadline: null, status: 'open', deadlineAt: '', statusAt: ''
        };
        if (hypothesis.deadline && at >= state.deadlineAt) {
          state.deadline = hypothesis.deadline;
          state.deadlineAt = at;
        }
        if (hypothesis.status && at >= state.statusAt) {
          state.status = hypothesis.status;
          state.statusAt = at;
        }
        hypothesisStates.set(state.ref, state);
      }
      if (outcome) {
        const previous = outcomeStates.get(outcome.ref);
        const state = previous && previous.at > at ? previous : { ...outcome, at };
        state.release = previous?.release ?? (demand === valueDemand ? release : null);
        outcomeStates.set(outcome.ref, state);
      }
    }

    entries.push({
      id: first.id, title: prRecord && available(prRecord) && prRecord.title ? prRecord.title : first.title,
      date: first.date, pr, commits: members.map(change => change.id), release,
      demand, failureReasons, issueRefs, customerRefs, hypotheses: [...new Set(hypotheses.map(item => item.ref))],
      outcomes: [...new Set(signals.flatMap(signal => signal.outcome ? [signal.outcome.ref] : []))],
      costs: Object.fromEntries(costKeys.map(key => [
        key, primarySignals.map(signal => signal.costs[key]).find(cost => cost !== null) ?? null
      ]))
    });
  }

  const hypotheses = [...hypothesisStates.values()].map(({ ref, deadline, status }) => ({
    ref, deadline, status, expired: status === 'open' && deadline !== null && deadline < asOf
  }));
  const outcomes = [...outcomeStates.values()].filter(item => item.release && item.status === 'validated');
  const byRelease = new Map();
  for (const entry of entries) {
    if (!byRelease.has(entry.release)) byRelease.set(entry.release, []);
    byRelease.get(entry.release).push(entry);
  }
  const releases = Array.from(byRelease, ([name, rows]) => ({
    name,
    ...rollup(
      rows,
      [...requests.values()].filter(release => release === name),
      [...shippedHypotheses.values()].filter(release => release === name),
      outcomes.filter(item => item.release === name)
    )
  }));
  return {
    id, name, asOf, partialHistory,
    ...rollup(entries, [...requests.keys()], [...shippedHypotheses.keys()], outcomes),
    hypotheses,
    expiredHypotheses: hypotheses.filter(item => item.expired),
    releases,
    entries: entries.map(entry => ({
      ...entry,
      costs: Object.fromEntries(costKeys.map(key => [
        key, entry.costs[key] === null ? null : dollars(entry.costs[key])
      ]))
    }))
  };
}
