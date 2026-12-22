import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const tool = fileURLToPath(new URL('../', import.meta.url))
const fixture = name => join(tool, 'fixtures', name)
const golden = JSON.parse(readFileSync(fixture('expected-report.json'), 'utf8'))

function invoke(args, entry = 'cli.mjs') {
  const { status, stdout, stderr, error } = spawnSync(process.execPath, [join(tool, entry), ...args], { encoding: 'utf8' })
  if (error) throw error
  return { status, stdout, stderr }
}

function successful(args, entry) {
  const result = invoke(args, entry)
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

function temporary(t) {
  const path = mkdtempSync(join(tmpdir(), 'feature-sunset-clock-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

test('fixture scan and judge reproduce the golden report through public entry points', t => {
  const directory = temporary(t)
  const featuresPath = join(directory, 'features.json')
  const sampleLog = fixture('sample-repo-log.txt')
  const prsPath = fixture('sample-prs.json')
  const usagePath = fixture('sample-usage.ndjson')
  assert.equal(readFileSync(sampleLog, 'utf8').match(/␀␞/g).length, 140)
  const prData = JSON.parse(readFileSync(prsPath, 'utf8'))
  assert.equal(prData.pull_requests.length, 30)
  assert.equal(prData.pull_requests.filter(pr => pr.body.includes('Hypothesis:')).length, 3)
  assert.equal(prData.issues.length, 12)
  assert.equal(new Set(readFileSync(usagePath, 'utf8').trim().split('\n').map(line => JSON.parse(line).account_id)).size, 400)
  successful(['scan', '--log', sampleLog, '--policy', fixture('sample-policy.json'), '--out', featuresPath], 'sunset-clock.mjs')
  const registry = JSON.parse(readFileSync(featuresPath, 'utf8'))
  assert.deepEqual(registry.features.map(feature => [feature.key, feature.launch_date]), [
    ['saved-views', '2026-07-03'],
    ['guided-tour', '2026-07-13'],
    ['legacy-export', '2026-07-24'],
    ['fast-reorder', '2026-08-10'],
    ['audit-digest', '2026-08-22'],
    ['onboarding-templates', '2026-09-05'],
    ['partner-inbox', '2026-09-11'],
    ['bulk-actions', '2026-09-22'],
    ['team-presets', '2026-11-12'],
  ])
  const json = successful([
    'judge', '--features', featuresPath, '--usage', usagePath, '--accounts', fixture('sample-accounts.csv'),
    '--spend', fixture('sample-spend.csv'), '--prs', prsPath, '--as-of', '2026-12-22',
  ])
  assert.deepEqual(JSON.parse(json), golden)
  const solo = JSON.parse(successful(['judge', '--features', featuresPath, '--usage', usagePath, '--as-of', '2026-12-22']))
  assert.equal(solo.team_summary.features_live, 9)
  assert.equal(solo.team_summary.arr_touched, null)
  assert.equal(solo.features.find(feature => feature.key === 'guided-tour').deadline, '2026-10-11')
  assert.equal(solo.features.find(feature => feature.key === 'guided-tour').requesting_accounts, 0)
})

test('live Git scans first-parent launch dates, file renames, merges, fix patterns and --since', t => {
  const repo = temporary(t)
  const git = (args, options = {}) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', ...options }).trim()
  const write = (path, text) => writeFileSync(join(repo, path), text)
  const dated = date => ({
    ...process.env, GIT_AUTHOR_DATE: '2020-01-01T00:00:00Z', GIT_COMMITTER_DATE: date + 'T12:00:00Z',
  })
  function commit(date, subject) {
    git(['add', '--all'])
    git(['commit', '--quiet', '--allow-empty', '-m', subject], { env: dated(date) })
    return git(['rev-parse', 'HEAD'])
  }
  git(['init', '--quiet', '--initial-branch=main'])
  git(['config', 'user.name', 'Private Git Author'])
  git(['config', 'user.email', 'private-git@example.test'])
  write('notes.txt', 'defineFlag("ignore-text")\n')
  mkdirSync(join(repo, 'tests'))
  write('tests/flags.mjs', 'defineFlag("ignore-test")\n')
  commit('2026-01-01', 'fix: work before launch')
  write('alpha.mjs', 'export const setting = defineFlag("alpha");\n')
  const first = commit('2026-01-02', 'fix: launch with a fix-like subject')
  commit('2026-01-03', 'empty commit')
  git(['switch', '--quiet', '-c', 'release'])
  write('second.mjs', 'defineFlag("beta")\n')
  commit('2026-01-04', 'add beta on topic branch')
  git(['switch', '--quiet', 'main'])
  renameSync(join(repo, 'alpha.mjs'), join(repo, 'alpha renamed.mjs'))
  commit('2026-01-04', 'chore: rename tracked declaration')
  git(['merge', '--quiet', '--no-ff', '-m', 'Merge release', 'release'], { env: dated('2026-01-05') })
  const merge = git(['rev-parse', 'HEAD'])
  write('alpha renamed.mjs', 'export const setting = defineFlag("alpha");\n// fix alpha\n')
  write('second.mjs', 'defineFlag("beta")\n// fix beta\n')
  write('notes.txt', 'one\ntwo\nthree\n')
  commit('2026-01-06', 'fix(ui): repair both flags with an unrelated file')
  write('alpha renamed.mjs', 'export const setting = defineFlag("alpha");\n')
  commit('2026-01-07', 'Revert "flag rendering"')
  write('notes.txt', 'unrelated\n')
  commit('2026-01-08', 'fix: unrelated')
  const scan = successful(['scan', '--repo', repo])
  assert.doesNotMatch(scan, /Private Git Author|private-git@example\.test|flag rendering/)
  const registry = JSON.parse(scan)
  assert.deepEqual(registry.features, [
    { key: 'alpha', launch_commit: first, launch_date: '2026-01-02' },
    { key: 'beta', launch_commit: merge, launch_date: '2026-01-05' },
  ])
  assert.deepEqual(registry.changes.filter(change => change.failure_demand), [
    { date: '2026-01-06', failure_demand: true, touches: [{ key: 'alpha', lines: 1 }, { key: 'beta', lines: 1 }] },
    { date: '2026-01-07', failure_demand: true, touches: [{ key: 'alpha', lines: 1 }] },
  ])
  const filtered = JSON.parse(successful(['scan', '--repo', repo, '--since', '2026-01-05']))
  assert.deepEqual(filtered.features, registry.features.slice(1))
  assert.deepEqual(filtered.changes, registry.changes)
})

test('report formats, demo, help and threshold exit status are available and private', () => {
  const path = fixture('expected-report.json')
  const md = successful(['--demo'])
  assert.match(md, /9 shipped flags · 3 sunset candidates · 2 adopted on time/)
  assert.deepEqual(JSON.parse(successful(['--demo', '--json'])), golden)
  assert.match(successful(['--help']), /check --in/)
  assert.equal(successful(['report', '--in', path, '--format', 'md']), md)
  const csv = successful(['report', '--in', path, '--format', 'csv'])
  assert.match(csv, /^key,launch_commit,launch_date,deadline/)
  assert.match(csv, /guided-tour,[^\n]+sunset-candidate/)
  const json = successful(['report', '--in', path, '--format', 'json'])
  assert.deepEqual(JSON.parse(json), golden)
  assert.equal(successful(['report', '--in', path, '--json']), json)
  for (const content of [md, json, csv]) assert.doesNotMatch(content, /Sample Maintainer|example\.test|sample-reviewer|acct-\d/)
  assert.equal(invoke(['check', '--in', path, '--max-expired-unadopted', '3']).status, 0)
  assert.equal(invoke(['check', '--in', path, '--max-expired-unadopted', '2']).status, 2)
  for (const command of [
    ['check', '--in', path, '--max-expired-unadopted', '1.5'],
    ['report', '--in', path, '--format', 'yaml'],
    ['scan', '--repo', tool, '--since', '2026-02-31'],
    ['scan', '--repo', join(tool, 'missing')],
    ['scan'],
  ]) {
    const result = invoke(command)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /^feature-sunset-clock:/)
  }
})

test('the standalone HTML embeds the exact demo report and references no external resources', () => {
  const html = readFileSync(join(tool, 'index.html'), 'utf8')
  const embedded = html.match(/<script id="demo-report" type="application\/json">([\s\S]+?)<\/script>/)?.[1]
  assert.deepEqual(JSON.parse(embedded), golden)
  assert.doesNotMatch(html, /<(?:script|link|img)\b[^>]*(?:\bsrc|\bhref)=|@import\b/i)
})
