import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { finished } from 'node:stream/promises'
import { COMMIT, FLAG, day } from './inputs.mjs'

const RECORD_SEPARATOR = /\0\x1e(?=[a-f0-9]{40}(?:[a-f0-9]{24})?\0)/g
const STATS = /^(\d+|-)\t(\d+|-)\t([\s\S]*)$/
const LOG_ARGS = [
  'log', '--reverse', '--first-parent', '--diff-merges=first-parent', '--format=%x00%x1e%H%x00%cI%x00%s%x00',
  '--numstat', '-z', '--patch', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv',
  '--find-renames', '--',
]

function parseCommit(record) {
  const tokens = record.split('\0')
  const [hash, timestamp, subject] = tokens.splice(0, 3)
  if (!COMMIT.test(hash)) throw new Error('Git log contains an invalid commit header')
  const date = day(timestamp, 'git commit timestamp', true)
  const files = []
  while (tokens.length) {
    const token = tokens.shift().replace(/^\n/, '')
    if (!token) continue
    if (token.startsWith('diff --git ')) {
      const patches = token.split(/(?:^|\n)diff --git /).slice(1)
      if (patches.length !== files.length) throw new Error(`Git patch and numstat differ for ${hash}`)
      patches.forEach((patch, index) => {
        const firstHunk = patch.indexOf('\n@@ ')
        if (firstHunk !== -1) {
          files[index].added = patch.slice(firstHunk).split('\n')
            .filter(line => line.startsWith('+')).map(line => line.slice(1))
        }
      })
      break
    }
    const fields = STATS.exec(token)
    if (!fields) throw new Error(`Invalid git numstat in ${hash}`)
    const renamed = fields[3] === ''
    const previous = renamed ? tokens.shift() : null
    const path = renamed ? tokens.shift() : fields[3]
    if (!path || (renamed && !previous)) throw new Error(`Invalid git path in ${hash}`)
    files.push({ path, previous, lines: (Number(fields[1]) || 0) + (Number(fields[2]) || 0), added: [] })
  }
  return { hash, date, subject, files }
}

async function* commits(source) {
  let pending = ''
  let printable
  let first = true
  for await (const chunk of source) {
    pending += printable ? chunk.replaceAll('␀', '\0').replaceAll('␞', '\x1e') : chunk
    if (printable === undefined) {
      if (pending.length < 2) continue
      printable = pending.startsWith('␀␞')
      if (printable) pending = pending.replaceAll('␀', '\0').replaceAll('␞', '\x1e')
    }
    let offset = 0
    for (const match of pending.matchAll(RECORD_SEPARATOR)) {
      const record = pending.slice(offset, match.index)
      if (first) {
        if (record.trim()) throw new Error('Expected the Feature Sunset Clock git log format')
        first = false
      } else {
        yield parseCommit(record)
      }
      offset = match.index + match[0].length
    }
    pending = pending.slice(offset)
  }
  if (first && pending.trim()) throw new Error('Expected the Feature Sunset Clock git log format')
  if (!first) yield parseCommit(pending)
}

async function* repositoryLog(repo) {
  const process = spawn('git', ['-C', repo, ...LOG_ARGS], { stdio: ['ignore', 'pipe', 'pipe'] })
  let errorOutput = ''
  process.stderr.setEncoding('utf8').on('data', chunk => { errorOutput += chunk })
  let failedToStart
  const exitCode = new Promise(resolve => {
    process.on('error', error => { failedToStart = error })
    process.on('close', resolve)
  })
  try {
    yield* process.stdout.setEncoding('utf8')
    if (await exitCode !== 0) throw new Error(failedToStart?.message || errorOutput.trim() || 'git log failed')
  } finally {
    if (process.exitCode === null && process.signalCode === null) process.kill()
    await exitCode
  }
}

async function* savedLog(path) {
  const stream = createReadStream(path, { encoding: 'utf8' })
  try {
    yield* stream
    await finished(stream)
  } finally {
    stream.destroy()
  }
}

export async function scan({ repo, log, since, policy }) {
  const declarations = policy.flag_patterns.map(pattern => new RegExp(pattern, 'gi'))
  const declarationPath = policy.flag_path_pattern && new RegExp(policy.flag_path_pattern, 'i')
  const fixSubject = new RegExp(policy.fix_subject_pattern, 'i')
  const features = new Map()
  const pathFlags = new Map()
  const changes = []
  const source = log ? savedLog(log) : repositoryLog(repo)
  for await (const commit of commits(source)) {
    const touched = new Map()
    for (const file of commit.files) {
      const keys = new Set(pathFlags.get(file.path))
      if (file.previous) {
        for (const key of pathFlags.get(file.previous) ?? []) keys.add(key)
        pathFlags.delete(file.previous)
      }
      const eligibleLines = !declarationPath || declarationPath.test(file.path) ? file.added : []
      for (const line of eligibleLines) {
        for (const pattern of declarations) {
          for (const match of line.matchAll(pattern)) {
            const key = match.groups?.key ?? match[1]
            if (!key || !FLAG.test(key)) continue
            keys.add(key)
            if (!features.has(key)) {
              features.set(key, { key, launch_commit: commit.hash, launch_date: commit.date })
            }
          }
        }
      }
      if (keys.size) pathFlags.set(file.path, keys)
      for (const key of keys) {
        if (features.get(key).launch_commit === commit.hash) continue
        touched.set(key, (touched.get(key) ?? 0) + file.lines)
      }
    }
    if (touched.size) {
      changes.push({
        date: commit.date,
        failure_demand: fixSubject.test(commit.subject),
        touches: Array.from(touched, ([key, lines]) => ({ key, lines })),
      })
    }
  }
  return {
    policy,
    since: since ?? null,
    features: [...features.values()].filter(feature => !since || feature.launch_date >= since),
    changes,
  }
}
