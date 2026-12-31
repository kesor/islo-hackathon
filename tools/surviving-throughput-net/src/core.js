(function (root) {
'use strict';
const DAY = 86400000;
function parse(text) {
  const seen = new Set();
  return text.split(/\r?\n/).flatMap((line, i) => {
    if (!line.trim()) return [];
    let c; try { c = JSON.parse(line); } catch { throw Error(`Line ${i + 1}: invalid JSON`); }
    if (!c || typeof c !== 'object' || typeof c.sha !== 'string' || !c.sha.trim() || typeof c.date !== 'string' || !Number.isFinite(Date.parse(c.date)) || typeof c.subject !== 'string' || (c.body != null && typeof c.body !== 'string') || !Array.isArray(c.files) || c.files.some(f => !f || typeof f.path !== 'string' || !f.path || !Number.isSafeInteger(f.added) || f.added < 0 || !Number.isSafeInteger(f.deleted) || f.deleted < 0) || (c.release != null && (typeof c.release !== 'string' || !c.release.trim()))) throw Error(`Line ${i + 1}: invalid commit`);
    if (seen.has(c.sha)) throw Error(`Line ${i + 1}: duplicate sha`); seen.add(c.sha);
    return [{sha:c.sha, date:new Date(c.date).toISOString(), subject:c.subject, body:c.body || '', files:c.files.map(f => ({path:f.path, added:f.added, deleted:f.deleted})), ...(c.release ? {release:c.release} : {})}];
  }).sort((a,b) => a.date.localeCompare(b.date) || a.sha.localeCompare(b.sha));
}
function analyze(commits, opts = {}) {
  const asOf = Date.parse(opts.asOf || new Date().toISOString()), days = opts.windowDays ?? 14, mode = opts.bucket || 'week';
  if (!Number.isFinite(asOf) || !Number.isFinite(days) || days < 0 || !['week','release'].includes(mode)) throw Error('Invalid analysis options');
  const cs = commits.filter(c => Date.parse(c.date) <= asOf).map(c => ({...c, time:Date.parse(c.date), lines:c.files.reduce((n,f) => n+f.added+f.deleted,0), kind:/^revert\b/i.test(c.subject) || /this reverts commit\s+[\da-z]+/i.test(c.body) ? 'revert' : /^(?:fix|hotfix)\b/i.test(c.subject) || /\b(?:fixes|closes)\s+#\d+/i.test(c.body+' '+c.subject) ? 'fix' : 'value'}));
  const bySha = new Map(cs.map(c => [c.sha,c]));
  const resolve = s => { const matches = cs.filter(c => c.sha.startsWith(s)); return matches.length === 1 ? matches[0] : null; };
  const impacted = new Set();
  for (const c of cs) {
    if (c.kind === 'revert') {
      const ref = /this reverts commit\s+([\da-z]+)/i.exec(c.body) || /\brevert\s+(?:commit\s+)?([0-9a-f]{7,})\b/i.exec(c.subject);
      let target = ref && resolve(ref[1]); const visited = new Set();
      while (target && target.kind === 'revert' && !visited.has(target.sha)) { visited.add(target.sha); const m = /this reverts commit\s+([\da-z]+)/i.exec(target.body) || /\brevert\s+(?:commit\s+)?([0-9a-f]{7,})\b/i.exec(target.subject); target = m && resolve(m[1]); }
      if (target && target.kind === 'value' && c.time >= target.time && c.time-target.time <= days*DAY) impacted.add(target.sha);
    } else if (c.kind === 'fix') {
      const paths = new Set(c.files.map(f => f.path));
      for (const v of cs) if (v.kind === 'value' && c.time >= v.time && c.time-v.time <= days*DAY && v.files.some(f => paths.has(f.path))) impacted.add(v.sha);
    }
  }
  const groups = new Map();
  for (const c of cs) {
    let key, end;
    if (mode === 'week') { const d = new Date(c.time); const start = Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()) - ((d.getUTCDay()+6)%7)*DAY; key = new Date(start).toISOString().slice(0,10); end = start+7*DAY; }
    else { if (!c.release) throw Error(`Commit ${c.sha}: release bucket requires a release field`); key=c.release; end=c.time; }
    if (!groups.has(key)) groups.set(key,{key, end, commits:[]}); const g=groups.get(key); g.end=Math.max(g.end,end); g.commits.push(c);
  }
  const changelog = opts.changelog; const linked = c => {
    if (typeof changelog !== 'string') return false;
    const escaped = c.sha.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if (new RegExp(`(^|[^a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`,'i').test(changelog)) return true;
    const prs = [...(c.subject+'\n'+c.body).matchAll(/(?:#|\bPR\s*#?)(\d+)\b/gi)].map(m => m[1]);
    return prs.some(n => new RegExp(`(?:#|\\bPR\\s*#?)${n}(?!\\d)`,'i').test(changelog));
  };
  const buckets=[...groups.values()].sort((a,b) => Math.min(...a.commits.map(c=>c.time))-Math.min(...b.commits.map(c=>c.time)) || a.key.localeCompare(b.key)).map(g => {
    const values=g.commits.filter(c=>c.kind==='value'), failures=g.commits.filter(c=>c.kind!=='value'), surviving=values.filter(c=>!impacted.has(c.sha));
    const sum = arr => arr.reduce((n,c)=>n+c.lines,0), gross=sum(values), failure=sum(failures), net=sum(surviving), closes=g.end+days*DAY, censored=asOf<closes;
    const b={bucket:g.key, window_closes:new Date(closes).toISOString(), censored, gross_changes:values.length, gross_lines:gross, failure_changes:failures.length, failure_lines:failure, rework_share:gross+failure ? failure/(gross+failure) : null, surviving_value_lines:censored?null:net, net_surviving_ratio:censored||!gross?null:net/gross, customer_linked_surviving_lines:censored||typeof changelog!=='string'?null:sum(surviving.filter(linked)), flags:[], commits:g.commits.map(c=>({sha:c.sha,subject:c.subject,kind:c.kind,non_surviving:c.kind==='value'&&impacted.has(c.sha)}))};
    if (b.rework_share !== null && b.rework_share>=.3) b.flags.push('REWORK_BURN');
    if (!censored && typeof changelog==='string' && net>0 && b.customer_linked_surviving_lines/net<.5) b.flags.push('CUSTOMER_GAP');
    return b;
  });
  for (let i=1;i<buckets.length;i++) { const a=buckets[i-1], b=buckets[i]; if (!a.censored && !b.censored && a.gross_lines>0 && b.gross_lines>=a.gross_lines*1.25 && b.surviving_value_lines<=a.surviving_value_lines*1.05) b.flags.push('OUTPUT_WITHOUT_NET'); }
  return {bucket:mode,window_days:days,as_of:new Date(asOf).toISOString(),buckets};
}
const api={parse,analyze}; if (typeof module !== 'undefined' && module.exports) module.exports=api; else root.ThroughputNet=api;
})(globalThis);
