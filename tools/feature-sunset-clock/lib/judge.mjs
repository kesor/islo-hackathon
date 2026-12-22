import { COMMIT, FLAG, addDays, day, daysBetween, nonnegative, policyFrom, quarter } from './inputs.mjs'

const money = amount => Number(amount.toFixed(2))
const byDate = (left, right) => left.date.localeCompare(right.date)

function issueId(reference) {
  const value = typeof reference === 'object' && reference !== null
    ? reference.url ?? reference.id ?? reference.number ?? reference.key
    : reference
  if (typeof value !== 'string' && typeof value !== 'number') return null
  return String(value).trim().toLowerCase().replace(/^#/, '').replace(/\/$/, '') || null
}

function requesterIds(issue) {
  return Array.isArray(issue?.requesting_accounts)
    ? issue.requesting_accounts.map(account => typeof account === 'string' ? account.trim() : '').filter(Boolean)
    : []
}

function annotationCleaner(input) {
  const known = new Set()
  const personal = /^(?:(?:author|committer|reviewer|assignee|actor|user)(?:s|_.*)?|(?:full_?|display_?|first_?|last_?)?name|(?:.*_)?(?:email|login|username|handle))$/i
  function collect(value, privateField = false) {
    if (typeof value === 'string' && privateField && value.trim()) known.add(value.trim())
    if (Array.isArray(value)) {
      for (const entry of value) collect(entry, privateField)
    } else if (value && typeof value === 'object') {
      for (const [field, child] of Object.entries(value)) collect(child, privateField || personal.test(field))
    }
  }
  collect(input)
  const terms = [...known].sort((a, b) => b.length - a.length)
    .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const matches = terms.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${terms.join('|')})(?![\\p{L}\\p{N}_])`, 'giu') : null
  return value => {
    if (!value) return null
    const plain = value.replace(/[\w.+%'-]+@[\w.-]+\.[a-z]{2,}/gi, '[redacted]')
      .replace(/(?<![\w@])@[\w-]+/g, '[redacted]')
    return matches ? plain.replace(matches, '[redacted]') : plain
  }
}

function pullRequestIndex(input) {
  if (input === undefined) return new Map()
  const prs = Array.isArray(input) ? input : input?.pull_requests ?? input?.prs
  if (!Array.isArray(prs)) throw new Error('PR export must be an array or contain pull_requests')
  const issues = input.issues ?? []
  if (!Array.isArray(issues)) throw new Error('PR export issues must be an array')
  const issueAccounts = new Map()
  for (const issue of issues) {
    for (const identifier of [issueId(issue), issueId(issue?.number), issueId(issue?.key)]) {
      if (!identifier) continue
      const accounts = issueAccounts.get(identifier) ?? new Set()
      for (const account of requesterIds(issue)) accounts.add(account)
      issueAccounts.set(identifier, accounts)
    }
  }
  const clean = annotationCleaner(input)
  const index = new Map()
  for (const pr of prs) {
    const hash = pr?.merge_commit_sha ?? pr?.merge_commit ?? pr?.mergeCommit?.oid ?? pr?.launch_commit
    const commits = Array.isArray(pr?.commits) ? pr.commits : []
    const body = typeof pr?.body === 'string' ? pr.body : ''
    const annotation = label => body.match(new RegExp(`^[ \\t]*${label}:[ \\t]*([^\\r\\n]+)`, 'im'))?.[1].trim()
    const references = [pr?.linked_issues, pr?.support_links].filter(Array.isArray).flat()
    for (const match of body.matchAll(/\b(?:refs?|closes?|fixes?|resolves?)\s+#(\d+)\b/gi)) references.push(match[1])
    for (const match of body.matchAll(/https?:\/\/[^\s<>()\[\],]+/g)) references.push(match[0].replace(/[.;!?]+$/, ''))
    const requesters = new Set()
    for (const reference of references) {
      for (const account of requesterIds(reference)) requesters.add(account)
      for (const account of issueAccounts.get(issueId(reference)) ?? []) requesters.add(account)
    }
    const entry = {
      hypothesis: clean(annotation('Hypothesis')),
      metric: clean(annotation('Metric')),
      deadline: annotation('Deadline'),
      requesters,
    }
    for (const commit of commits) {
      const sha = commit?.sha ?? commit?.oid ?? commit
      if (typeof sha === 'string' && COMMIT.test(sha) && !index.has(sha.toLowerCase())) index.set(sha.toLowerCase(), entry)
    }
    if (typeof hash === 'string' && COMMIT.test(hash)) index.set(hash.toLowerCase(), entry)
  }
  return index
}

function accountArr(rows) {
  if (rows === undefined) return null
  const arr = new Map()
  for (const row of rows) {
    const id = row.account_id?.trim()
    if (!id) throw new Error('Accounts CSV requires account_id')
    if (arr.has(id)) throw new Error('Accounts CSV contains a duplicate account_id')
    arr.set(id, row.arr === '' ? 0 : nonnegative(row.arr, 'account ARR'))
  }
  return arr
}

function groupUsage(usage) {
  const byFeature = new Map()
  for (const entry of usage) {
    if (!byFeature.has(entry.key)) byFeature.set(entry.key, [])
    byFeature.get(entry.key).push(entry)
  }
  for (const events of byFeature.values()) events.sort(byDate)
  return byFeature
}

function adoption(events, launch, asOf, deadline, policy) {
  const exposed = new Set()
  const adopted = new Set()
  const history = []
  for (const event of events ?? []) {
    if (event.date < launch) continue
    if (event.date > asOf) break
    exposed.add(event.account)
    if (event.adopted) adopted.add(event.account)
    const snapshot = {
      date: event.date,
      exposed_accounts: exposed.size,
      adopted_accounts: adopted.size,
      adoption_rate: adopted.size / exposed.size,
    }
    if (history.at(-1)?.date === event.date) history[history.length - 1] = snapshot
    else history.push(snapshot)
  }
  const qualifies = snapshot => snapshot.exposed_accounts >= policy.min_exposed_accounts &&
    snapshot.adoption_rate >= policy.adoption_threshold
  const latest = history.at(-1) ?? { exposed_accounts: 0, adopted_accounts: 0, adoption_rate: 0 }
  const reached = history.find(qualifies)?.date ?? null
  return {
    history, adopted, reached,
    beforeDeadline: reached !== null && reached <= deadline,
    nowQualifies: qualifies(latest),
    exposedCount: latest.exposed_accounts,
    adoptionRate: latest.adoption_rate,
  }
}

function costs(changes, spendRows, asOf, policy) {
  const touchesByDate = new Map()
  const byFeature = new Map()
  for (const change of changes) {
    const date = day(change.date, 'change date')
    if (date > asOf) continue
    const weights = touchesByDate.get(date) ?? new Map()
    const seen = new Set()
    for (const { key, lines } of change.touches) {
      if (!FLAG.test(key) || seen.has(key) || !Number.isSafeInteger(lines) || lines < 0) {
        throw new Error('Invalid feature touch in scan data')
      }
      seen.add(key)
      weights.set(key, (weights.get(key) ?? 0) + 1)
      if (!byFeature.has(key)) byFeature.set(key, { commits: 0, lines: 0, minutes: 0, ai: 0 })
      if (change.failure_demand === true) {
        const cost = byFeature.get(key)
        cost.commits += 1
        cost.lines += lines
      }
    }
    touchesByDate.set(date, weights)
  }
  for (const row of spendRows) {
    const date = day(row.date, 'spend date')
    const minutes = nonnegative(row.ci_minutes, 'ci_minutes')
    const ai = nonnegative(row.ai_review_cost, 'ai_review_cost')
    const weights = touchesByDate.get(date)
    if (!weights?.size) continue
    const total = [...weights.values()].reduce((sum, weight) => sum + weight, 0)
    for (const [key, weight] of weights) {
      const cost = byFeature.get(key)
      cost.minutes += minutes * weight / total
      cost.ai += ai * weight / total
    }
  }
  return key => {
    const cost = byFeature.get(key) ?? { commits: 0, lines: 0, minutes: 0, ai: 0 }
    const ciCost = cost.minutes * policy.ci_cost_per_minute
    const spend = cost.ai + ciCost
    return {
      failure_demand_commits: cost.commits,
      failure_demand_lines: cost.lines,
      spend_share: money(spend),
      ci_minutes_share: money(cost.minutes),
      ci_cost_share: money(ciCost),
      ai_review_cost_share: money(cost.ai),
      carrying_cost: money(spend + cost.commits * policy.failure_demand_cost_per_commit),
    }
  }
}

function disposition(state, asOf, deadline, policy) {
  if (state.beforeDeadline) return ['keep', 'Adoption met the exposure floor and threshold by the deadline.']
  if (asOf <= deadline) return ['clock-running', 'The observation window is open.']
  if (state.nowQualifies) return ['keep', 'Adoption met the target after the deadline.']
  if (asOf <= addDays(deadline, policy.grace_days)) return ['extend', 'The policy grace period is open.']
  if (state.exposedCount < policy.min_exposed_accounts) {
    return ['insufficient-exposure', `Only ${state.exposedCount} distinct accounts were exposed. The minimum is ${policy.min_exposed_accounts}.`]
  }
  return ['sunset-candidate', 'The deadline passed with enough exposure and adoption below the target.']
}

function throughput(features, asOf) {
  const quarters = new Map()
  const first = features.map(feature => feature.launch_date).sort()[0] ?? asOf
  let year = Number(first.slice(0, 4))
  let period = Number(quarter(first).at(-1))
  const current = quarter(asOf)
  for (;;) {
    const key = `${String(year).padStart(4, '0')}-Q${period}`
    quarters.set(key, { quarter: key, shipped: 0, adopted_before_deadline: 0 })
    if (key === current) break
    period += 1
    if (period === 5) {
      year += 1
      period = 1
    }
  }
  for (const feature of features) {
    quarters.get(quarter(feature.launch_date)).shipped += 1
    if (feature.adopted_before_deadline) quarters.get(quarter(feature.adopted_on)).adopted_before_deadline += 1
  }
  return [...quarters.values()]
}

export function judge({ registry, usage, accounts, spend = [], prs, asOf }) {
  const policy = policyFrom(registry.policy)
  const asOfDate = day(asOf, 'as-of')
  const arr = accountArr(accounts)
  const metadata = pullRequestIndex(prs)
  const usageByFeature = groupUsage(usage)
  const getCost = costs(registry.changes, spend, asOfDate, policy)
  const allAdopted = new Set()
  const arrFor = ids => arr && money(Array.from(ids, id => arr.get(id) ?? 0).reduce((sum, value) => sum + value, 0))
  const features = []
  const keys = new Set()
  for (const { key, launch_commit: hash, launch_date: launch } of registry.features) {
    if (typeof key !== 'string' || !FLAG.test(key) || typeof hash !== 'string' || !COMMIT.test(hash) || keys.has(key)) {
      throw new Error('Invalid or duplicate feature in scan data')
    }
    keys.add(key)
    if (day(launch, 'launch date') > asOfDate) continue
    const pr = metadata.get(hash.toLowerCase())
    let deadline = addDays(launch, policy.default_deadline_days)
    let deadline_source = 'policy'
    const notes = []
    if (pr?.deadline) {
      try {
        const override = day(pr.deadline, 'PR deadline')
        if (override < launch) throw new Error('Deadline precedes launch')
        deadline = override
        deadline_source = 'pr'
      } catch {
        notes.push('The PR deadline was invalid. Applied the policy deadline.')
      }
    }
    const state = adoption(usageByFeature.get(key), launch, asOfDate, deadline, policy)
    const [verdict, reason] = disposition(state, asOfDate, deadline, policy)
    for (const id of state.adopted) allAdopted.add(id)
    const requesters = pr?.requesters ?? new Set()
    features.push({
      key,
      launch_commit: hash,
      launch_date: launch,
      deadline,
      deadline_source,
      hypothesis: pr?.hypothesis ?? null,
      metric: pr?.metric ?? 'Distinct adopted accounts / distinct exposed accounts',
      exposed_accounts: state.exposedCount,
      adopted_accounts: state.adopted.size,
      adoption_rate: state.adoptionRate,
      adopted_on: state.reached,
      adopted_before_deadline: state.beforeDeadline,
      arr_touched: arrFor(state.adopted),
      requesting_accounts: requesters.size,
      requesters_who_used: [...requesters].filter(id => state.adopted.has(id)).length,
      ...getCost(key),
      days_overdue: Math.max(0, daysBetween(deadline, asOfDate)),
      verdict,
      reasons: [reason, ...notes],
      adoption_history: state.history,
    })
  }
  features.sort((a, b) => Number(b.verdict === 'sunset-candidate') - Number(a.verdict === 'sunset-candidate') ||
    b.carrying_cost - a.carrying_cost || (a.arr_touched ?? 0) - (b.arr_touched ?? 0) || a.key.localeCompare(b.key))
  return {
    as_of: asOfDate,
    policy,
    team_summary: {
      features_live: features.length,
      clocks_running: features.filter(feature => feature.verdict === 'clock-running').length,
      adopted_before_deadline: features.filter(feature => feature.adopted_before_deadline).length,
      expired_unadopted: features.filter(feature => feature.verdict === 'sunset-candidate').length,
      extended: features.filter(feature => feature.verdict === 'extend').length,
      adoption_throughput_per_quarter: throughput(features, asOfDate),
      carrying_cost_total: money(features.reduce((total, feature) => total + feature.carrying_cost, 0)),
      arr_touched: arrFor(allAdopted),
    },
    features,
  }
}
