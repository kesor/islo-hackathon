// Shared, dependency-free analysis; input names are never inspected.
(function (root) {
  function analyze(data) {
    if (!data || !Array.isArray(data.signatures) || !Array.isArray(data.commits) || !Array.isArray(data.corrections)) throw new Error('Expected signatures, commits, and corrections arrays');
    const ids = new Set();
    const commits = data.commits.map(c => {
      if (typeof c.sha !== 'string' || !c.sha || typeof c.date !== 'string' || !Number.isFinite(Date.parse(c.date)) || !Array.isArray(c.added_lines)) throw new Error('Each commit needs a sha, valid date, and added_lines');
      if (c.author_kind != null && !['agent', 'human'].includes(c.author_kind)) throw new Error('author_kind must be agent or human');
      return {sha:c.sha, date:Date.parse(c.date), kind:c.author_kind || (/^\s*(?:Co-Authored-By:\s*Claude\b|Generated with Claude Code\b)/im.test(c.message || '') ? 'agent' : 'human'), lines:c.added_lines.map(l => typeof l.text === 'string' ? l.text : '')};
    }).sort((a,b) => a.date-b.date || a.sha.localeCompare(b.sha));
    if (new Set(commits.map(c=>c.sha)).size !== commits.length) throw new Error('Duplicate commit sha');
    const corrections = new Set(data.corrections.map(c => JSON.stringify([c.signature_id,c.sha])));
    const rows = [];
    for (const s of data.signatures) {
      if (typeof s.id !== 'string' || !s.id.trim() || typeof s.pattern !== 'string' || !s.pattern) throw new Error('Each signature needs an id and pattern');
      if (ids.has(s.id)) throw new Error('Duplicate signature id');
      ids.add(s.id);
      let pattern;
      try { pattern = new RegExp(s.pattern); } catch { throw new Error('Invalid pattern for signature ' + s.id); }
      const matches = commits.filter(c => c.lines.some(line => pattern.test(line)));
      if (!matches.length) continue;
      const copies = matches.slice(1);
      const agent = copies.filter(c => c.kind === 'agent');
      const corrected = copies.filter(c => corrections.has(JSON.stringify([s.id,c.sha])));
      rows.push({signature:s.id, label:typeof s.label === 'string' ? s.label : s.id, source:matches[0].sha, agent_copies:agent.length, human_copies:copies.length-agent.length, amplification:copies.length, corrected_agent_copies:agent.filter(c => corrections.has(JSON.stringify([s.id,c.sha]))).length, failure_demand_units:corrected.length});
    }
    rows.sort((a,b) => b.failure_demand_units-a.failure_demand_units || a.signature.localeCompare(b.signature));
    const totals = rows.reduce((t,r) => { for (const k of Object.keys(t)) t[k] += r[k]; return t; }, {agent_copies:0,human_copies:0,amplification:0,corrected_agent_copies:0,failure_demand_units:0});
    return {schema:'agent-copy-amplifier/v1', totals, agent_copy_correction_rate:totals.agent_copies ? totals.corrected_agent_copies/totals.agent_copies : null, rows};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {analyze};
  else root.AgentCopyAmplifier = {analyze};
})(globalThis);
