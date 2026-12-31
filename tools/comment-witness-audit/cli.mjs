#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs (--repo DIR | --fixture FILE | --demo) [--since REF] [--max-commits N] [--patterns FILE] [--json | --html FILE] [--fail-on-unwitnessed N]\n`;
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 100 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }); }
function live(repo, since, max) {
  const tree = git(repo, ['ls-tree', '-r', '--name-only', 'HEAD']).split('\n').filter(Boolean);
  const args = ['log', '--reverse', '--no-merges', '--format=%x1e%H%x1f%s', '-p', '--no-ext-diff', '--no-color', '--no-renames'];
  if (max) args.push(`--max-count=${max}`);
  if (since) args.push(`${since}..HEAD`);
  const log = git(repo, args);
  const commits = log.split('\x1e').slice(1).map(block => {
    const [header, ...lines] = block.split('\n');
    const [id, subject] = header.split('\x1f');
    let path = ''; const changes = [];
    for (const line of lines) {
      if (line.startsWith('diff --git a/')) { const match = line.match(/^diff --git a\/(.*?) b\/(.*)$/); path = match ? match[2] : ''; }
      else if (line.startsWith('+++ b/')) path = line.slice(6);
      else if (path && line.startsWith('+') && !line.startsWith('+++')) changes.push({ path, line: line.slice(1) });
      else if (path && line.startsWith('@@')) changes.push({ path, line: '' });
    }
    return { id, subject: subject || '', changes };
  });
  return { commits, tree };
}
function audit(data, patterns) {
  if (!data || !Array.isArray(data.commits) || !Array.isArray(data.tree) || data.tree.some(x => typeof x !== 'string')) throw Error('fixture requires commits and tree arrays');
  const tree = new Set(data.tree); const markers = new Map();
  const comment = /^\s*(?:\/\/|#|\/\*|\*|<!--|--|;)/;
  const matcher = new RegExp(patterns.join('|'), 'i');
  const witnessRE = /\bwitness\s*:\s*([^\s*]+)(?:\s|$)/i;
  for (const [index, commit] of data.commits.entries()) {
    if (!commit || typeof commit.id !== 'string' || typeof commit.subject !== 'string' || !Array.isArray(commit.changes)) throw Error('invalid commit');
    for (const change of commit.changes) {
      if (!change || typeof change.path !== 'string' || typeof change.line !== 'string') throw Error('invalid change');
      const line = change.line.trim();
      if (!comment.test(line) || !matcher.test(line)) continue;
      const witness = line.match(witnessRE)?.[1] || null;
      const key = line.replace(witnessRE, '').replace(/\s+/g, ' ').trim();
      if (!markers.has(key)) markers.set(key, { marker: key, origin: { commit: commit.id, path: change.path }, witness, copy_events: [], failure_touches: [], _index: index });
      else {
        const m = markers.get(key);
        if (!m.copy_events.some(e => e.commit === commit.id && e.path === change.path)) m.copy_events.push({ commit: commit.id, path: change.path, _index: index });
      }
    }
  }
  const result = [...markers.values()].map(m => {
    m.witnessed = !!m.witness && tree.has(m.witness);
    m.copy_count = m.copy_events.length;
    if (!m.witnessed) for (const [index, c] of data.commits.entries()) {
      if (!/\b(fix(?:es|ed)?|revert(?:s|ed)?)\b/i.test(c.subject)) continue;
      const paths = new Set(c.changes.map(x => x.path));
      const touched = [...new Set(m.copy_events.filter(e => e._index < index && paths.has(e.path)).map(e => e.path))];
      for (const path of touched) m.failure_touches.push({ commit: c.id, path });
    }
    delete m._index; m.copy_events.forEach(e => delete e._index); return m;
  }).sort((a, b) => Number(a.witnessed) - Number(b.witnessed) || b.copy_count - a.copy_count || a.marker.localeCompare(b.marker));
  const witnessed = result.filter(x => x.witnessed).length;
  const touchedCommits = new Set(result.flatMap(x => x.failure_touches.map(t => t.commit)));
  return { summary: { marker_count: result.length, witnessed_count: witnessed, unwitnessed_count: result.length - witnessed, witness_share: result.length ? witnessed / result.length : null, copy_count: result.reduce((n, m) => n + m.copy_count, 0), failure_touch_share: data.commits.length ? touchedCommits.size / data.commits.length : null, commit_count: data.commits.length }, markers: result };
}
function main(argv) {
  let repo, fixture, since, max, patternFile, html, threshold, json = false, demo = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help') { process.stdout.write(usage); return 0; }
    if (a === '--json') { json = true; continue; }
    if (a === '--demo') { demo = true; continue; }
    if (!['--repo','--fixture','--since','--max-commits','--patterns','--html','--fail-on-unwitnessed'].includes(a) || !argv[i + 1] || argv[i + 1].startsWith('--')) throw Error(`invalid option: ${a}`);
    const v = argv[++i];
    if (a === '--repo') repo = v; else if (a === '--fixture') fixture = v; else if (a === '--since') since = v; else if (a === '--max-commits') max = v; else if (a === '--patterns') patternFile = v; else if (a === '--html') html = v; else threshold = v;
  }
  if (Number(!!repo) + Number(!!fixture) + Number(demo) !== 1 || (json && html) || ((since || max) && !repo)) throw Error('choose one input and a valid output');
  if (max && (!/^\d+$/.test(max) || !Number.isSafeInteger(Number(max)) || Number(max) < 1)) throw Error('max-commits must be a positive integer');
  if (threshold !== undefined && (!/^\d+$/.test(threshold) || !Number.isSafeInteger(Number(threshold)))) throw Error('threshold must be a non-negative integer');
  const patterns = patternFile ? JSON.parse(readFileSync(patternFile, 'utf8')) : ['workaround', 'hack', 'temporary fix'];
  if (!Array.isArray(patterns) || !patterns.length || patterns.some(p => typeof p !== 'string' || !p)) throw Error('patterns must be a non-empty JSON array of regex strings');
  const data = repo ? live(repo, since, max) : JSON.parse(readFileSync(demo ? join(dir, 'fixtures/workaround-spread.json') : fixture, 'utf8'));
  const result = audit(data, patterns);
  if (html) {
    const template = readFileSync(join(dir, 'index.html'), 'utf8');
    writeFileSync(html, template.replace('/* DATA */ null', `/* DATA */ ${JSON.stringify(result).replace(/</g, '\\u003c')}`));
  } else if (json || demo) console.log(JSON.stringify(result, null, 2));
  else console.log(`Markers: ${result.summary.marker_count}; unwitnessed: ${result.summary.unwitnessed_count}; copies: ${result.summary.copy_count}; failure touch share: ${result.summary.failure_touch_share === null ? 'n/a' : (100 * result.summary.failure_touch_share).toFixed(1) + '%'}`);
  return threshold !== undefined && result.summary.unwitnessed_count > Number(threshold) ? 3 : 0;
}
try { process.exitCode = main(process.argv.slice(2)); } catch (error) { console.error(`comment-witness-audit: ${error.message}`); process.exitCode = 2; }
