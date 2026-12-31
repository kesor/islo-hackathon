const MINUTE = 60000;
const actionKinds = new Set(['comment', 'review', 'review_comment', 'review_submitted', 'issue_comment', 'commented', 'approved', 'changes_requested', 'dismissed', 'ci', 'check', 'check_run', 'status', 'commit', 'push', 'bot', 'review_requested']);
const actorKinds = new Set(['human', 'user', 'bot', 'ci', 'author']);
const time = (value, id, field) => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`PR ${id}: invalid ${field}`);
  return Date.parse(value);
};
const percentile = (values, p) => {
  if (!values.length) return 0;
  const a = [...values].sort((x, y) => x - y), i = (a.length - 1) * p, lo = Math.floor(i);
  return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo);
};
const round = n => Math.round(n * 1000) / 1000;
export function analyze(input, { now = new Date().toISOString(), staleHours = 24 } = {}) {
  const end = time(now, 'input', 'now');
  if (!Number.isFinite(staleHours) || staleHours < 0) throw new Error('PR input: invalid stale_hours');
  const prs = Array.isArray(input) ? input : input?.prs;
  if (!Array.isArray(prs)) throw new Error('PR input: invalid prs');
  const rows = [], stale = [];
  for (const pr of prs) {
    const id = typeof pr?.id === 'string' || typeof pr?.id === 'number' ? String(pr.id) : '?';
    if (id === '?' || !id) throw new Error('PR ?: invalid id');
    const opened = time(pr.opened_at, id, 'opened_at');
    if (opened > end) throw new Error(`PR ${id}: opened_at is after now`);
    for (const field of ['title', 'branch', 'author_kind']) if (typeof pr[field] !== 'string') throw new Error(`PR ${id}: invalid ${field}`);
    if (!actorKinds.has(pr.author_kind.toLowerCase())) throw new Error(`PR ${id}: invalid author_kind`);
    if (!Array.isArray(pr.linked_issue_labels) || pr.linked_issue_labels.some(x => typeof x !== 'string')) throw new Error(`PR ${id}: invalid linked_issue_labels`);
    if (!Array.isArray(pr.events)) throw new Error(`PR ${id}: invalid events`);
    if (pr.state !== undefined && !['open', 'closed', 'merged'].includes(pr.state)) throw new Error(`PR ${id}: invalid state`);
    if (pr.draft !== undefined && typeof pr.draft !== 'boolean') throw new Error(`PR ${id}: invalid draft`);
    const events = pr.events.map((event, index) => {
      const at = time(event?.at, id, `events[${index}].at`);
      if (typeof event.kind !== 'string' || !event.kind) throw new Error(`PR ${id}: invalid events[${index}].kind`);
      if (typeof event.actor_kind !== 'string' || !actorKinds.has(event.actor_kind.toLowerCase())) throw new Error(`PR ${id}: invalid events[${index}].actor_kind`);
      return { ...event, at, index, kind: event.kind.toLowerCase(), actor_kind: event.actor_kind.toLowerCase() };
    }).filter(e => e.at <= end).sort((a, b) => a.at - b.at || a.index - b.index);
    const readyEvent = events.find(e => e.kind === 'ready_for_review');
    const start = readyEvent ? Math.max(opened, readyEvent.at) : (pr.draft ? null : opened);
    const isAuthor = e => e.actor_kind === 'author' || e.is_author === true || (typeof pr.author === 'string' && (e.actor === pr.author || e.login === pr.author));
    const actions = events.filter(e => e.at >= opened && actionKinds.has(e.kind) && !isAuthor(e));
    const naive = actions[0];
    const human = start === null ? undefined : actions.find(e => e.at >= start && ['human', 'user'].includes(e.actor_kind) && e.kind !== 'review_requested');
    const naiveMinutes = naive ? (naive.at - opened) / MINUTE : null;
    const humanMinutes = human ? (human.at - start) / MINUTE : null;
    const masked = naive && ['bot', 'ci'].includes(naive.actor_kind) && human ? humanMinutes - naiveMinutes : 0;
    const text = `${pr.title} ${pr.branch} ${pr.linked_issue_labels.join(' ')}`.toLowerCase();
    const category = /\b(fix|bug|bugfix|revert|hotfix|defect)\b/.test(text) ? 'failure_demand' : pr.linked_issue_labels.some(l => /customer|feature|enhancement|value/i.test(l)) ? 'customer_linked' : 'unlabelled';
    const closed = pr.state === 'closed' || pr.state === 'merged' || events.some(e => ['closed', 'merged'].includes(e.kind));
    if (!closed && !human && start !== null) {
      const age = (end - start) / 3600000;
      if (age > staleHours) stale.push(age);
    }
    rows.push({ id, naive_minutes: naiveMinutes === null ? null : round(naiveMinutes), human_minutes: humanMinutes === null ? null : round(humanMinutes), masked_minutes: round(masked), bot_first: !!naive && ['bot', 'ci'].includes(naive.actor_kind), category });
  }
  const completed = rows.filter(r => r.human_minutes !== null), paired = completed.filter(r => r.naive_minutes !== null);
  const maskedShare = paired.length ? paired.filter(r => r.bot_first).length / paired.length : 0;
  const split = { customer_linked: 0, failure_demand: 0, unlabelled: 0 };
  for (const row of completed) split[row.category] += row.human_minutes;
  for (const key of Object.keys(split)) split[key] = round(split[key]);
  const buckets = { 'under_24h': 0, '24_to_48h': 0, '48_to_72h': 0, '72h_plus': 0 };
  for (const age of stale) buckets[age < 24 ? 'under_24h' : age < 48 ? '24_to_48h' : age < 72 ? '48_to_72h' : '72h_plus']++;
  return { summary: { prs: rows.length, naive_samples: rows.filter(r => r.naive_minutes !== null).length, human_samples: completed.length, median_naive_minutes: round(percentile(rows.filter(r => r.naive_minutes !== null).map(r => r.naive_minutes), .5)), p85_naive_minutes: round(percentile(rows.filter(r => r.naive_minutes !== null).map(r => r.naive_minutes), .85)), median_human_minutes: round(percentile(completed.map(r => r.human_minutes), .5)), p85_human_minutes: round(percentile(completed.map(r => r.human_minutes), .85)), masked_share: round(maskedShare) }, human_t1_minutes: split, stale_board: { open_waiting: stale.length, oldest_age_hours: round(Math.max(0, ...stale)), age_buckets: buckets }, verdict: rows.length < 10 ? 'INSUFFICIENT_SAMPLE' : maskedShare >= .2 ? 'NAIVE_MISLEADING' : 'NAIVE_USABLE', prs: rows };
}
export function markdown(report) {
  const s = report.summary, b = report.stale_board, d = report.human_t1_minutes;
  return `# First-Touch Clock\n\nVerdict: **${report.verdict}**\n\nPRs: ${s.prs}; naive samples: ${s.naive_samples}; human samples: ${s.human_samples}; masked share: ${(s.masked_share * 100).toFixed(1)}%\n\n| Minutes | Median | P85 |\n| --- | ---: | ---: |\n| Naive T1 | ${s.median_naive_minutes} | ${s.p85_naive_minutes} |\n| Human T1 | ${s.median_human_minutes} | ${s.p85_human_minutes} |\n\nHuman T1 minutes: customer-linked ${d.customer_linked}; failure demand ${d.failure_demand}; unlabelled ${d.unlabelled}.\n\nStale open waiting: ${b.open_waiting}; oldest: ${b.oldest_age_hours} hours.\n\nAge buckets: under 24h ${b.age_buckets.under_24h}; 24–48h ${b.age_buckets['24_to_48h']}; 48–72h ${b.age_buckets['48_to_72h']}; 72h+ ${b.age_buckets['72h_plus']}.\n`;
}
