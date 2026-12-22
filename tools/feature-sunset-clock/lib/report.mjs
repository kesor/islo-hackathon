const FIELDS = [
  'key', 'launch_commit', 'launch_date', 'deadline', 'deadline_source', 'hypothesis', 'metric',
  'exposed_accounts', 'adopted_accounts', 'adoption_rate', 'adopted_on', 'adopted_before_deadline',
  'arr_touched', 'requesting_accounts', 'requesters_who_used', 'failure_demand_commits', 'failure_demand_lines',
  'spend_share', 'ci_minutes_share', 'ci_cost_share', 'ai_review_cost_share', 'carrying_cost',
  'days_overdue', 'verdict', 'reasons',
]

const percent = value => `${(value * 100).toFixed(1)}%`
const json = value => `${JSON.stringify(value, null, 2)}\n`
const markdown = value => String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replace(/[\\|`*_\[\]]/g, '\\$&').replace(/[\r\n]+/g, ' ')

function csv(value) {
  let cell = Array.isArray(value) ? value.join(' | ') : String(value ?? '')
  if (typeof value === 'string' && /^[\s]*[=+@-]|^[\r\n\t]/.test(cell)) cell = `'${cell}`
  return /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell
}

export function verifyReport(report) {
  if (!report?.as_of || !Array.isArray(report.features) ||
      !Array.isArray(report.team_summary?.adoption_throughput_per_quarter) ||
      !Number.isSafeInteger(report.team_summary.expired_unadopted) || report.team_summary.expired_unadopted < 0) {
    throw new Error('Input is not a Feature Sunset Clock report')
  }
  if (report.features.filter(feature => feature.verdict === 'sunset-candidate').length !== report.team_summary.expired_unadopted) {
    throw new Error('Report sunset candidate count does not match its features')
  }
  return report
}

export function renderReport(report, format) {
  if (format === 'json') return json(report)
  if (format === 'csv') {
    return [FIELDS.join(','), ...report.features.map(feature =>
      FIELDS.map(field => csv(feature[field])).join(',')), ''].join('\n')
  }
  if (format !== 'md') throw new Error('Invalid --format. Use md, json, or csv')
  const summary = report.team_summary
  return [
    `# Feature Sunset Clock · ${markdown(report.as_of)}`, '',
    `${summary.features_live} shipped flags · ${summary.expired_unadopted} sunset candidates · ${summary.adopted_before_deadline} adopted on time`,
    `Estimated carrying cost ${summary.carrying_cost_total.toFixed(2)} · ARR touched ${summary.arr_touched ?? '—'}`, '',
    '| Quarter | Shipped | Adopted by deadline |',
    '| --- | ---: | ---: |',
    ...summary.adoption_throughput_per_quarter.map(row =>
      `| ${row.quarter} | ${row.shipped} | ${row.adopted_before_deadline} |`),
    '',
    '| Feature | Verdict | Deadline | Adopted / exposed | Requesters who used | ARR touched | Fix commits | Carrying cost | Reason |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
    ...report.features.map(feature =>
      `| ${markdown(feature.key)} | ${feature.verdict} | ${feature.deadline} | ${feature.adopted_accounts} / ${feature.exposed_accounts} (${percent(feature.adoption_rate)}) | ${feature.requesters_who_used} / ${feature.requesting_accounts} | ${feature.arr_touched ?? '—'} | ${feature.failure_demand_commits} | ${feature.carrying_cost.toFixed(2)} | ${markdown(feature.reasons.join(' '))} |`),
    '',
  ].join('\n')
}
