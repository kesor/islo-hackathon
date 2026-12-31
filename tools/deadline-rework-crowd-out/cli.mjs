#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const usage = `Deadline Rework Crowd-Out Ledger\nUsage: node cli.mjs --log <file|-> [--commitments <file>] [--releases <file>] [--threshold 0.25] [--format json|md] [--json]\n       node cli.mjs --demo\n`;
const read = p => readFileSync(p === '-' ? 0 : p, 'utf8');
const time = (v, label) => { if (typeof v !== 'string' || !Number.isFinite(Date.parse(v))) throw Error(`Invalid ${label}`); return Date.parse(v); };
const day = t => Math.floor(t / 86400000);
const rounded = n => Math.round(n * 1e6) / 1e6;

// Parse standard `git log --no-merges --numstat` without retaining identity headers.
export function parseLog(text) {
  if (!text.trim()) return [];
  const blocks = text.split(/^commit ([0-9a-f]{7,64})\s*$/gmi);
  if (blocks.length < 3 || blocks[0].trim()) throw Error('Expected git log commit headers');
  const commits = [];
  for (let i = 1; i < blocks.length; i += 2) {
    const lines = blocks[i + 1].split(/\r?\n/), date = lines.find(x => /^Date:\s*/.test(x));
    if (!date) throw Error('Commit missing Date');
    const message = lines.filter(x => /^    /.test(x)).map(x => x.slice(4)).join('\n').trim();
    const files = [];
    for (const line of lines) {
      const m = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
      if (m) files.push({ path: m[3], lines: (m[1] === '-' ? 0 : +m[1]) + (m[2] === '-' ? 0 : +m[2]) });
      else if (/^(?:\d+|-)\t/.test(line)) throw Error('Invalid numstat line');
    }
    commits.push({ sha: blocks[i], ts: time(date.replace(/^Date:\s*/, ''), 'commit date'), message, files });
  }
  return commits.sort((a,b) => a.ts - b.ts || a.sha.localeCompare(b.sha));
}
function trailers(commits) {
  const result = [];
  for (const c of commits) {
    const id = /^Commitment:\s*(.+)\s*$/im.exec(c.message)?.[1]?.trim();
    const deadline = /^Deadline:\s*(.+)\s*$/im.exec(c.message)?.[1]?.trim();
    if (id && deadline && !result.some(x => x.id === id)) result.push({ id, start_ts: new Date(c.ts).toISOString(), deadline_ts: deadline });
  }
  return result;
}
export function ledger(log, input, releases = [], threshold = 0.25) {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) throw Error('Threshold must be between 0 and 1');
  const commits = parseLog(log), commitments = input ?? trailers(commits);
  if (!Array.isArray(commitments) || !Array.isArray(releases)) throw Error('Commitments and releases must be JSON arrays');
  const ids = new Set();
  const marks = releases.map(r => {
    if (typeof r === 'string') return { ts: time(r, 'release timestamp') };
    if (!r || typeof r !== 'object') throw Error('Invalid release');
    return { id: r.commitment_id ?? r.id, ts: time(r.ts ?? r.timestamp, 'release timestamp') };
  });
  const rows = commitments.map(item => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) throw Error('Commitment id must be unique and nonempty');
    ids.add(item.id);
    const start = time(item.start_ts, 'start_ts'), end = time(item.deadline_ts, 'deadline_ts');
    if (end < start) throw Error('Deadline precedes start');
    const windowDays = day(end) - day(start) + 1, files = new Set(), failureDays = new Set();
    let value = 0, failure = 0;
    const refs = [item.id, item.tracker_key].filter(x => typeof x === 'string' && x.length);
    for (const c of commits) {
      if (c.ts < start || c.ts > end) continue;
      const linked = refs.some(ref => c.message.includes(ref));
      const overlap = c.files.some(f => files.has(f.path));
      const subset = c.files.length > 0 && c.files.every(f => files.has(f.path));
      const explicit = /^(?:revert|fix|hotfix|rollback)\b/i.test(c.message) || /^(?:reverts|fixes):\s*[0-9a-f]{7,64}\b/im.test(c.message);
      const isFailure = overlap && (explicit || subset);
      if (isFailure) {
        failure += c.files.filter(f => files.has(f.path)).reduce((n,f) => n + f.lines, 0);
        failureDays.add(day(c.ts));
      } else if (linked) {
        value += c.files.reduce((n,f) => n + f.lines, 0);
        c.files.forEach(f => files.add(f.path));
      }
    }
    const share = value + failure ? failure / (value + failure) : 0;
    const applicable = marks.filter(m => m.id === undefined || m.id === item.id);
    return { id: item.id, window_days: windowDays, value_lines: value, failure_lines: failure, crowd_out_share: rounded(share), window_consumed_share: rounded(failureDays.size / windowDays), shipped_by_deadline: applicable.length ? applicable.some(m => m.ts >= start && m.ts <= end) : null, at_risk: failure > 0 && share >= threshold };
  });
  const shares = rows.map(r => r.crowd_out_share).sort((a,b) => a-b), mid = Math.floor(shares.length / 2);
  return { commitments: rows, summary: { count: rows.length, at_risk: rows.filter(r => r.at_risk).length, median_share: shares.length ? rounded(shares.length % 2 ? shares[mid] : (shares[mid-1] + shares[mid])/2) : 0 } };
}
function main(args) {
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--help','--demo','--json'].includes(arg)) opts[arg] = true;
    else if (['--log','--commitments','--releases','--threshold','--format'].includes(arg) && args[i+1] && !args[i+1].startsWith('--')) opts[arg] = args[++i];
    else throw Error(`Unknown or incomplete option: ${arg}`);
  }
  if (opts['--help']) { process.stdout.write(usage); return 0; }
  if (opts['--demo']) { opts['--log'] = join(dir,'fixtures/basic/log.txt'); opts['--commitments'] = join(dir,'fixtures/basic/commitments.json'); opts['--releases'] = join(dir,'fixtures/basic/releases.json'); }
  if (!opts['--log']) throw Error('--log is required');
  const format = opts['--json'] ? 'json' : (opts['--format'] ?? 'json');
  if (!['json','md'].includes(format)) throw Error('Format must be json or md');
  const out = ledger(read(opts['--log']), opts['--commitments'] ? JSON.parse(read(opts['--commitments'])) : undefined, opts['--releases'] ? JSON.parse(read(opts['--releases'])) : [], opts['--threshold'] === undefined ? 0.25 : Number(opts['--threshold']));
  if (format === 'json') console.log(JSON.stringify(out, null, 2));
  else { console.log('| Commitment | Failure share | Window days with failure | Shipped by deadline | Risk |\n| --- | ---: | ---: | --- | --- |'); for (const r of out.commitments) console.log(`| ${r.id.replace(/[|\n\r]/g, ' ')} | ${(r.crowd_out_share*100).toFixed(1)}% | ${(r.window_consumed_share*100).toFixed(1)}% | ${r.shipped_by_deadline === null ? 'Unknown' : r.shipped_by_deadline ? 'Yes' : 'No'} | ${r.at_risk ? 'At risk' : 'Not flagged'} |`); }
  return out.summary.at_risk ? 2 : 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; } }
