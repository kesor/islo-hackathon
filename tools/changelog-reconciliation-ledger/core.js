/* Shared, dependency-free reconciliation engine. */
(function (root) {
  'use strict';
  const day = 86400000;
  function dateValue(s) {
    const t = Date.parse(s);
    if (!Number.isFinite(t)) throw new Error('Invalid date: ' + s);
    return t;
  }
  function parseLog(text) {
    const commits = [];
    let current = null;
    for (const line of text.split(/\r?\n/)) {
      const header = /^commit ([0-9a-f]{7,64})(?:\s|$)/i.exec(line);
      if (header) { current = { sha: header[1].toLowerCase(), date: null, message: [], files: [] }; commits.push(current); continue; }
      if (!current) continue;
      const date = /^Date:\s*(.+)$/.exec(line);
      if (date) { current.date = dateValue(date[1]); continue; }
      const stat = /^(?:\d+|-)\t(?:\d+|-)\t(.+)$/.exec(line);
      if (stat) { current.files.push(stat[1]); continue; }
      if (/^    /.test(line)) current.message.push(line.trim());
    }
    for (const c of commits) {
      if (c.date === null) throw new Error('Missing Date for commit ' + c.sha);
      c.text = c.message.join(' ');
      c.prs = [...c.text.matchAll(/(?:#|pull request #)(\d+)\b/gi)].map(m => m[1]);
      c.rework = /\b(?:fix(?:es|ed)?|revert(?:s|ed)?|hotfix(?:es)?)\b/i.test(c.text);
    }
    return commits;
  }
  function parseChangelog(text) {
    const buckets = [];
    let bucket = null;
    for (const line of text.split(/\r?\n/)) {
      const heading = /^#{1,3}\s+(.+?)\s*$/.exec(line);
      const date = heading && /\b(\d{4}-\d{2}-\d{2})\b/.exec(heading[1]);
      if (date) {
        const stamp = dateValue(date[1] + 'T00:00:00Z');
        if (new Date(stamp).toISOString().slice(0, 10) !== date[1]) throw new Error('Invalid release date: ' + date[1]);
        bucket = { release: heading[1], end: stamp + day - 1, claims: [] }; buckets.push(bucket); continue;
      }
      if (heading && /\bunreleased\b/i.test(heading[1])) { bucket = { release: heading[1], end: Infinity, claims: [] }; buckets.push(bucket); continue; }
      const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
      if (bucket && bullet) {
        const prs = [...bullet[1].matchAll(/#(\d+)\b/g)].map(m => m[1]);
        const shas = [...bullet[1].matchAll(/\b[0-9a-f]{7,64}\b/gi)].map(m => m[0].toLowerCase());
        if (prs.length || shas.length) bucket.claims.push({ prs, shas });
      }
    }
    if (!buckets.length) throw new Error('No dated release headings found in changelog');
    buckets.sort((a, b) => a.end - b.end);
    for (let i = 1; i < buckets.length; i++) if (buckets[i].end === buckets[i-1].end) throw new Error('Duplicate release date or Unreleased heading');
    return buckets;
  }
  function reconcile(log, changelog, windowDays = 14) {
    if (!Number.isFinite(windowDays) || windowDays < 0) throw new Error('Window must be a non-negative number of days');
    const commits = parseLog(log), buckets = parseChangelog(changelog);
    if (commits.some(c => c.date > buckets[buckets.length - 1].end)) buckets.push({ release: 'Unreleased', end: Infinity, claims: [] });
    let start = -Infinity;
    const results = buckets.map(bucket => {
      const merged = commits.filter(c => c.date > start && c.date <= bucket.end);
      start = bucket.end;
      const claimed = new Set();
      let phantom = 0, churn = 0;
      for (const claim of bucket.claims) {
        const matches = merged.filter(c => claim.prs.some(p => c.prs.includes(p)) || claim.shas.some(s => c.sha.startsWith(s) || (s.length > c.sha.length && s.startsWith(c.sha))));
        if (!matches.length) { phantom++; continue; }
        matches.forEach(c => claimed.add(c));
        if (matches.some(c => commits.some(f => f !== c && f.rework && f.date > c.date && f.date <= c.date + windowDays * day && f.files.some(file => c.files.includes(file))))) churn++;
      }
      const matched = bucket.claims.length - phantom;
      return { release: bucket.release, merged: merged.length, claims: bucket.claims.length, claimed: matched, phantom, unclaimed: merged.length - claimed.size, churn, surviving: matched - churn };
    });
    return { window_days: windowDays, buckets: results };
  }
  function escape(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  const labels = ['Release', 'Merged', 'Claims', 'Claimed', 'Phantom', 'Unclaimed', 'Churn', 'Surviving'];
  const fields = ['release', 'merged', 'claims', 'claimed', 'phantom', 'unclaimed', 'churn', 'surviving'];
  function markdown(report) {
    return '| ' + labels.join(' | ') + ' |\n| ' + labels.map(() => '---').join(' | ') + ' |\n' + report.buckets.map(b => '| ' + fields.map(f => String(b[f]).replace(/\|/g, '\\|').replace(/[\r\n]/g, ' ')).join(' | ') + ' |').join('\n') + '\n';
  }
  function html(report) {
    const max = Math.max(1, ...report.buckets.flatMap(b => [b.merged, b.claimed]));
    return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Changelog reconciliation ledger</title><style>body{font:16px system-ui;max-width:1000px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}th,td{padding:.5rem;border:1px solid #bbb;text-align:left}.bar{background:#235c9f;height:1em;margin:.2rem 0}.claimed{background:#17825e}</style><h1>Changelog reconciliation ledger</h1><p>Window: ' + report.window_days + ' days</p><table><thead><tr>' + labels.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + report.buckets.map(b => '<tr>' + fields.map(f => '<td>' + escape(b[f]) + '</td>').join('') + '</tr>').join('') + '</tbody></table><h2>Claimed versus merged</h2><p>Blue: merged; green: claimed</p>' + report.buckets.map(b => '<div><strong>' + escape(b.release) + '</strong><div class="bar" style="width:' + (b.merged/max*100) + '%"></div><div class="bar claimed" style="width:' + (b.claimed/max*100) + '%"></div></div>').join('') + '</html>';
  }
  root.CCL = { parseLog, parseChangelog, reconcile, markdown, html };
})(typeof globalThis !== 'undefined' ? globalThis : this);
