import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { csvRows, day, policyFrom, usageFile } from '../lib/inputs.mjs'
import { judge } from '../lib/judge.mjs'

const hash = '1'.repeat(40)
const feature = (key, date = '2026-06-01') => ({ key, launch_commit: hash, launch_date: date })
const policy = overrides => policyFrom({
  default_deadline_days: 30, min_exposed_accounts: 4, adoption_threshold: 0.25,
  flag_patterns: ['flag\\("([^"]+)"\\)'], fix_subject_pattern: '^fix', ...overrides,
})
const event = (account, date, adopted = false, key = 'flag') => ({ account, key, date, adopted })
const exposed = date => ['a', 'b', 'c', 'd'].map(account => event(account, date))
function report({ usage = [], features = [feature('flag')], changes = [], asOf = '2026-07-12', overrides, ...inputs } = {}) {
  return judge({ registry: { features, changes, policy: policy(overrides) }, usage, asOf, ...inputs })
}

test('unique accounts and UTC day-end snapshots determine the first on-time crossing', () => {
  const data = report({ usage: [
    event('future', '2026-07-20', true),
    ...exposed('2026-06-15'),
    event('a', '2026-06-01', true),
    event('a', '2026-06-14', true),
    event('a', '2026-06-14', true),
    event('past', '2026-05-31', true),
    ...['e', 'f'].map(account => event(account, '2026-07-05')),
  ] })
  const result = data.features[0]
  assert.equal(result.exposed_accounts, 6)
  assert.equal(result.adopted_accounts, 1)
  assert.equal(result.adoption_rate, 1 / 6)
  assert.equal(result.adopted_on, '2026-06-15')
  assert.equal(result.adopted_before_deadline, true)
  assert.equal(result.verdict, 'keep')
  assert.deepEqual(data.team_summary.adoption_throughput_per_quarter, [
    { quarter: '2026-Q2', shipped: 1, adopted_before_deadline: 1 },
    { quarter: '2026-Q3', shipped: 0, adopted_before_deadline: 0 },
  ])
  const sameDayDilution = report({ usage: [
    event('a', '2026-06-30', true), ...exposed('2026-06-30'), event('e', '2026-06-30'),
  ] }).features[0]
  assert.equal(sameDayDilution.verdict, 'sunset-candidate')
  assert.equal(sameDayDilution.adopted_on, null)
})

test('the deadline is inclusive and crossing is counted in its own quarter', () => {
  const data = report({ usage: [...exposed('2026-06-28'), event('b', '2026-07-01', true)] })
  assert.equal(data.features[0].deadline, '2026-07-01')
  assert.equal(data.features[0].adopted_before_deadline, true)
  assert.deepEqual(data.team_summary.adoption_throughput_per_quarter, [
    { quarter: '2026-Q2', shipped: 1, adopted_before_deadline: 0 },
    { quarter: '2026-Q3', shipped: 0, adopted_before_deadline: 1 },
  ])
})

test('verdict boundaries distinguish open clocks, grace, insufficient exposure and late adoption', () => {
  const data = (asOf, usage, overrides) => report({ asOf, usage, overrides }).features[0]
  assert.equal(data('2026-07-01', []).verdict, 'clock-running')
  assert.equal(data('2026-07-02', [], { grace_days: 2 }).verdict, 'extend')
  assert.equal(data('2026-07-03', exposed('2026-06-28'), { grace_days: 2 }).verdict, 'extend')
  assert.equal(data('2026-07-04', [], { grace_days: 2 }).verdict, 'insufficient-exposure')
  assert.equal(data('2026-07-04', exposed('2026-06-28'), { grace_days: 2 }).verdict, 'sunset-candidate')
  const late = data('2026-07-04', [...exposed('2026-06-28'), event('c', '2026-07-03', true)])
  assert.equal(late.verdict, 'keep')
  assert.equal(late.adopted_before_deadline, false)
  assert.match(late.reasons[0], /after the deadline/)
  assert.deepEqual(report({ features: [feature('future', '2026-08-01')] }).features, [])
})

