#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
function fail(message) { throw new Error(message); }
function ranges(value, name, resolution = false) {
  if (!Array.isArray(value)) fail(`${name} must be an array`);
  return value.map(h => {
    if (!h || typeof h.path !== 'string' || !h.path || !Number.isSafeInteger(h.start) || !Number.isSafeInteger(h.end) || h.start < 1 || h.end < h.start || h.end - h.start > 1000000) fail(`invalid ${name} range`);
    if (resolution && !['hand', 'mechanical'].includes(h.resolution)) fail('invalid conflict resolution');
    return {path:h.path, start:h.start, end:h.end, ...(resolution ? {resolution:h.resolution} : {})};
  });
}
function contains(ranges, path, line) { return ranges.some(h => h.path === path && h.start <= line && line <= h.end); }
function empty(name) { return {name, approved:0, merged:0, carried:0, hand_resolved:0, unexplained:0, reviewed:0, unseen_share:0}; }
function add(a, b) { for (const k of ['approved','merged','carried','hand_resolved','unexplained','reviewed']) a[k] += b[k]; }
function finish(a) { a.unseen_share = a.merged ? (a.hand_resolved + a.unexplained) / a.merged : 0; return a; }
export function analyze(data, hash, ceiling = null) {
  const requests = Array.isArray(data) ? data : data?.merge_requests;
  if (!Array.isArray(requests)) fail('input must be an array or contain merge_requests');
  const tiers = new Map(), repos = new Map(), rope = [], seenIds = new Set();
  for (const mr of requests) {
    if (!mr || !['string','number'].includes(typeof mr.id) || String(mr.id).length === 0 || typeof mr.tier !== 'string' || !mr.tier || typeof mr.repo !== 'string' || !mr.repo || typeof mr.approved_at !== 'string' || !Number.isFinite(Date.parse(mr.approved_at))) fail('invalid merge request metadata');
    const id = String(mr.id); if (seenIds.has(`${mr.repo}\0${id}`)) fail('duplicate merge request id in repository'); seenIds.add(`${mr.repo}\0${id}`);
    const approved = ranges(mr.approved_tree?.hunks ?? mr.approved_tree, 'approved_tree');
    const merged = ranges(mr.merged_hunks, 'merged_hunks');
    if (!(typeof mr.merged_tree === 'string' && mr.merged_tree) && !Array.isArray(mr.merged_tree) && !(mr.merged_tree && typeof mr.merged_tree === 'object')) fail('invalid merged_tree');
    const carried = ranges(mr.base_advanced_hunks, 'base_advanced_hunks');
    const conflicts = ranges(mr.conflict_regions, 'conflict_regions', true).filter(x => x.resolution === 'hand');
    const count = empty('');
    const approvedLines = new Set();
    for (const h of approved) for (let n=h.start; n<=h.end; n++) approvedLines.add(JSON.stringify([h.path,n]));
    count.approved = approvedLines.size;
    const lines = new Map();
    for (const h of merged) for (let n=h.start; n<=h.end; n++) lines.set(JSON.stringify([h.path,n]), {path:h.path, line:n});
    const sorted = [...lines.values()].sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : a.line-b.line);
    for (const {path,line} of sorted) {
      const source = contains(conflicts,path,line) ? 'hand_resolved' : contains(carried,path,line) ? 'carried' : approvedLines.has(JSON.stringify([path,line])) ? 'reviewed' : 'unexplained';
      count.merged++; count[source]++;
      if (source === 'hand_resolved' || source === 'unexplained') {
        const last = rope.at(-1);
        if (last && last.id === id && last.repo === mr.repo && last.path === path && last.source === source && last.end + 1 === line) last.end = line;
        else rope.push({id, repo:mr.repo, tier:mr.tier, path, start:line, end:line, source});
      }
    }
    if (!tiers.has(mr.tier)) tiers.set(mr.tier, empty(mr.tier)); add(tiers.get(mr.tier), count);
    if (!repos.has(mr.repo)) repos.set(mr.repo, empty(mr.repo)); add(repos.get(mr.repo), count);
  }
  const ordered = m => [...m.values()].sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0).map(finish);
  rope.sort((a,b) => a.tier.localeCompare(b.tier, 'en') || a.repo.localeCompare(b.repo, 'en') || a.id.localeCompare(b.id, 'en') || a.path.localeCompare(b.path, 'en') || a.start-b.start);
  return {input_sha256:hash, max_unseen_share:ceiling, tiers:ordered(tiers), repositories:ordered(repos), rope};
}
export function main(args) {
  let input, html, ceiling = null, demo = false;
  for (let i=0;i<args.length;i++) {
    const arg=args[i];
    if (arg==='--help') { console.log('Usage: node cli.mjs [--demo | --input file] [--json] [--html file] [--max-unseen-share 0..1]'); return 0; }
    if (arg==='--json') continue;
    if (arg==='--demo') { demo=true; continue; }
    if (['--input','--html','--max-unseen-share'].includes(arg)) {
      const value=args[++i]; if (!value || value.startsWith('--')) fail(`missing value for ${arg}`);
      if (arg==='--input') input=value; else if (arg==='--html') html=value; else { ceiling=Number(value); if (!Number.isFinite(ceiling) || ceiling<0 || ceiling>1) fail('invalid max-unseen-share'); }
    } else fail('unknown option');
  }
  if (demo && input) fail('choose --demo or --input');
  if (!demo && !input) fail('provide --input or --demo');
  const raw=readFileSync(demo ? join(dir,'fixtures','demo.json') : input);
  let data; try { data=JSON.parse(raw); } catch { fail('invalid JSON input'); }
  const receipt=analyze(data,createHash('sha256').update(raw).digest('hex'),ceiling);
  const json=JSON.stringify(receipt,null,2)+'\n';
  if (html) {
    const template=readFileSync(join(dir,'index.html'),'utf8');
    const embedded=JSON.stringify(receipt).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    writeFileSync(html,template.replace('/* RECEIPT */ null',`/* RECEIPT */ ${embedded}`));
  }
  process.stdout.write(json);
  return ceiling !== null && receipt.tiers.some(t=>t.unseen_share>ceiling) ? 2 : 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { try { process.exitCode=main(process.argv.slice(2)); } catch (e) { console.error(`hunk-authority: ${e.code ? 'file access error' : e.message}`); process.exitCode=1; } }
