#!/usr/bin/env node
import { writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { day, jsonFile, policyFrom, tableFile, usageFile } from './lib/inputs.mjs'
import { judge } from './lib/judge.mjs'
import { renderReport, verifyReport } from './lib/report.mjs'
import { scan } from './lib/scan.mjs'

const local = name => fileURLToPath(new URL(name, import.meta.url))
const fixture = name => local(`fixtures/${name}`)
const DEFAULT_POLICY = local('sunset-policy.json')

const HELP = `Feature Sunset Clock · post-release customer adoption

  node cli.mjs --demo [--json]
  node cli.mjs scan --repo PATH [--since YYYY-MM-DD] [--policy FILE] [--out FILE]
  node cli.mjs scan --log FILE [--since YYYY-MM-DD] [--policy FILE] [--out FILE]
  node cli.mjs judge --features FILE --usage FILE [--accounts FILE] [--spend FILE]
                    [--prs FILE] [--as-of YYYY-MM-DD] [--out FILE]
  node cli.mjs report --in FILE [--format md|json|csv] [--out FILE]
  node cli.mjs report --in FILE --json [--out FILE]
  node cli.mjs check --in FILE --max-expired-unadopted N
  node cli.mjs --help

Without --out, output goes to stdout. Judge uses today in UTC when --as-of is absent.
Exit codes: 0 success, 1 invalid input, 2 expired-unadopted threshold exceeded.
`

function options(args, allowed, required = []) {
  const values = Object.create(null)
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index]
    if (!allowed.includes(flag) || Object.hasOwn(values, flag)) throw new Error(`Unknown or repeated option ${flag}`)
    const value = args[index + 1]
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`)
    values[flag] = value
  }
  for (const flag of required) {
    if (!Object.hasOwn(values, flag)) throw new Error(`Required option ${flag}`)
  }
  return values
}

async function output(text, path) {
  if (path) await writeFile(path, text, 'utf8')
  else process.stdout.write(text)
}

async function inputs({ registry, usage, accounts, spend, prs, asOf }) {
  const [scanData, events, accountRows, spendRows, prData] = await Promise.all([
    registry,
    usageFile(usage),
    accounts && tableFile(accounts, ['account_id', 'arr']),
    tableFile(spend, ['date', 'ci_minutes', 'ai_review_cost']),
    prs && jsonFile(prs),
  ])
  return judge({ registry: scanData, usage: events, accounts: accountRows, spend: spendRows, prs: prData, asOf })
}

export async function demoReport() {
  const policy = policyFrom(await jsonFile(fixture('sample-policy.json')))
  return inputs({
    registry: scan({ log: fixture('sample-repo-log.txt'), policy }),
    usage: fixture('sample-usage.ndjson'),
    accounts: fixture('sample-accounts.csv'),
    spend: fixture('sample-spend.csv'),
    prs: fixture('sample-prs.json'),
    asOf: '2026-12-22',
  })
}

export async function run(args = process.argv.slice(2)) {
  try {
    if (!args.length || args.includes('--help') || args.includes('-h')) {
      await output(HELP)
      return 0
    }
    if (args.includes('--demo') && args.every(arg => arg === '--demo' || arg === '--json') && new Set(args).size === args.length) {
      await output(renderReport(await demoReport(), args.includes('--json') ? 'json' : 'md'))
      return 0
    }
    const [command, ...rest] = args
    switch (command) {
      case 'scan': {
        const args = options(rest, ['--repo', '--log', '--since', '--policy', '--out'])
        if (Boolean(args['--repo']) === Boolean(args['--log'])) throw new Error('Provide one of --repo and --log')
        const policy = policyFrom(await jsonFile(args['--policy'] ?? DEFAULT_POLICY))
        const since = args['--since'] && day(args['--since'], 'since')
        const registry = await scan({ repo: args['--repo'], log: args['--log'], since, policy })
        await output(`${JSON.stringify(registry, null, 2)}\n`, args['--out'])
        break
      }
      case 'judge': {
        const args = options(rest, ['--features', '--usage', '--accounts', '--spend', '--prs', '--as-of', '--out'], ['--features', '--usage'])
        const report = await inputs({
          registry: jsonFile(args['--features']),
          usage: args['--usage'],
          accounts: args['--accounts'],
          spend: args['--spend'],
          prs: args['--prs'],
          asOf: args['--as-of'] ?? new Date().toISOString().slice(0, 10),
        })
        await output(renderReport(report, 'json'), args['--out'])
        break
      }
      case 'report': {
        const args = options(rest.flatMap(arg => arg === '--json' ? ['--format', 'json'] : [arg]),
          ['--in', '--format', '--out'], ['--in'])
        const report = verifyReport(await jsonFile(args['--in']))
        await output(renderReport(report, args['--format'] ?? 'md'), args['--out'])
        break
      }
      case 'check': {
        const args = options(rest, ['--in', '--max-expired-unadopted'], ['--in', '--max-expired-unadopted'])
        const limit = args['--max-expired-unadopted']
        if (!/^\d+$/.test(limit) || !Number.isSafeInteger(Number(limit))) {
          throw new Error('--max-expired-unadopted must be a nonnegative integer')
        }
        const report = verifyReport(await jsonFile(args['--in']))
        const total = report.team_summary.expired_unadopted
        await output(`${total} expired unadopted flag(s), limit ${limit}\n`)
        return total > Number(limit) ? 2 : 0
      }
      default:
        throw new Error('Unknown command. Run with --help for usage')
    }
    return 0
  } catch (error) {
    process.stderr.write(`feature-sunset-clock: ${error.message}\n`)
    return 1
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) process.exitCode = await run()
