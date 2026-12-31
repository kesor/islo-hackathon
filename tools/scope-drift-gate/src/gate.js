(function (root) {
  'use strict';
  const stop = new Set('a an and are as at be by change changes fix for from in into is it of on or the this to update with'.split(' '));
  const tokens = s => String(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const sorted = values => [...new Set(values)].sort();
  function rejectPeople(value, path = '$') {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      const p = Array.isArray(value) ? `${path}[${key}]` : `${path}.${key}`;
      if (/(author|reviewer)/i.test(key)) throw new Error(`Person field not allowed: ${p}`);
      rejectPeople(child, p);
    }
  }
  function fail(message) { throw new Error(message); }
  function analyze(mr) {
    rejectPeople(mr);
    if (!mr || typeof mr !== 'object' || Array.isArray(mr)) fail('MR must be an object');
    if (typeof mr.title !== 'string') fail('title must be a string');
    for (const key of ['linked_issues', 'commits', 'files']) if (!Array.isArray(mr[key])) fail(`${key} must be an array`);
    for (const issue of mr.linked_issues) if (!issue || !['string', 'number'].includes(typeof issue.id) || typeof issue.title !== 'string') fail('linked_issues require id and title');
    for (const commit of mr.commits) if (!commit || typeof commit.sha !== 'string' || typeof commit.subject !== 'string') fail('commits require sha and subject');
    for (const file of mr.files) if (!file || typeof file.path !== 'string' || !file.path || !Number.isSafeInteger(file.added) || file.added < 0 || !Number.isSafeInteger(file.deleted) || file.deleted < 0) fail('files require path and nonnegative integer added and deleted');
    const map = mr.area_map ?? {};
    if (!map || typeof map !== 'object' || Array.isArray(map) || Object.entries(map).some(([k, v]) => !k || typeof v !== 'string' || !v)) fail('area_map must map nonempty prefixes to nonempty area names');
    const prefixes = Object.keys(map).sort((a, b) => b.length - a.length || a.localeCompare(b, 'en'));
    const terms = sorted(tokens([mr.title, ...mr.commits.map(c => c.subject), ...mr.linked_issues.flatMap(i => [i.id, i.title])].join(' ')).filter(t => t.length >= 3 && !stop.has(t)));
    const files = mr.files.map(f => {
      const prefix = prefixes.find(p => f.path === p || f.path.startsWith(p.endsWith('/') ? p : p + '/'));
      return {...f, area: prefix === undefined ? f.path.split('/')[0] : map[prefix]};
    });
    const areas = sorted(files.map(f => f.area));
    const declared = areas.filter(area => tokens(area).some(part => terms.some(term => term === part || (term.length >= 4 && part.length >= 4 && (part.startsWith(term) || term.startsWith(part))))));
    const undeclared = areas.filter(a => !declared.includes(a));
    const total = files.reduce((n, f) => n + f.added + f.deleted, 0);
    const unlines = files.filter(f => undeclared.includes(f.area)).reduce((n, f) => n + f.added + f.deleted, 0);
    const verdict = terms.length === 0 && mr.linked_issues.length === 0 ? 'needs-intent' : undeclared.length ? 'split' : 'ready';
    return {verdict, declared_terms: terms, declared_areas: declared, changed_areas: areas, undeclared_areas: undeclared, undeclared_lines: unlines, total_lines: total, undeclared_share: total ? unlines / total : 0, pull_out_candidates: sorted(files.filter(f => undeclared.includes(f.area)).map(f => f.path))};
  }
  function history(items) {
    rejectPeople(items);
    if (!Array.isArray(items)) fail('history must be an array');
    const weeks = new Map();
    for (const mr of items) {
      if (typeof mr.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(mr.merged_at) || !Number.isFinite(Date.parse(mr.merged_at))) fail('merged_at must be an ISO timestamp');
      const d = new Date(mr.merged_at); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
      const week = d.toISOString().slice(0, 10), result = analyze(mr);
      if (!weeks.has(week)) weeks.set(week, {week, ready: 0, split: 0, 'needs-intent': 0, undeclared_lines: 0, total_lines: 0});
      const row = weeks.get(week); row[result.verdict]++; row.undeclared_lines += result.undeclared_lines; row.total_lines += result.total_lines;
    }
    return [...weeks.values()].sort((a,b) => a.week < b.week ? -1 : a.week > b.week ? 1 : 0).map(r => ({...r, undeclared_share: r.total_lines ? r.undeclared_lines / r.total_lines : 0}));
  }
  root.ScopeDriftGate = {analyze, history};
})(globalThis);
