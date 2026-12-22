import { readFile } from 'node:fs/promises'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
export const FLAG = /^[\w][\w.:-]*(?:\/[\w.:-]+)*$/
export const COMMIT = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/i
const DAY_MS = 86400000

export function day(value, label, allowTime = false) {
  if (typeof value !== 'string' || (!DATE.test(value) && !(allowTime && TIMESTAMP.test(value)))) {
    throw new Error(`${label} must be an ISO date${allowTime ? ' or a timestamp with a timezone' : ''}`)
  }
  const calendarDay = value.slice(0, 10)
  const time = Date.parse(value)
  if (!Number.isFinite(time) || new Date(Date.parse(calendarDay)).toISOString().slice(0, 10) !== calendarDay) {
    throw new Error(`${label} is an invalid date`)
  }
  const result = new Date(time).toISOString().slice(0, 10)
  if (!DATE.test(result)) throw new Error(`${label} falls outside the supported calendar`)
  return result
}

export function addDays(date, count) {
  return day(new Date(Date.parse(date) + count * DAY_MS).toISOString(), 'deadline', true)
}

export function daysBetween(start, end) {
  return (Date.parse(end) - Date.parse(start)) / DAY_MS
}

export function quarter(date) {
  return `${date.slice(0, 4)}-Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`
}

export function nonnegative(value, label) {
  if (!['number', 'string'].includes(typeof value) || String(value).trim() === '') {
    throw new Error(`${label} must be a nonnegative number`)
  }
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) throw new Error(`${label} must be a nonnegative number`)
  return number
}

export function policyFrom(input) {
  const {
    default_deadline_days = 90, adoption_threshold = 0.10, min_exposed_accounts = 20,
    grace_days = 0, flag_patterns, flag_path_pattern = null, fix_subject_pattern,
    ci_cost_per_minute = 0.10, failure_demand_cost_per_commit = 100,
  } = input
  for (const [field, value, max] of [
    ['default_deadline_days', default_deadline_days, 36500],
    ['min_exposed_accounts', min_exposed_accounts, Number.MAX_SAFE_INTEGER],
    ['grace_days', grace_days, 36500],
  ]) {
    if (!Number.isSafeInteger(value) || value < 0 || value > max || (field === 'min_exposed_accounts' && value < 1)) {
      throw new Error(`Invalid policy field ${field}`)
    }
  }
  if (!Number.isFinite(adoption_threshold) || adoption_threshold <= 0 || adoption_threshold > 1) {
    throw new Error('adoption_threshold must be greater than 0 and at most 1')
  }
  if (!Array.isArray(flag_patterns) || !flag_patterns.length ||
      flag_patterns.some(pattern => typeof pattern !== 'string' || !pattern.trim())) {
    throw new Error('flag_patterns must contain declaration regexes with a key capture')
  }
  if (typeof fix_subject_pattern !== 'string' || !fix_subject_pattern.trim()) {
    throw new Error('fix_subject_pattern must be a nonempty regex')
  }
  for (const pattern of [...flag_patterns, fix_subject_pattern]) new RegExp(pattern, 'i')
  if (flag_path_pattern !== null && (typeof flag_path_pattern !== 'string' || !flag_path_pattern.trim())) {
    throw new Error('flag_path_pattern must be a nonempty regex or null')
  }
  if (flag_path_pattern !== null) new RegExp(flag_path_pattern, 'i')
  return {
    default_deadline_days, adoption_threshold, min_exposed_accounts, grace_days,
    flag_patterns: [...flag_patterns], flag_path_pattern, fix_subject_pattern,
    ci_cost_per_minute: nonnegative(ci_cost_per_minute, 'ci_cost_per_minute'),
    failure_demand_cost_per_commit: nonnegative(failure_demand_cost_per_commit, 'failure_demand_cost_per_commit'),
  }
}

export async function jsonFile(path) {
  try {
    return JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''))
  } catch (error) {
    throw new Error(`${path}: ${error.message}`)
  }
}

export function csvRows(text, source, required = []) {
  const records = []
  const tokens = /"((?:[^"]|"")*)"|([^",\r\n]+)|,|\r\n|[\n\r]|"/gy
  const input = text.replace(/^\uFEFF/, '')
  let row = []
  let field = ''
  let hasField = false
  let position = 0
  function finishRow() {
    if (row.length || hasField) records.push([...row, field])
    row = []
    field = ''
    hasField = false
  }
  while (position < input.length) {
    const match = tokens.exec(input)
    if (!match) throw new Error(`${source}: invalid CSV near record ${records.length + 1}`)
    position = tokens.lastIndex
    const [token, quoted, unquoted] = match
    if (token === ',') {
      row.push(field)
      field = ''
      hasField = false
    } else if (/^[\r\n]/.test(token)) {
      finishRow()
    } else {
      if (hasField || token === '"') throw new Error(`${source}: invalid CSV near record ${records.length + 1}`)
      field = quoted === undefined ? unquoted.trim() : quoted.replaceAll('""', '"')
      hasField = true
    }
  }
  finishRow()
  const columns = records.shift()
  if (!columns?.length || columns.some(column => !column) || new Set(columns).size !== columns.length) {
    throw new Error(`${source}: expected unique CSV column names`)
  }
  const missing = required.filter(column => !columns.includes(column))
  if (missing.length) throw new Error(`${source}: missing CSV column(s) ${missing.join(', ')}`)
  return records.map((values, index) => {
    if (values.length !== columns.length) throw new Error(`${source}: wrong field count in record ${index + 2}`)
    return Object.fromEntries(columns.map((column, index) => [column, values[index]]))
  })
}

export async function tableFile(path, required) {
  return path ? csvRows(await readFile(path, 'utf8'), path, required) : []
}

const ADOPTION = /^(?:adopt|adopted|adoption|use|used|usage|successful[_ -]?use)$/i
const EXPOSURE = /^(?:expose|exposed|exposure|impression|view|seen)$/i

export async function usageFile(path) {
  const input = (await readFile(path, 'utf8')).replace(/^\uFEFF/, '')
  const rows = /\.(?:ndjson|jsonl|json)$/i.test(path) || input.trimStart().startsWith('{')
    ? input.split(/\r?\n/).flatMap((line, index) => {
      if (!line.trim()) return []
      try {
        return [[JSON.parse(line), `${path}:${index + 1}`]]
      } catch (error) {
        throw new Error(`${path}:${index + 1}: ${error.message}`)
      }
    })
    : csvRows(input, path, ['account_id', 'timestamp']).map((row, index) => [row, `${path}:${index + 2}`])
  return rows.map(([row, label]) => {
    const account = row?.account_id
    const explicitKey = row?.flag_key || row?.flag || row?.feature_key
    const key = explicitKey || row?.event
    const kind = row?.kind || row?.type || (explicitKey && row?.event !== explicitKey ? row?.event : '') || 'adopted'
    if (typeof account !== 'string' || !account.trim() || typeof key !== 'string' || !FLAG.test(key)) {
      throw new Error(`${label}: usage requires account_id and a feature flag key`)
    }
    if (typeof kind !== 'string' || (!ADOPTION.test(kind) && !EXPOSURE.test(kind))) {
      throw new Error(`${label}: use an exposure or adoption event kind`)
    }
    return { account: account.trim(), key, date: day(row.timestamp, label, true), adopted: ADOPTION.test(kind) }
  })
}
