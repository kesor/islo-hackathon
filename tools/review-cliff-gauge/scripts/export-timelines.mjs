import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { closingIssueReferences } from '../lib.mjs';

const usage = 'Usage: export-timelines.sh github OWNER/REPO [YYYY-MM-DD]\n       export-timelines.sh gitlab GROUP/PROJECT [YYYY-MM-DD]\nOptional date retains PRs or MRs updated on or after midnight UTC. Output is timeline JSON on stdout.';
const [provider, project, since, ...extra] = process.argv.slice(2);
if (provider === '--help' || provider === '-h') {
  console.log(usage);
  process.exit(0);
}
if (!['github', 'gitlab'].includes(provider) || !/^[\w.-]+(?:\/[\w.-]+)+$/.test(project ?? '') || extra.length
    || (since && (!/^\d{4}-\d\d-\d\d$/.test(since) || !Number.isFinite(Date.parse(since)) || new Date(since).toISOString().slice(0, 10) !== since))) {
  console.error(usage);
  process.exit(2);
}
const github = provider === 'github';
const projectPath = github ? `repos/${project}` : `projects/${encodeURIComponent(project)}`;
const app = github ? 'gh' : 'glab';
const salt = randomBytes(32);
const labelNames = labels => (labels ?? []).map(label => typeof label === 'string' ? label : label.name);
const hash = actor => actor?.id == null ? null : createHash('sha256').update(salt).update(String(actor.id)).digest('hex');
const baseTypes = { review_requested: 'review_requested', ready_for_review: 'ready_for_review', converted_to_draft: 'converted_to_draft', closed: 'closed', reopened: 'reopened', merged: 'merged', commented: 'commented' };

function api(path, optional = false) {
  try {
    const data = execFileSync(app, ['api', path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    return JSON.parse(data);
  } catch (error) {
    if (optional && /HTTP 404|404 Not Found/i.test(error.stderr ?? '')) return null;
    throw new Error(`${app} could not read ${path}. Check authentication, repository access, or API limits.`);
  }
}

function pages(path) {
  const items = [];
  const separator = path.includes('?') ? '&' : '?';
  for (let page = 1; ; page++) {
    const batch = api(`${path}${separator}per_page=100&page=${page}`);
    if (!Array.isArray(batch)) throw new Error(`Expected a paginated list from ${app}.`);
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

function event(type, at, actor) {
  if (!at) return null;
  return { type, at, actor_hash: hash(actor), is_bot: actor?.bot === true || actor?.type === 'Bot' || /\[bot\]$|^project_.*_bot_/i.test(actor?.login ?? actor?.username ?? '') };
}

function timeline(item, number, actor, events, lines, linkedIssues) {
  const clean = events.filter(Boolean).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (!(item.draft ?? item.work_in_progress) && !clean.some(entry => ['review_requested', 'ready_for_review', 'converted_to_draft'].includes(entry.type))) {
    clean.unshift(event('ready_for_review', item.created_at, actor));
  }
  return {
    number, created_at: item.created_at, merged_at: item.merged_at ?? null, closed_at: item.closed_at ?? null,
    additions: lines.additions, deletions: lines.deletions, labels: labelNames(item.labels),
    title: item.title, body: item.body ?? item.description ?? '', author_hash: hash(actor), linked_issues: linkedIssues,
    events: clean,
  };
}

const issueCache = new Map();
function githubTimeline(number) {
  const item = api(`${projectPath}/pulls/${number}`);
  const history = pages(`${projectPath}/issues/${number}/timeline`);
  const reviews = pages(`${projectPath}/pulls/${number}/reviews`);
  const inline = pages(`${projectPath}/pulls/${number}/comments`);
  const events = history.filter(entry => Object.hasOwn(baseTypes, entry.event))
    .map(entry => event(baseTypes[entry.event], entry.created_at, entry.event === 'commented' ? entry.user : entry.actor));
  for (const review of reviews) {
    if (review.state === 'PENDING') continue;
    const type = { APPROVED: 'approved', CHANGES_REQUESTED: 'changes_requested', COMMENTED: 'reviewed' }[review.state] ?? 'reviewed';
    events.push(event(type, review.submitted_at, review.user));
  }
  for (const comment of inline) events.push(event('commented', comment.created_at, comment.user));
  const linked = [];
  for (const ref of closingIssueReferences(item.body ?? '')) {
    if (ref.host && ref.host !== (process.env.GH_HOST ?? 'github.com')) continue;
    const repo = ref.project || project;
    if (!/^[\w-][\w.-]*\/[\w-][\w.-]*$/.test(repo) || !Number.isSafeInteger(ref.number)) continue;
    const path = `repos/${repo}/issues/${ref.number}`;
    if (!issueCache.has(path)) issueCache.set(path, api(path, true));
    const issue = issueCache.get(path);
    if (issue && !issue.pull_request) linked.push({ number: ref.number, project: ref.project, labels: labelNames(issue.labels), closes: true });
  }
  return timeline(item, number, item.user, events, item, linked);
}

function gitlabTimeline(item) {
  const path = `${projectPath}/merge_requests/${item.iid}`;
  const notes = pages(`${path}/notes`);
  const diffs = pages(`${path}/diffs`);
  const activity = pages(`${path}/resource_state_events`);
  const closedIssues = pages(`${path}/closes_issues`);
  const events = activity.filter(entry => Object.hasOwn(baseTypes, entry.state))
    .map(entry => event(baseTypes[entry.state], entry.created_at, entry.user));
  for (const note of notes) {
    const message = note.body ?? '';
    let type = 'commented';
    if (note.system) {
      if (/^requested review\b/i.test(message)) type = 'review_requested';
      else if (/^(?:approved this merge request|approved by\b)/i.test(message)) type = 'approved';
      else if (/^requested changes\b/i.test(message)) type = 'changes_requested';
      else if (/^marked this merge request as ready/i.test(message)) type = 'ready_for_review';
      else if (/^marked this merge request as draft/i.test(message)) type = 'converted_to_draft';
      else continue;
    }
    events.push(event(type, note.created_at, note.author));
  }
  const lines = { additions: 0, deletions: 0 };
  for (const diff of diffs) {
    if (diff.collapsed || diff.too_large) throw new Error('GitLab omitted a merge-request diff and changed-line counts are unavailable.');
    let inHunk = false;
    for (const line of (diff.diff ?? '').split('\n')) {
      if (line.startsWith('@@')) inHunk = true;
      else if (inHunk && line.startsWith('+')) lines.additions++;
      else if (inHunk && line.startsWith('-')) lines.deletions++;
    }
  }
  const linked = closedIssues.map(issue => ({ number: issue.iid, labels: labelNames(issue.labels), closes: true }));
  return timeline(item, item.iid, item.author, events, lines, linked);
}

try {
  const list = github ? `${projectPath}/pulls?state=all&sort=updated&direction=desc`
    : `${projectPath}/merge_requests?scope=all&order_by=updated_at&sort=desc`;
  const cutoff = since ? Date.parse(since) : -Infinity;
  const result = pages(list).filter(item => Date.parse(item.updated_at) >= cutoff)
    .map(item => github ? githubTimeline(item.number) : gitlabTimeline(item));
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} catch (error) {
  console.error(`export-timelines: ${error.message}`);
  process.exitCode = 2;
}
