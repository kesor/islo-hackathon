import { createHmac, randomBytes } from 'node:crypto';

export const HOUR = 3_600_000;
export const PRIVATE_MIN = 5;
export const rows = value => Array.isArray(value) ? value : value?.nodes ?? value?.items ?? [];

function date(...values) {
  for (const value of values) {
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const timestamp = typeof value === 'number' ? value : Date.parse(value);
    if (Number.isFinite(timestamp)) return timestamp;
  }
  return null;
}

function login(actor) {
  const name = typeof actor === 'string' ? actor : actor?.login;
  return typeof name === 'string' ? name.trim().toLowerCase() : '';
}

function paths(list) {
  if (!Array.isArray(list)) return null;
  const names = list.flatMap(file => typeof file === 'string' ? [file] :
    [file?.path ?? file?.filename ?? file?.name, file?.previous_filename].filter(Boolean));
  if (list.some(file => typeof (typeof file === 'string' ? file : file?.path ?? file?.filename ?? file?.name) !== 'string')) return null;
  return [...new Set(names.filter(Boolean))];
}

function lines(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function parseNumstat(source) {
  const bySha = new Map();
  const byNumber = new Map();
  let commit;
  for (const line of source.split(/\r?\n/)) {
    const heading = /^commit ([a-f\d]{7,64})(?:\s|$)/i.exec(line);
    if (heading) {
      commit = { lines: null, paths: [] };
      bySha.set(heading[1].toLowerCase(), commit);
      continue;
    }
    if (!commit) continue;
    const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
    if (match) {
      const [, added, deleted, path] = match;
      commit.lines ??= 0;
      if (added !== '-' && deleted !== '-') commit.lines += Number(added) + Number(deleted);
      const rename = /^(.*)\{(.*?) => (.*?)\}(.*)$/.exec(path);
      commit.paths.push(...(rename ? [rename[1] + rename[2] + rename[4], rename[1] + rename[3] + rename[4]] :
        path.includes(' => ') ? path.split(' => ') : [path]));
      continue;
    }
    const number = /(?:\(#(\d+)\)\s*$|^\s*(?:Subject:\s*)?Merge pull request #(\d+)\b)/.exec(line);
    if (number) byNumber.set(Number(number[1] ?? number[2]), commit);
  }
  return { bySha, byNumber };
}

function commitRecord(commit, bySha) {
  const sha = (commit.sha ?? commit.oid)?.toLowerCase();
  const fallback = bySha.get(sha);
  return {
    at: date(commit.committed_at, commit.committedAt, commit.timestamp, commit.date,
      commit.committedDate, commit.commit?.committer?.date),
    paths: paths(commit.paths ?? commit.files?.nodes ?? commit.files) ?? (fallback?.lines != null ? fallback.paths : null),
    fallback
  };
}

function eventType(event) {
  return String(event.event ?? event.type ?? event.__typename ?? '')
    .replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase().replace(/_event$/, '');
}

function timeline(pr, author, created) {
  const events = rows(pr.timeline ?? pr.timelineItems);
  const eventTime = event => date(event.submitted_at, event.submittedAt, event.created_at, event.createdAt, event.timestamp);
  const starts = [date(pr.review_requested_at, pr.reviewRequestedAt), date(pr.ready_at, pr.readyAt)];
  for (const event of events) {
    if (['review_requested', 'ready_for_review'].includes(eventType(event))) starts.push(eventTime(event));
  }
  const requested = starts.filter(at => at !== null && at >= created).sort((a, b) => a - b)[0] ?? null;
  if (requested === null) return { requested, t1: null };
  const merged = date(pr.merged_at, pr.mergedAt);
  const closed = date(pr.closed_at, pr.closedAt);
  const eligible = at => at !== null && at >= requested && at <= (merged ?? closed ?? Infinity);
  const actions = [...rows(pr.reviews), ...events.filter(event =>
    ['reviewed', 'pull_request_review', 'review_comment', 'pull_request_review_comment'].includes(eventType(event)))];
  const qualified = actions.filter(action => {
    const actor = action.user ?? action.author ?? action.actor;
    const name = login(actor);
    const bot = actor?.type === 'Bot' || actor?.__typename === 'Bot' || action.is_bot || name.endsWith('[bot]');
    return name && name !== author && !bot && String(action.state).toLowerCase() !== 'pending';
  }).map(eventTime);
  const explicit = date(pr.first_non_author_review_at, pr.firstNonAuthorReviewAt);
  const first = [...qualified, explicit].filter(eligible).sort((a, b) => a - b)[0];
  return { requested, first: first ?? null, t1: first === undefined ? null : (first - requested) / HOUR };
}

export function normalizePrs(input, { gitLog = '', agentPattern = null } = {}) {
  const records = Array.isArray(input) ? input : input?.prs ?? input?.pull_requests ?? input?.items ?? input?.nodes;
  if (!Array.isArray(records)) throw new Error('PR input must be an array or an object containing a PR array.');
  const { bySha, byNumber } = parseNumstat(gitLog);
  const secret = randomBytes(32);
  const seen = new Set();
  return records.map((record, index) => {
    const pr = record?.pull_request ?? record;
    if (!pr || typeof pr !== 'object') throw new Error(`PR record ${index + 1} must be an object.`);
    const created = date(pr.created_at, pr.createdAt);
    if (created === null) throw new Error(`PR record ${index + 1} has an invalid creation timestamp.`);
    const author = login(pr.user ?? pr.author ?? pr.author_login);
    const { requested, first, t1 } = timeline(pr, author, created);
    const number = Number(pr.number);
    const identity = pr.node_id ?? pr.id ?? (number > 0 ? `${pr.base?.repo?.full_name ?? ''}#${number}` : null);
    if (identity !== null && seen.has(identity)) throw new Error(`PR record ${index + 1} duplicates a PR identifier.`);
    seen.add(identity);
    const commits = rows(pr.commits ?? pr.commit_details).map(commit => commitRecord(commit ?? {}, bySha));
    const added = lines(pr.additions);
    const deleted = lines(pr.deletions);
    const sha = (pr.merge_commit_sha ?? pr.mergeCommit?.oid)?.toLowerCase();
    const fallback = bySha.get(sha) ?? byNumber.get(number);
    const commitDelta = commits.length && commits.every(commit => commit.fallback?.lines != null) ?
      commits.reduce((sum, commit) => sum + commit.fallback.lines, 0) : null;
    return {
      group: author ? createHmac('sha256', secret).update(author).digest('hex') : null,
      tagged: author && agentPattern ? agentPattern.test(author) : false,
      created, requested, first, t1, index, number: Number.isFinite(number) ? number : index,
      month: new Date(created).toISOString().slice(0, 7),
      size: added !== null && deleted !== null ? added + deleted : fallback?.lines ?? commitDelta,
      changedFiles: lines(pr.changed_files ?? pr.changedFiles),
      originalPaths: paths(pr.original_paths ?? pr.originalPaths ?? pr.files_at_review_request),
      commits
    };
  });
}

export function parseChangelog(source) {
  const counts = new Map();
  const add = (month, count) => {
    if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month ?? '') || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Each changelog entry needs a valid month and a nonnegative integer count.');
    }
    counts.set(month, (counts.get(month) ?? 0) + count);
  };
  const markdown = (text, onRelease = () => {}) => {
    let count = 0;
    let releaseMonth = null;
    let customerFacing = true;
    let fence = null;
    let listIndent = null;
    for (const line of text.split(/\r?\n/)) {
      const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
      if (marker) {
        if (fence === null) fence = marker;
        else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
        continue;
      }
      if (fence) continue;
      const heading = /^ {0,3}#{1,6}\s+(.+)$/.exec(line)?.[1];
      const dated = heading && /\b(\d{4}-(?:0[1-9]|1[0-2]))(?:-\d{2})?\b/.exec(heading);
      if (heading) listIndent = null;
      if (dated) {
        releaseMonth = dated[1];
        customerFacing = true;
        onRelease(releaseMonth, 0);
        continue;
      }
      if (heading) {
        if (/\bunreleased\b/i.test(heading)) releaseMonth = null;
        customerFacing = !/\b(?:internal|dependencies|chores?|build|ci|tests?|dev only|new contributors|full changelog)\b/i.test(heading);
      }
      const bullet = /^( {0,3})(?:[-*+]|\d+[.)])\s+\S/.exec(line);
      if (customerFacing && bullet && (listIndent === null || bullet[1].length <= listIndent)) {
        listIndent = bullet[1].length;
        count++;
        if (releaseMonth) onRelease(releaseMonth, 1);
      }
    }
    return count;
  };
  if (/^\s*[\[{]/.test(source)) {
    let input;
    try {
      input = JSON.parse(source);
    } catch {
      throw new Error('Changelog JSON is invalid.');
    }
    const records = Array.isArray(input) ? input : input?.releases ?? input?.months;
    if (!Array.isArray(records)) throw new Error('Changelog JSON must contain release or monthly records.');
    for (const record of records) {
      if (!record || typeof record !== 'object') throw new Error('Invalid changelog record.');
      if (record.draft || record.prerelease || record.customer_facing === false) continue;
      const published = record.date ?? record.published_at ?? record.publishedAt;
      const month = record.month ?? (typeof published === 'string' ? published.slice(0, 7) : null);
      const entries = record.entries;
      const count = record.count ?? (Array.isArray(entries) ? entries.filter(entry => entry?.customer_facing !== false).length :
        typeof record.body === 'string' ? markdown(record.body) : 1);
      add(month, count);
    }
  } else markdown(source, add);
  return counts;
}
