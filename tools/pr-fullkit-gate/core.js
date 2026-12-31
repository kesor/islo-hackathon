/* Pure snapshot evaluation, shared with the offline page. */
(function (root) {
  'use strict';
  function evaluate(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.prs)) throw new Error('Snapshot must contain a prs array');
    const prs = snapshot.prs.map(pr => {
      if (!pr || typeof pr !== 'object' || Array.isArray(pr)) throw new Error('Each PR must be an object');
      const description = typeof pr.description === 'string' ? pr.description : '';
      const files = Array.isArray(pr.files) ? pr.files.map(f => f && f.path).filter(p => typeof p === 'string') : [];
      const commits = Array.isArray(pr.commits) ? pr.commits : [];
      const checks = Array.isArray(pr.checks) ? pr.checks : [];
      const reasons = [];
      // Headings and filler alone do not explain the change.
      const intentText = description.replace(/^\s*#+.*$/gm, '').replace(/\b(?:intent|summary|description|tests?|blast radius|component|outcome)\s*:/gi, '').trim();
      const intent = intentText.length >= 30 && intentText.split(/\s+/).length >= 5;
      if (!intent) reasons.push('Thin intent: explain the purpose of the change.');
      const docsOnly = files.length > 0 && files.every(p => /(^|\/)(docs?\/|[^/]+\.(md|mdx|rst|txt)$)/i.test(p));
      const testDelta = docsOnly || files.some(p => /(^|\/)(__tests__|tests?|specs?)(\/|$)|(^|[._-])(test|spec)\.[^/]+$/i.test(p));
      if (!testDelta) reasons.push('Missing test delta: no test file changed and the change is not docs-only.');
      const dates = commits.map(c => Date.parse(c && c.committed_at));
      const latest = dates.length && dates.every(Number.isFinite) ? Math.max(...dates) : NaN;
      const head = typeof pr.head_sha === 'string' && pr.head_sha.trim() ? pr.head_sha : null;
      const passing = checks.filter(c => c && head && c.head_sha === head && /^(success|passed|pass)$/i.test(c.status || ''));
      if (!passing.length) reasons.push('Missing passing check on head.');
      const evidence = Number.isFinite(latest) && passing.some(c => Number.isFinite(Date.parse(c.completed_at)) && Date.parse(c.completed_at) >= latest);
      if (!Number.isFinite(latest)) reasons.push('Cannot establish fresh evidence: commit timestamps are missing or invalid.');
      else if (passing.length && !evidence) reasons.push('Stale evidence: passing check predates the last commit or lacks a valid completion time.');
      // A labeled, nonempty component or blast radius makes scope explicit.
      const blast = description.match(/(?:^|\n)\s*(?:#+\s*)?(?:blast radius|components?|affected (?:area|components?))\s*:?\s*([^\n]*)/i);
      const blastValue = blast && (blast[1].trim() || (description.slice(blast.index + blast[0].length).match(/^\s*\n([^\n#]+)/) || [])[1] || '').trim();
      const blastRadius = !!blastValue && !/^(?:none|n\/?a|tbd|unknown|[-_]+)$/i.test(blastValue);
      if (!blastRadius) reasons.push('Missing blast radius: name the affected component or area.');
      const valueLinked = /(?:#\d+|\b(?:[A-Z][A-Z0-9]+-\d+|https?:\/\/\S+\/(?:issues|tickets)\/\d+)\b|(?:^|\n)\s*(?:#+\s*)?(?:customer outcome|outcome)\s*:\s*\S+)/im.test(description);
      const ready = intent && testDelta && evidence && blastRadius;
      return { iid: pr.iid ?? null, title: typeof pr.title === 'string' ? pr.title : '', checks: { intent, testDelta, evidence, blastRadius }, reasons, ready, valueLinked: ready && valueLinked };
    });
    return { prs, rollup: { total: prs.length, ready: prs.filter(p => p.ready).length, valueLinked: prs.filter(p => p.valueLinked).length } };
  }
  root.Fullkit = { evaluate };
})(typeof globalThis !== 'undefined' ? globalThis : this);