test('PR annotations and linked requester accounts use optional exports and strip personal fields', () => {
  const data = report({
    features: [feature('flag'), feature('next')],
    usage: [
      event('a', '2026-06-21', true),
      event('b', '2026-06-21'),
      event('a', '2026-06-22', true, 'next'),
      event('c', '2026-06-22', true, 'next'),
    ],
    accounts: [{ account_id: 'a', arr: 500 }, { account_id: 'b', arr: 5000 }, { account_id: 'c', arr: 900 }],
    prs: {
      pull_requests: [{
        merge_commit_sha: hash,
        author: { name: 'Fictional Maintainer', email: 'fixture@example.test' },
        body: 'Refs #101\nSee https://support.example.test/requests/42.\n' +
          'Hypothesis: Accounts will use saved views. Fictional Maintainer @helper fixture@example.test\n' +
          'Metric: Saved view use\nDeadline: 2026-06-29',
        linked_issues: [{ number: 102, requesting_accounts: ['a', 'missing'] }],
      }],
      issues: [{ number: 101, requesting_accounts: ['a', 'b'] },
        { url: 'https://support.example.test/requests/42', requesting_accounts: ['c'] }],
    },
  })
  const flag = data.features.find(item => item.key === 'flag')
  assert.equal(flag.deadline, '2026-06-29')
  assert.equal(flag.deadline_source, 'pr')
  assert.equal(flag.metric, 'Saved view use')
  assert.equal(flag.requesting_accounts, 4)
  assert.equal(flag.requesters_who_used, 1)
  assert.equal(flag.arr_touched, 500)
  assert.equal(data.team_summary.arr_touched, 1400)
  assert.match(flag.hypothesis, /Accounts will use saved views/)
  assert.doesNotMatch(JSON.stringify(data), /Fictional Maintainer|fixture@example\.test|@helper|requesting_accounts":\[/)
  const invalid = report({ prs: [{ merge_commit: hash, body: 'Deadline: 2026-05-31' }] }).features[0]
  assert.equal(invalid.deadline_source, 'policy')
  assert.match(invalid.reasons[1], /invalid/)
})

test('spend is allocated once per day and sunset rank breaks ties by lower ARR', () => {
  const keys = ['high-cost', 'high-arr', 'low-arr']
  const data = report({
    features: keys.map(key => feature(key)),
    overrides: { adoption_threshold: 0.5, ci_cost_per_minute: 1, failure_demand_cost_per_commit: 5 },
    usage: keys.flatMap((key, index) => [
      event('a' + index, '2026-06-15', true, key),
      ...['b', 'c', 'd'].map(account => event(account, '2026-06-15', false, key)),
    ]),
    accounts: keys.map((_, index) => ({ account_id: 'a' + index, arr: [40, 100, 10][index] })),
    changes: [
      { date: '2026-06-20', failure_demand: true, touches: keys.map(key => ({ key, lines: 7 })) },
      { date: '2026-06-20', failure_demand: false, touches: [{ key: 'high-cost', lines: 20 }] },
      { date: '2026-07-13', failure_demand: true, touches: [{ key: 'high-arr', lines: 40 }] },
    ],
    spend: [{ date: '2026-06-20', ci_minutes: 12, ai_review_cost: 8 }, { date: '2026-06-21', ci_minutes: 200, ai_review_cost: 300 }],
  })
  assert.deepEqual(data.features.map(item => [item.key, item.carrying_cost, item.failure_demand_commits, item.failure_demand_lines]), [
    ['high-cost', 15, 1, 7], ['low-arr', 10, 1, 7], ['high-arr', 10, 1, 7],
  ])
  assert.equal(data.team_summary.carrying_cost_total, 35)
})

test('CSV and NDJSON usage support flag keys, distinct event kinds, BOM and timestamp offsets', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'sunset-usage-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  assert.deepEqual(csvRows('\uFEFFaccount_id,segment\r\na,"one, ""two""\nthree"\r\n', 'csv'), [{ account_id: 'a', segment: 'one, "two"\nthree' }])
  assert.throws(() => csvRows('a,b\n"untidy"x,z', 'csv'), /invalid CSV/)
  assert.throws(() => day('2026-02-29', 'date'), /invalid date/)
  const csv = join(dir, 'usage.csv')
  const ndjson = join(dir, 'usage.ndjson')
  writeFileSync(csv, 'account_id,event,flag_key,timestamp\r\nacct-1,exposed,flag,2026-06-01T23:30:00-02:00\r\nacct-2,flag,,2026-06-02\r\n')
  writeFileSync(ndjson, '\uFEFF{"account_id":"acct-1","flag_key":"flag","kind":"exposure","timestamp":"2026-06-02"}\n' +
    '{"account_id":"acct-2","event":"flag","timestamp":"2026-06-02T02:00:00Z"}\n')
  const expected = [event('acct-1', '2026-06-02'), event('acct-2', '2026-06-02', true)]
  assert.deepEqual(await usageFile(csv), expected)
  assert.deepEqual(await usageFile(ndjson), expected)
  writeFileSync(ndjson, '{"account_id":"acct","event":"flag","timestamp":"2026-15-02"}\n')
  await assert.rejects(usageFile(ndjson), /invalid date/)
})
