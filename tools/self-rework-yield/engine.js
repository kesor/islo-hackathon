/* Shared, dependency-free analysis. Input is immediately reduced to the fields used below. */
(function (root) {
  'use strict';
  function fail(path, message) { throw new Error(path + ': ' + message); }
  function array(value, path) { if (!Array.isArray(value)) fail(path, 'expected array'); return value; }
  function date(value, path) { if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) fail(path, 'expected timestamp'); return Date.parse(value); }
  function analyze(input, options = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail('$', 'expected object');
    const prs = array(input.prs, '$.prs').map((p, i) => {
      const path = `$.prs[${i}]`;
      if (!p || typeof p !== 'object') fail(path, 'expected object');
      if (!(typeof p.id === 'string' || (typeof p.id === 'number' && Number.isFinite(p.id)))) fail(path + '.id', 'expected string or number');
      if (typeof p.repository !== 'string' || !p.repository) fail(path + '.repository', 'expected nonempty string');
      const commits = array(p.commits, path + '.commits').map((c, j) => {
        if (!c || typeof c !== 'object') fail(`${path}.commits[${j}]`, 'expected object');
        if (typeof c.patch !== 'string') fail(`${path}.commits[${j}].patch`, 'expected unified git patch string');
        return { time: date(c.timestamp, `${path}.commits[${j}].timestamp`), patch: c.patch };
      });
      const events = array(p.review_events, path + '.review_events').map((e, j) => {
        if (!e || typeof e !== 'object' || typeof e.type !== 'string') fail(`${path}.review_events[${j}].type`, 'expected event type');
        return { type: e.type, time: date(e.timestamp, `${path}.review_events[${j}].timestamp`) };
      });
      const links = array(p.issue_links, path + '.issue_links');
      if (links.some(x => typeof x !== 'string' || !x.trim())) fail(path + '.issue_links', 'expected nonempty strings');
      return { id: p.id, repository: p.repository, commits, events, customer_linked: links.length > 0, path };
    });
    if (options.window != null && (!Number.isFinite(options.window) || options.window <= 0)) fail('--window', 'expected positive number of days');
    const allTimes = prs.flatMap(p => p.commits.map(c => c.time).concat(p.events.map(e => e.time)));
    const cutoff = options.window != null && allTimes.length ? Math.max(...allTimes) - options.window * 86400000 : -Infinity;
    const rows = [];
    for (const p of prs) {
      p.commits.sort((a, b) => a.time - b.time);
      const requests = p.events.filter(e => e.type === 'review_requested').map(e => e.time);
      const request = requests.length ? Math.min(...requests) : Infinity;
      const files = new Map(); let pre = 0, post = 0, reviewed = 0;
      for (const commit of p.commits) {
        let reworked = false, file = null, oldLine = 0, newLine = 0, delta = 0, inHunk = false, oldRemaining = 0, newRemaining = 0, original = null, oldOffset = 0, oldFile = null;
        const lines = commit.patch.split('\n');
        function endHunk() { if (inHunk && (oldRemaining !== 0 || newRemaining !== 0)) fail(p.path + '.commits.patch', 'hunk line counts do not match'); inHunk = false; }
        for (const line of lines) {
          if (line.startsWith('diff --git ')) { endHunk(); file = null; oldFile = null; delta = 0; continue; }
          if (line.startsWith('rename from ') || line.startsWith('rename to ') || line.startsWith('Binary files ') || line === 'GIT binary patch') fail(p.path + '.commits.patch', 'renames and binary patches are not supported');
          if (line.startsWith('--- ')) { const name = line.slice(4).split('\t')[0]; oldFile = name.startsWith('a/') ? name.slice(2) : name; continue; }
          if (line.startsWith('+++ ')) {
            const name = line.slice(4).split('\t')[0];
            file = name === '/dev/null' ? oldFile : (name.startsWith('b/') ? name.slice(2) : name);
            if (!file || file === '/dev/null') fail(p.path + '.commits.patch', 'invalid file header');
            if (!files.has(file)) files.set(file, new Set());
            continue;
          }
          const h = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
          if (h) {
            endHunk(); if (!file) fail(p.path + '.commits.patch', 'hunk missing file header');
            oldLine = Number(h[1]); newLine = Number(h[3]); oldRemaining = h[2] === undefined ? 1 : Number(h[2]); newRemaining = h[4] === undefined ? 1 : Number(h[4]);
            // Shift untouched provenance from old to new coordinates as each hunk is applied.
            const tracked = files.get(file); original = tracked; oldOffset = delta; const start = oldLine + delta;
            const oldCount = oldRemaining, newCount = newRemaining;
            const shifted = new Set();
            for (const n of tracked) { if (n >= start + oldCount) shifted.add(n + newCount - oldCount); else if (n < start) shifted.add(n); }
            files.set(file, shifted); delta += newCount - oldCount; inHunk = true; continue;
          }
          if (!inHunk) { if (line.startsWith('@@')) fail(p.path + '.commits.patch', 'invalid hunk header'); continue; }
          if (oldRemaining === 0 && newRemaining === 0) { inHunk = false; continue; }
          const tracked = files.get(file);
          if (line[0] === ' ') { if (original.has(oldLine + oldOffset)) tracked.add(newLine); oldLine++; newLine++; oldRemaining--; newRemaining--; }
          else if (line[0] === '-') { if (original.has(oldLine + oldOffset)) reworked = true; oldLine++; oldRemaining--; }
          else if (line[0] === '+') { tracked.add(newLine); newLine++; newRemaining--; }
          else if (line.startsWith('\\ No newline')) continue;
          else fail(p.path + '.commits.patch', 'invalid hunk line');
          if (oldRemaining < 0 || newRemaining < 0) fail(p.path + '.commits.patch', 'hunk line counts do not match');
        }
        endHunk();
        if (commit.time >= cutoff) {
          if (commit.time >= request) { reviewed++; if (reworked) post++; }
          else if (reworked) pre++;
        }
      }
      if (p.commits.some(c => c.time >= cutoff) || p.events.some(e => e.time >= cutoff)) rows.push({ repository: p.repository, id: p.id, pre_request: pre, post_request: post, reviewed_commits: reviewed, yield_at_review: reviewed ? 1 - post / reviewed : 1, customer_linked: p.customer_linked });
    }
    const repositories = [...new Set(rows.map(r => r.repository))].sort().map(repository => {
      const group = rows.filter(r => r.repository === repository), post = group.reduce((n, r) => n + r.post_request, 0), reviewed = group.reduce((n, r) => n + r.reviewed_commits, 0);
      const segment = linked => { const s = group.filter(r => r.customer_linked === linked); const r = s.reduce((n, x) => n + x.reviewed_commits, 0), p = s.reduce((n, x) => n + x.post_request, 0); return { prs: s.length, post_request: p, reviewed_commits: r, share_of_reviewed_commits: r ? p / r : 0 }; };
      return { repository, post_request: post, reviewed_commits: reviewed, share_of_reviewed_commits: reviewed ? post / reviewed : 0, customer_linked_share: group.length ? group.filter(r => r.customer_linked).length / group.length : 0, customer_linked: segment(true), other: segment(false) };
    });
    return { repositories, prs: rows };
  }
  root.SelfReworkYield = { analyze };
})(globalThis);
