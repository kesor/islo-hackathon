import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const levels = ['low', 'standard', 'high'];
function glob(pattern) {
  let s = '^';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') { if (pattern[i + 1] === '*') { i++; if (pattern[i + 1] === '/') { i++; s += '(?:.*/)?'; } else s += '.*'; } else s += '[^/]*'; }
    else if (c === '?') s += '[^/]';
    else s += c.replace(/[\\^$+?.()|{}\[\]]/g, '\\$&');
  }
  return new RegExp(s + '$');
}
export function tierFor(path, rules) { return rules.find(r => glob(r.glob).test(path))?.tier ?? 'standard'; }
function git(repo, ...args) { try { return execFileSync('git', ['-C', repo, '-c', 'color.ui=false', ...args], {encoding:'utf8', maxBuffer: 32 * 1024 * 1024, stdio:['ignore','pipe','pipe']}); } catch (e) { throw new Error(`git ${args[0]} failed: ${String(e.stderr || e.message).trim()}`); } }
function hash(text) { return createHash('sha256').update(text).digest('hex'); }
export function parseRange(text, rules) {
  let identical=0, changed=0, added=0, dropped=0, add=0, remove=0, highHunks=0, kind='', path='', inHunk=false, hunkHigh=false, incomplete=false;
  const excerpts=[];
  for (const line of text.split(/\r?\n/)) {
    const header=line.match(/^\s*(?:\d+:\s+[0-9a-f]+|-:\s+-+)\s+([=!<>])\s+(?:\d+:\s+[0-9a-f]+|-:\s+-+)(?:\s|$)/i);
    if (header) { kind=header[1]; inHunk=false; path=''; if(kind==='=') identical++; if(kind==='!') changed++; if(kind==='>') added++; if(kind==='<') dropped++; continue; }
    if(kind!=='!') continue;
    if (/binary files|GIT binary patch/i.test(line)) incomplete=true;
    const file=line.match(/^\s*(?:\+\+\+|---) [ab]\/(.*)$/); if(file) { path=file[1]; continue; }
    const context=line.match(/^    @@ (.+)$/); if(context && !context[1].startsWith('-')) { path=context[1]; inHunk=true; if(tierFor(path,rules)==='high') highHunks++; continue; }
    if (/^\s*@@/.test(line)) { inHunk=true; hunkHigh=tierFor(path,rules)==='high'; if(hunkHigh) highHunks++; continue; }
    if(!inHunk) continue;
    // range-diff is a diff of patches: the first column is the outer diff,
    // the second is the original patch's +/- marker.
    const patch=line.startsWith('    ') ? line.slice(4) : line;
    const outer=patch[0], inner=patch[1];
    if ((outer==='+' || outer==='-') && (inner==='+' || inner==='-')) {
      if ((outer==='+' && inner==='+') || (outer==='-' && inner==='-')) add++;
      else remove++;
      excerpts.push((outer==='+' && inner==='+' || outer==='-' && inner==='-' ? '+' : '-') + patch.slice(2));
    }
  }
  return {identical,changed,added,dropped,add,remove,highHunks,excerpts,incomplete:incomplete || added>0};
}
function parseDiff(text, rules) {
  let add=0,remove=0,highHunks=0,path='',inHunk=false; const excerpts=[];
  for(const line of text.split(/\r?\n/)) {
    const f=line.match(/^\+\+\+ b\/(.*)$/); if(f) {path=f[1];continue;}
    if(line.startsWith('@@')) {inHunk=true;if(tierFor(path,rules)==='high') highHunks++;continue;}
    if(line.startsWith('diff --git ')) {inHunk=false;continue;}
    if(inHunk && (line[0]==='+' || line[0]==='-')) {line[0]==='+'?add++:remove++;excerpts.push(line);}
  }
  return {identical:0,changed:add+remove?1:0,added:0,dropped:0,add,remove,highHunks,excerpts};
}
export function audit(events, rules, opts={}) {
  if(!Array.isArray(events) || !Array.isArray(rules) || rules.some(r=>!r || typeof r.glob!=='string' || !levels.includes(r.tier))) throw Error('events and tier rules must be arrays; rules need glob and tier');
  const ids=new Set();
  const prs=events.map(e=>{
    if(!e || !Number.isSafeInteger(e.pr) || e.pr<1 || ids.has(e.pr) || !['merge','squash','rebase'].includes(e.merge_method) || !Array.isArray(e.changed_paths) || e.changed_paths.some(p=>typeof p!=='string') || !['approved_sha','pre_merge_sha','merged_sha'].every(k=>typeof e[k]==='string' && /^[a-f0-9]{4,64}$/i.test(e[k])) || !(e.released_tag===null || typeof e.released_tag==='string')) throw Error('malformed event or duplicate PR');
    ids.add(e.pr);
    const tier=e.changed_paths.length ? e.changed_paths.reduce((t,p)=>levels[Math.max(levels.indexOf(t),levels.indexOf(tierFor(p,rules)))], 'low') : 'standard';
    const capture=opts.dir && join(opts.dir,`pr-${e.pr}.txt`);
    let text, parsed, source='range-diff';
    if(capture && existsSync(capture)) { text=readFileSync(capture,'utf8'); parsed=parseRange(text,rules); }
    else if(opts.repo && e.merge_method==='squash') { text=git(opts.repo,'diff','--no-ext-diff','--no-color',e.approved_sha,e.merged_sha,'--'); parsed=parseDiff(text,rules); source='squash-diff'; }
    else if(opts.repo) {
      const base=e.base_sha || git(opts.repo,'merge-base',e.approved_sha,e.pre_merge_sha).trim();
      text=git(opts.repo,'range-diff','--no-color',`${base}..${e.approved_sha}`,`${base}..${e.pre_merge_sha}`); parsed=parseRange(text,rules);
    } else if(e.merge_method==='squash' && opts.dir && existsSync(join(opts.dir,`pr-${e.pr}.squash.diff`))) { text=readFileSync(join(opts.dir,`pr-${e.pr}.squash.diff`),'utf8'); parsed=parseDiff(text,rules); source='squash-diff'; }
    else throw Error(`PR ${e.pr}: missing ${e.merge_method} evidence`);
    if(text.trim() && source==='range-diff' && parsed.identical+parsed.changed+parsed.added+parsed.dropped===0) throw Error(`PR ${e.pr}: invalid range-diff capture`);
    const drift=parsed.changed+parsed.added+parsed.dropped>0;
    return {pr:e.pr,tier,merge_method:e.merge_method,commits_total:parsed.identical+parsed.changed+parsed.added+parsed.dropped,commits_identical:parsed.identical,commits_changed:parsed.changed,commits_added:parsed.added,commits_dropped:parsed.dropped,unreviewed_added_lines:parsed.add,unreviewed_removed_lines:parsed.remove,high_tier_hunk_count:parsed.highHunks,re_review_required:drift,released_tag:e.released_tag,evidence_sha256:hash(text),evidence_source:source,line_counts_complete:!parsed.incomplete,merged_lines:Number.isSafeInteger(e.merged_lines)&&e.merged_lines>=0?e.merged_lines:null,hunk_excerpts:parsed.excerpts};
  }).sort((a,b)=>a.pr-b.pr);
  const tiers=Object.fromEntries(levels.slice().reverse().map(t=>{const rows=prs.filter(p=>p.tier===t), lines=rows.reduce((n,p)=>n+p.unreviewed_added_lines+p.unreviewed_removed_lines,0), complete=rows.every(p=>p.merged_lines!==null && p.line_counts_complete), denominator=rows.reduce((n,p)=>n+(p.merged_lines??0),0); return [t,{merged_prs:rows.length,prs_with_drift:rows.filter(p=>p.re_review_required).length,unreviewed_lines:lines,share_of_merged_lines_unreviewed:complete&&denominator?lines/denominator:null,released_unreviewed_lines:rows.filter(p=>p.released_tag!==null).reduce((n,p)=>n+p.unreviewed_added_lines+p.unreviewed_removed_lines,0),line_counts_complete:rows.every(p=>p.line_counts_complete)}];}));
  return {prs,tiers};
}
