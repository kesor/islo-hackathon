# Implementation Claim & Plan: `auto-approval-sample-power`

- **Issue:** #285 (https://github.com/kesor/islo-hackathon/issues/285)
- **Title:** [micro-tool] auto-approval-sample-power: Auto-Approval Sample Power: can the low-tier retrospective sample catch the escape rate it claims to control, and what does the sample cost the review constraint?
- **Branch Mutex:** `tool/auto-approval-sample-power`
- **Claimed At:** 2026-12-31T23:12:15Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# Auto-Approval Sample Power

**Slug:** `auto-approval-sample-power`  
**Title:** Auto-Approval Sample Power: can the low-tier retrospective sample catch the escape rate it claims to control, and what does the sample cost the review constraint?  
**CRT nodes:** R3, R7, U6, E2, E14, E11

## TOC mechanism

The human review constraint is the drum. Low-tier changes are auto-approved and only a retrospective sample reaches a human, so every sampled change consumes constraint hours. Measure per tier-week the statistical power of the sample (probability it surfaces at least one escape if the escape rate equals a target) and the constraint hours the sample consumes. Classify each as under-powered, adequate, or over-budget. Size audit sampling to the escape bound, not habit or a fixed percentage.

## Customer value link

Auto-lane changes that reach a release are the value the fast lane delivers. Report released auto-lane changes per constraint-hour spent on audit sampling, and count escapes that merged back as failure demand (reverts and fixes within a window), so sampling cannot silently become the bottleneck holding back customer-released work.

## Inputs and fixtures

- Git history: merge commits and first-parent log via `git log` with sha, author-date, parent count, changed files. Discard author identity and never output it.
- Tier rules: versioned JSON mapping path globs and content markers to low, standard, or high. Highest tier matched by any changed file wins.
- Optional approval events JSONL (`sha`, event type, timestamp, reviewer role) used only to decide auto-approval. Hash or drop reviewer identity.
- Escape signals from history: a later Revert of the sha, a Fixes/Reverts trailer, or a hotfix touching the same paths within a configurable window (default 14 days).
- Optional release tags or release commits identify whether an auto-lane change reached a release.
- Sample plan config: sampling rate `r`, `p_target` (default 0.05), confidence `c` (default 0.95), window, per-sample review minutes (default 20), `max_sample_share` (default 0.5), seed.
- Fixtures: `fixtures/tier-rules.json`; `fixtures/history-small.jsonl` (200 synthetic merges over 4 weeks, 3 known escapes, fixed-seed generator, no real names); `fixtures/history-empty-tier.jsonl` (week with zero auto-lane merges); `fixtures/approvals.jsonl`; `fixtures/expected-summary.json` (hand-computed expected results).

## CLI contract

Runtime: zero-dependency Node.js `.mjs`; use `node --test` suite.

`node tools/auto-approval-sample-power/cli.mjs --repo <path> --rules <tier-rules.json> --plan <sample-plan.json> [--approvals <file.jsonl>] [--releases <file>] [--since <date>] [--until <date>] [--format json|md|html] [--out <path>]`

Sample a merge iff the first 8 hex digits of `sha256(sha + seed) / 0xffffffff < r`. This is deterministic; only the seed rotates the sample.

Math:

- Required sample size: `k = ceil(ln(1-c)/ln(1-p_target))`; for `c=0.95`, `p=0.05`, k=59.
- Detection probability for N auto-lane merges, d observed escapes, m=`round(N*r)` sampled: `1 - C(N-d, m)/C(N, m)`, computed in log space.
- Minimum rate for power: smallest `r` with detection probability at least `c` at `p_target` over N, by bisection to `1e-6`.

Output fields per tier-week: `week`, `tier`, `auto_lane_merges N`, `sampled_merges m`, `sample_rate r`, `required_sample_size k`, `powered`, `detection_probability_at_observed_escapes`, `escapes_observed d`, `escapes_reached_release`, `sample_review_hours`, `constraint_hours_freed_by_auto_lane`, `released_auto_lane_changes`, `released_per_constraint_hour`, `verdict`.

Verdict rules: `n/a` when N=0; `under-powered` when m<k; `over-budget` when sample review hours exceed constraint hours freed by auto lane times `max_sample_share`; `adequate` otherwise. Exit 0 success, 2 invalid rules/plan/history, 3 unreadable git repository.

Privacy: no author names, emails, reviewer ids, or per-person rows. Suppress groups under 5 merges and list them as `suppressed: small-group`. Read-only; write only to stdout or `--out`.

## HTML UI

`tools/auto-approval-sample-power/index.html` is self-contained HTML/CSS/JS, has no external scripts, and works over `file://`. Load JSON CLI output by file input or drop; no network. Show header (repo, window, sampling rate, p_target, confidence); per-tier stat tiles (N, m, k, verdict); a power curve over sample rate with confidence line and current-rate marker; constraint budget bar per tier-week against freed-hours line; and escape ledger (sha, date, tier, reached-release flag), no authors.

Rate slider recomputes powered flag and budget bar client-side with pure functions ported and parity-tested against CLI. Arrow keys adjust rate; Tab moves between tier-weeks. Verdicts use text labels and icons, not color alone. Meet WCAG AA contrast; rows focusable; use `aria-live` for verdict changes.

## Acceptance tests

1. Identical sample sets across runs and working directories for the same repo, plan, and seed.
2. Required sample sizes: k(c=0.95,p=0.05)=59; k(c=0.99,p=0.01)=459.
3. Hypergeometric: N=100,d=0 gives power 0; N=100,d=1,m=100 gives 1; N=200,d=3,m=20 matches expected summary within 1e-9.
4. Bisection returns r with power >= c and power < c at r-1e-5.
5. Verdict truth table: N=0 n/a; m<k under-powered; over budget when m>=k; otherwise adequate.
6. Fixture round trip: CLI output on history-small deep-equals expected-summary.json.
7. Escape detection counts each of 3 reverts once; ignores out-of-window revert; duplicate revert of same sha counted once.
8. Tier classification: one high-tier path among low paths yields high; docs-only yields low.
9. JSON and HTML output contain no fixture author names or reviewer ids.
10. Tier-weeks under 5 merges absent from rows and listed under suppressed.
11. Empty week verdict n/a, no NaN or Infinity in output.
12. Malformed rules exits 2 naming the file; never exits 0 on invalid input.
13. HTML parity with CLI verdicts and powered flag at rates 0.01, 0.059, 0.1.
14. Repo working tree and `.git` unchanged after a run.

## Scope and non-goals

- Does not judge individual changes as misclassified (#245, #179).
- Does not measure rebase or approval carry-over (#233, #272).
- Does not score reviewers.
- Does not set tier policy; rules file is an input under its own change control.

**Dedup note:** Checked against visible registry entries #165 to #273; list truncated at #165, so older entries were not reviewed.

