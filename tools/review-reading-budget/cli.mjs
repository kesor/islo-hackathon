#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const defaults = '**/*test*,**/*spec*,**/tests/**,**/__tests__/**';
const stop = new Set('true false null undefined return const let var function class public private static async await this that with from import export default string number boolean void new throw else if for while switch case break continue typeof instanceof require module exports describe test expect should'.split(' '));
const ids = s => [...new Set((s.match(/[A-Za-z_$][\w$]*/g) || []).map(x => x.toLowerCase()).filter(x => x.length >= 4 && !stop.has(x)))].sort();
function glob(pattern) {
  let out = '^';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') { if (pattern[i+1] === '*') { i++; if (pattern[i+1] === '/') { i++; out += '(?:.*/)?'; } else out += '.*'; } else out += '[^/]*'; }
    else if (c === '?') out += '[^/]';
    else out += c.replace(/[\\^$+?.()|{}[\]]/g, '\\$&');
  }
  return new RegExp(out + '$', 'i');
}
function parseDiff(text) {
  if (!text.trim()) throw Error('diff is empty');
  const files = []; let file, hunk, line, sawHeader = false;
  for (const row of text.split(/\r?\n/)) {
    if (row.startsWith('diff --git ')) { file = null; hunk = null; }
    else if (row.startsWith('+++ ')) {
      let p = row.slice(4).split('\t')[0];
      if (p === '/dev/null') { file = null; continue; }
      if (p.startsWith('"')) { try { p = JSON.parse(p); } catch { throw Error('unsupported quoted diff path'); } }
      p = p.replace(/^b\//, '');
      file = {path:p, hunks:[]}; files.push(file); sawHeader = true; hunk = null;
    } else if (row.startsWith('@@ ')) {
      const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(row);
      if (!file || !m) throw Error('invalid diff hunk');
      line = Number(m[1]); hunk = {start_line:line, added:[]}; file.hunks.push(hunk);
    } else if (hunk && row.startsWith('+')) { hunk.added.push({line, text:row.slice(1), identifiers:ids(row.slice(1))}); line++; }
    else if (hunk && row.startsWith(' ')) line++;
  }
  if (!sawHeader) throw Error('invalid unified diff: missing file header');
  return files;
}
function baseIdentifiers(repo, isTest) {
  const found = new Set(); let count = 0;
  if (!repo) return found;
  if (!fs.statSync(repo).isDirectory()) throw Error('repo must be a directory');
  function walk(dir, relative = '') {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true}).sort((a,b) => a.name.localeCompare(b.name, 'en'))) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const rel = relative ? `${relative}/${entry.name}` : entry.name, full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, rel);
      else if (entry.isFile() && isTest(rel)) {
        if (++count > 2000) throw Error('base test file limit exceeded (2000)');
        if (fs.statSync(full).size > 2 * 1024 * 1024) throw Error(`base test file exceeds 2 MB: ${rel}`);
        for (const id of ids(fs.readFileSync(full, 'utf8'))) found.add(id);
      }
    }
  }
  walk(repo); return found;
}
function successfulNames(ci) {
  if (ci == null) return [];
  const entries = Array.isArray(ci) ? ci : ci.check_runs ?? ci.checks;
  if (!Array.isArray(entries)) throw Error('CI JSON must be an array or contain check_runs/checks');
  return entries.filter(x => x && typeof x.name === 'string' && (x.conclusion === 'success' || x.status === 'success' || x.status === 'passed')).map(x => x.name.toLowerCase());
}
export function analyze(diff, mr = {}, options = {}) {
  if (!mr || typeof mr !== 'object' || Array.isArray(mr)) throw Error('MR JSON must be an object');
  const patterns = (options.testGlobs ?? defaults).split(',').map(x => x.trim()).filter(Boolean).map(glob);
  if (!patterns.length) throw Error('test globs cannot be empty');
  const isTest = p => patterns.some(re => re.test(p));
  const parsed = parseDiff(diff), delta = new Set();
  for (const f of parsed) if (isTest(f.path)) for (const h of f.hunks) for (const l of h.added) for (const id of l.identifiers) delta.add(id);
  const existing = baseIdentifiers(options.repo, isTest), checks = successfulNames(options.ci);
  const sources = {test_delta:0, existing_test:0, ci:0};
  const files = [], hunks = [];
  for (const f of parsed) {
    const record = {path:f.path, changed:0, pinned:0, unpinned:0, pinned_by:{test_delta:0, existing_test:0, ci:0}};
    const parts = f.path.toLowerCase().split('/'), basename = parts.pop().replace(/\.[^.]+$/, '');
    const ciMatch = checks.some(name => [basename, ...parts].some(part => part.length >= 4 && name.includes(part)));
    for (const h of f.hunks) {
      let pending = [];
      const flush = () => { if (!pending.length) return; hunks.push({path:f.path, start_line:pending[0].line, lines:pending.length, identifiers:[...new Set(pending.flatMap(l => l.identifiers))].sort()}); pending = []; };
      for (const l of h.added) {
        record.changed++;
        const source = !isTest(f.path) && l.identifiers.some(x => delta.has(x)) ? 'test_delta' : l.identifiers.some(x => existing.has(x)) ? 'existing_test' : ciMatch ? 'ci' : null;
        if (source) { flush(); record.pinned++; record.pinned_by[source]++; sources[source]++; } else { record.unpinned++; pending.push(l); }
      }
      flush();
    }
    files.push(record);
  }
  const changed = files.reduce((n,f) => n+f.changed,0), pinned = files.reduce((n,f) => n+f.pinned,0), unpinned = changed-pinned, share = changed ? unpinned/changed : 0;
  const labelText = Array.isArray(mr.labels) ? mr.labels.map(x => typeof x === 'string' ? x : x?.name || '').join(' ') : '';
  const linkText = typeof mr.linked_issue === 'string' ? mr.linked_issue : typeof mr.linked_issue?.key === 'string' ? mr.linked_issue.key : '';
  const demandText = [mr.title, mr.description, labelText, mr.source_branch].filter(x => typeof x === 'string').join(' ');
  const linked_issue = ([linkText, demandText].join(' ').match(/\b[A-Z][A-Z0-9]+-\d+\b/) || [null])[0];
  const demandClass = /\b(?:bug|fix|revert|rework|hotfix)(?:es|ed|ing)?\b/i.test(demandText) ? 'failure-demand' : linked_issue ? 'customer-linked' : 'unclassified';
  return {schema:'rrb.report.v1', mr:{linked_issue, class:demandClass, draft:mr.draft === true}, totals:{changed, pinned, unpinned, unpinned_share:share, files:files.length}, pin_sources:sources, band:unpinned <= 25 || share <= .2 ? 'clear' : share <= .5 ? 'watch' : 'overloaded', thresholds:{clear_unpinned_lines:25, clear_unpinned_share:.2, watch_unpinned_share:.5}, files, unpinned_hunks:hunks};
}
const help = `Review Reading Budget\nUsage: node cli.mjs --diff FILE [--mr FILE] [--repo DIR] [--test-globs LIST] [--ci FILE] [--format json|text|html] [--out FILE]\n       node cli.mjs --demo [--json]\n`;
function readJSON(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function textReport(r) { return `Review Reading Budget: ${r.band}\nDemand: ${r.mr.class}${r.mr.linked_issue ? ` (${r.mr.linked_issue})` : ''}\nChanged: ${r.totals.changed}; pinned: ${r.totals.pinned}; unpinned: ${r.totals.unpinned} (${(r.totals.unpinned_share*100).toFixed(1)}%)\n` + r.files.map(f => `${f.path}: ${f.unpinned}/${f.changed} unpinned`).join('\n') + '\n'; }
export function main(argv = process.argv.slice(2)) {
  try {
    const args = {}; const flags = new Set(['demo','json','help']); const valueFlags = new Set(['diff','mr','repo','test-globs','ci','format','out']);
    for (let i=0; i<argv.length; i++) {
      const key = argv[i].startsWith('--') ? argv[i].slice(2) : '';
      if (flags.has(key)) args[key] = true;
      else if (valueFlags.has(key) && argv[i+1] && !argv[i+1].startsWith('--')) args[key] = argv[++i];
      else throw Error(`invalid or incomplete argument: ${argv[i]}`);
    }
    if (args.help) { process.stdout.write(help); return 0; }
    if (args.demo && !args.diff) { args.diff = path.join(root,'fixtures/pinned.patch'); args.mr ??= path.join(root,'fixtures/customer.json'); }
    if (!args.diff) throw Error('--diff is required');
    const format = args.json ? 'json' : (args.format || 'text');
    if (!['json','text','html'].includes(format)) throw Error('format must be json, text, or html');
    const report = analyze(fs.readFileSync(args.diff,'utf8'), args.mr ? readJSON(args.mr) : {}, {repo:args.repo, testGlobs:args['test-globs'], ci:args.ci ? readJSON(args.ci) : null});
    let output = format === 'json' ? JSON.stringify(report,null,2)+'\n' : format === 'text' ? textReport(report) : fs.readFileSync(path.join(root,'ui/index.html'),'utf8').replace('<!-- REPORT_DATA -->', `<script type="application/json" id="report-data">${JSON.stringify(report).replace(/</g,'\\u003c')}</script>`);
    if (args.out) fs.writeFileSync(args.out, output); else process.stdout.write(output);
    return 0;
  } catch (err) { process.stderr.write(`rrb: ${err.message}\n`); return 2; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
