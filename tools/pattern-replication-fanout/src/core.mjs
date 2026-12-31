import { execFileSync } from 'node:child_process';

export function shingles(text, k = 8) {
  const tokens = String(text).match(/[A-Za-z_$][\w$]*|\d+|[^\s]/g) || [];
  const result = new Set();
  for (let i = 0; i <= tokens.length - k; i++) result.add(JSON.stringify(tokens.slice(i, i + k)));
  return result;
}
export function similarity(a, b) {
  const x = shingles(a), y = shingles(b);
  if (!x.size || !y.size) return 0;
  let intersection = 0; for (const s of x) if (y.has(s)) intersection++;
  return intersection / (x.size + y.size - intersection);
}
export function analyze(data, minFanout = 3) {
  if (!data || !Array.isArray(data.prs)) throw Error('missing or invalid prs');
  if (!Array.isArray(data.sources)) throw Error('missing or invalid sources');
  if (!Number.isInteger(minFanout) || minFanout < 1) throw Error('min-fanout must be a positive integer');
  const ids = new Set();
  for (const s of data.sources) {
    if (!s || typeof s.site_id !== 'string' || !s.site_id || typeof s.text !== 'string' || typeof s.marker !== 'string' || typeof s.path !== 'string' || !Number.isInteger(s.line) || s.line < 1 || ids.has(s.site_id)) throw Error('invalid or duplicate source site');
    ids.add(s.site_id);
  }
  const events = data.review_events ?? [];
  if (!Array.isArray(events) || events.some(e => !e || typeof e.pr !== 'string' || typeof e.hunk_id !== 'string' || typeof e.change_requested !== 'boolean')) throw Error('invalid review_events');
  const codified = data.codified ?? [];
  if (!Array.isArray(codified) || codified.some(x => typeof x !== 'string')) throw Error('invalid codified');
  const stats = data.sources.map(s => ({site_id:s.site_id, marker:s.marker, path:s.path, line:s.line, clones:0, prs:new Set(), modules:new Set(), rework_clones:0, codified:codified.includes(s.site_id)}));
  let added = 0, clones = 0, rework = 0; const seenPr = new Set(); const buckets = new Map();
  for (const pr of data.prs) {
    if (!pr || typeof pr.id !== 'string' || !pr.id || seenPr.has(pr.id) || !Array.isArray(pr.hunks)) throw Error('invalid or duplicate prs entry');
    seenPr.add(pr.id); const seenHunks = new Set(); let prClone = false, prRework = false;
    for (const h of pr.hunks) {
      if (!h || typeof h.id !== 'string' || !h.id || seenHunks.has(h.id) || typeof h.text !== 'string' || typeof h.path !== 'string') throw Error('invalid or duplicate hunk');
      seenHunks.add(h.id); added++;
      let best = -1, bestScore = 0.6;
      data.sources.forEach((s, i) => { const score = similarity(s.text, h.text); if (score >= bestScore && (best < 0 || score > bestScore)) {best = i; bestScore = score;} });
      if (best < 0) continue;
      const requested = events.some(e => e.pr === pr.id && e.hunk_id === h.id && e.change_requested);
      const s = stats[best]; s.clones++; s.prs.add(pr.id); s.modules.add(h.path); if (requested) s.rework_clones++;
      clones++; prClone = true; if (requested) { rework++; prRework = true; }
    }
    const bucket = typeof pr.release === 'string' && pr.release ? pr.release : 'unspecified';
    const b = buckets.get(bucket) || {release:bucket, prs:0, prs_with_clones:0, prs_with_rework:0}; b.prs++; if (prClone) b.prs_with_clones++; if (prRework) b.prs_with_rework++; buckets.set(bucket,b);
  }
  const sources = stats.filter(s => s.clones >= minFanout).map(s => ({...s, prs:[...s.prs].sort(), modules:[...s.modules].sort(), fanout_score:s.rework_clones})).sort((a,b) => b.fanout_score-a.fanout_score || b.clones-a.clones || a.site_id.localeCompare(b.site_id));
  return {sources, totals:{added_hunks:added, clone_hunks:clones, clone_share:added ? clones/added : 0, rework_share_of_clones:clones ? rework/clones : 0, review_events_available:Array.isArray(data.review_events)}, releases:[...buckets.values()].map(b => ({...b, clone_share:b.prs_with_clones/b.prs}))};
}
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer:50*1024*1024}); }
export function fromGit(repo, range) {
  if (typeof range !== 'string' || !/^[^\s.][^\s]*\.\.[^\s.][^\s]*$/.test(range) || range.includes('...') || range.startsWith('-')) throw Error('range must be base..head');
  const [base, head] = range.split('..'); if (!base || !head || head.includes('..')) throw Error('range must be base..head');
  git(repo,['rev-parse','--verify', `${base}^{commit}`]); git(repo,['rev-parse','--verify', `${head}^{commit}`]);
  const paths = git(repo,['ls-tree','-r','--name-only','-z',base]).split('\0').filter(Boolean); const sources=[];
  for (const path of paths) {
    let content; try { content=git(repo,['show',`${base}:${path}`]); } catch { continue; }
    if (content.includes('\0')) continue;
    const lines=content.split('\n');
    for (let i=0;i<lines.length;i++) {
      const marker=lines[i].match(/\b(?:workaround|anti[- ]pattern|hack|fixme|temporary)\b/i); if (!marker) continue;
      // A bounded marker-centered site is reproducible and preserves its pre-change line.
      const text=lines.slice(i, Math.min(lines.length,i+8)).join('\n');
      sources.push({site_id:`${path}:${i+1}`,path,line:i+1,marker:marker[0],text});
    }
  }
  const commits=git(repo,['rev-list','--reverse','--no-merges',range]).trim().split('\n').filter(Boolean); const prs=[];
  for (const id of commits) {
    const patch=git(repo,['show','--format=','--no-ext-diff','--no-renames','--unified=0',id,'--']); let path='', text=[], hunks=[], n=0;
    const flush=()=>{if(text.length) hunks.push({id:String(++n),path,text:text.join('\n')}); text=[];};
    for (const line of patch.split('\n')) {
      if (line.startsWith('diff --git ')) {flush(); path='';}
      else if (line.startsWith('+++ b/')) path=line.slice(6);
      else if (line.startsWith('@@ ')) flush();
      else if (line.startsWith('+') && !line.startsWith('+++')) text.push(line.slice(1));
    }
    flush(); prs.push({id,hunks});
  }
  return {sources,prs};
}
