# First-Touch Clock

See how bots, CI and draft time affect the review queue. U1a is the wait for the first non-author human action; U1b is the subsequent review iteration and is not measured here. E2/E3 and R2 describe review congestion and an unowned queue: the stale board makes the shared waiting inventory visible without attributing delay to people (U14). Separating customer-linked work from fixes, reverts and hotfixes shows review capacity absorbed by failure demand and potentially displaced customer throughput; queue minutes are not a revenue measurement.

No dependencies are needed. From the repository root:

```sh
node tools/first-touch-clock/cli.mjs --demo
node tools/first-touch-clock/cli.mjs --demo --json
node tools/first-touch-clock/src/cli.mjs analyze --events path/to/pr-events.json --now 2026-01-04T00:00:00Z --stale-hours 24 --format json > report.json
node --test tools/first-touch-clock/test.mjs
```

Open `ui/index.html` (or `index.html`) directly in a browser and select the JSON report, or use the built-in demo. The viewer uses no external scripts or server. Data stays local. Markdown is available with `--format md`. Supply `--now` for reproducible output; otherwise the current clock is used. Errors exit 2. No manual data entry is required: export the schema below from existing PR events.

## Input and interpretation

Input is a JSON array or an object with a `prs` array. Each PR has `id`, `author_kind` (`human`, `user`, `bot`, or `ci`), `opened_at` (ISO timestamp), `linked_issue_labels` (string array), `title`, `branch`, and `events` (array). Events have ISO `at`, `kind`, and `actor_kind`; mark author events with `actor_kind: "author"`, `is_author: true`, or provide matching PR `author` and event `actor`/`login`. Optional `state` is `open` (default), `closed`, or `merged`; optional `draft: true` marks a PR still in draft. A `ready_for_review` event starts the clock no earlier than opening. Without one, non-draft PRs start at opening; drafts without a ready event have no running human clock. `closed`/`merged` events also close the stale clock. Events after `--now` are ignored.

Recognized actions are comment, review, review_comment, review_submitted, issue_comment, commented, approved, changes_requested, dismissed, ci, check, check_run, status, commit, push, bot and review_requested. Map source events to these kinds before analysis. Review requests can stop naive T1 when non-author but do not count as human review action. A human action before ready does not stop human T1. Completed human and naive waits are reported separately; pending waits are excluded from percentiles and appear on the stale board only if open and strictly older than the threshold. Age buckets are absolute hours since ready, filtered to stale items. Median and p85 use linear interpolation.

Masked minutes are human minus naive T1 for bot/CI-first paired completed waits, and may be negative when draft correction is larger than the bot masking. Masked share is the fraction of paired completed waits whose naive touch is bot/CI; the verdict is misleading at 20% or above and insufficient below 10 input PRs. Sample counts accompany the summary. These are observational signals, not proof of causality.

Classification is mutually exclusive: fix/bug/bugfix/revert/hotfix/defect in title, branch or labels is failure demand; otherwise customer/feature/enhancement/value in an issue label is customer-linked; everything else is unlabelled. The split includes completed human waits only. Classification uses text internally, but outputs contain PR IDs and aggregate measures only, never author or actor logins, titles, branches, or labels. Use non-identifying PR IDs.
