import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const extractors = new Set(['js-exports', 'py-all', 'cli-help', 'json-keys']);
export function manifestFile(file) {
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new Error(`Invalid manifest: ${e.message}`); }
  const surfaces = Array.isArray(data) ? data : data.surfaces;
  if (!Array.isArray(surfaces) || !surfaces.length) throw new Error('Manifest needs a nonempty surfaces array');
  for (const s of surfaces) if (!s || typeof s.glob !== 'string' || !s.glob || !extractors.has(s.extractor) || (s.surface !== undefined && typeof s.surface !== 'string')) throw new Error('Each surface needs glob and a known extractor');
  return surfaces.map(s => ({...s, surface: s.surface || s.glob}));
}
function git(repo, args) { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer: 32 * 1024 * 1024, stdio:['ignore','pipe','pipe']}); }
function globRegex(glob) {
  let out = '^';
  for (let i=0;i<glob.length;i++) {
    const c=glob[i];
    if (c==='*' && glob[i+1]==='*') { i++; if(glob[i+1]==='/') { i++; out+='(?:.*/)?'; } else out+='.*'; }
    else if(c==='*') out+='[^/]*'; else if(c==='?') out+='[^/]'; else out+=c.replace(/[\\^$+?.()|{}\[\]]/g,'\\$&');
  }
  return new RegExp(out+'$');
}
export function extract(text, kind) {
  const result = {};
  if (kind === 'json-keys') {
    const walk = (obj, prefix='') => { if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return; for (const key of Object.keys(obj).sort()) { const path=prefix ? `${prefix}.${key}` : key; result[path]=JSON.stringify(obj[key]); walk(obj[key],path); } };
    walk(JSON.parse(text));
  } else if (kind === 'js-exports') {
    for (const line of text.split(/\r?\n/)) {
      let m = line.match(/^\s*export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([\w$]+)/);
      if (m) result[m[1]]=line.trim();
      m=line.match(/^\s*export\s*\{([^}]+)\}/); if(m) for(const part of m[1].split(',')) { const p=part.trim().split(/\s+as\s+/); if(p[0]) result[p[1]||p[0]]=line.trim(); }
      if (/^\s*export\s+default\s+(?!function\s+\w|class\s+\w)/.test(line)) result.default=line.trim();
    }
  } else if (kind === 'py-all') {
    const m=text.match(/\b__all__\s*=\s*[\[(]([\s\S]*?)[\])]/); if(m) for (const item of m[1].matchAll(/['"]([^'"]+)['"]/g)) { const sym=item[1]; const declaration=text.split(/\r?\n/).find(l=>new RegExp('^\\s*(?:async\\s+)?(?:def|class)\\s+'+sym.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b|^\\s*'+sym.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*=').test(l)); result[sym]=declaration?.trim() || sym; }
  } else if (kind === 'cli-help') {
    for (const line of text.split(/\r?\n/)) for (const match of line.matchAll(/--[a-zA-Z][\w-]*/g)) result[match[0]]=line.trim();
  } else throw new Error(`Unknown extractor: ${kind}`);
  return result;
}
export function diff(before, after) {
  const added=[], removed=[], changed=[];
  for (const key of Object.keys(after).sort()) if (!(key in before)) added.push(key); else if(before[key]!==after[key]) changed.push(key);
  for (const key of Object.keys(before).sort()) if (!(key in after)) removed.push(key);
  return {added,removed,changed};
}
function changelogEntries(text, tag) {
  const sections = text.split(/(?=^##\s+)/m); const normalized=tag.replace(/^v/, '');
  const section=sections.find(s=> { const h=s.split(/\r?\n/,1)[0]; const m=h.match(/^##\s+\[?([^\]\s]+)\]?/); return m && m[1].replace(/^v/,'')===normalized; }) || '';
  let category=''; const entries=[];
  for(const line of section.split(/\r?\n/)) { const h=line.match(/^###\s+(Added|Changed|Fixed|Removed)\s*$/i); if(h) category=h[1].toLowerCase(); else if(/^###\s/.test(line)) category=''; else if(category && /^\s*[-*+]\s+/.test(line)) entries.push({category,text:line.trim().replace(/^[-*+]\s*/, '')}); }
  return entries;
}
function mentions(text, sym) { let pos=text.indexOf(sym); while(pos!==-1) { const before=text[pos-1]||'', after=text[pos+sym.length]||''; if(!/[\w$]/.test(before) && !/[\w$]/.test(after)) return true; pos=text.indexOf(sym,pos+1); } return false; }
export function reportFromSnapshots(snapshots, window=2, from, to) {
  const releases=[], history=new Map(), hotspots=new Map();
  for (let i=0;i<snapshots.length;i++) {
    const snap=snapshots[i], prev=snapshots[i-1]?.surfaces || {}, entries=changelogEntries(snap.changelog||'',snap.tag);
    const value=[], rework=[], unlinked=[], details=[], changes={added:[],removed:[],changed:[]};
    for(const surface of Object.keys(snap.surfaces).concat(Object.keys(prev)).filter((x,j,a)=>a.indexOf(x)===j).sort()) {
      const d=diff(prev[surface]||{},snap.surfaces[surface]||{});
      for(const type of ['added','removed','changed']) for(const symbol of d[type]) {
        const item={symbol,surface}; changes[type].push(item);
        const key=JSON.stringify([surface,symbol]), recent=(history.get(key)||[]).some(n=>i-n < window);
        const links=entries.filter(e=>mentions(e.text,symbol)); const linked=links.some(e=>e.category==='added'||e.category==='changed');
        // Removed surface is included in the denominator as rework: it is not new value.
        const isRework=recent || !linked || type==='removed';
        (isRework?rework:value).push(item); if(!linked) unlinked.push(item);
        details.push({...item,change:type,classification:isRework?'rework':'value',changelog:links});
        history.set(key,[...(history.get(key)||[]),i]);
        const h=hotspots.get(key)||{symbol,surface,changes:0,releases:[]}; h.changes++; h.releases.push(snap.tag); hotspots.set(key,h);
      }
    }
    releases.push({tag:snap.tag,value_symbols:value,rework_symbols:rework,unlinked_symbols:unlinked,rework_ratio:value.length+rework.length ? rework.length/(value.length+rework.length) : 0, ...changes, details});
  }
  const start=from ? snapshots.findIndex(s=>s.tag===from) : 0, end=to ? snapshots.findIndex(s=>s.tag===to) : snapshots.length-1;
  if(start<0||end<0||start>end) throw new Error('Invalid --from or --to tag');
  const selected=releases.slice(start,end+1), tags=new Set(selected.map(r=>r.tag));
  const hs=[...hotspots.values()].map(h=>({...h,releases:h.releases.filter(t=>tags.has(t))})).map(h=>({...h,changes:h.releases.length})).filter(h=>h.changes>1).sort((a,b)=>b.changes-a.changes || a.surface.localeCompare(b.surface,'en') || a.symbol.localeCompare(b.symbol,'en'));
  return {schema_version:1,window_releases:window,releases:selected,hotspots:hs};
}
export function loadSnapshots(repo, surfaces) {
  let tags;
  try { git(repo,['rev-parse','--git-dir']); tags=git(repo,['tag','--list','v*','--sort=version:refname']).trim().split('\n').filter(Boolean); } catch { throw new Error('Cannot read git repository'); }
  if(!tags.length) throw new Error('No v* release tags');
  return tags.map(tag=> {
    const files=git(repo,['ls-tree','-r','--name-only','-z',tag]).split('\0').filter(Boolean), snapshot={};
    for(const s of surfaces) {
      const found=files.filter(f=>globRegex(s.glob).test(f)); const symbols={};
      for(const file of found) { const extracted=extract(git(repo,['show',`${tag}:${file}`]),s.extractor); for(const [symbol,value] of Object.entries(extracted)) { if (symbol in symbols) throw new Error(`Duplicate symbol ${symbol} in surface ${s.surface}`); symbols[symbol]=value; } }
      if(snapshot[s.surface]) throw new Error(`Duplicate surface ${s.surface}`); snapshot[s.surface]=symbols;
    }
    const changelog=files.includes('CHANGELOG.md') ? git(repo,['show',`${tag}:CHANGELOG.md`]) : '';
    return {tag,surfaces:snapshot,changelog};
  });
}
