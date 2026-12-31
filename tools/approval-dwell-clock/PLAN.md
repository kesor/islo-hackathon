# Implementation Claim & Plan: `approval-dwell-clock`

- **Issue:** #54 (https://github.com/kesor/islo-hackathon/issues/54)
- **Title:** [micro-tool] approval-dwell-clock: Approval Dwell Clock: the hidden third queue between approval and merge, with stale approved-idle board
- **Branch Mutex:** `tool/approval-dwell-clock`
- **Claimed At:** 2026-12-31T12:27:28Z
- **Claimed By Run:** `01a2cc10-5dd0-7089-afde-785e07f6c3a1`

## Specification

# Approval Dwell Clock: the hidden third queue between approval and merge, with stale approved-idle board

- **Slug:** `approval-dwell-clock`
- **CRT nodes:** U1a, U1b, R2, U14, E2, E3, U15

## TOC mechanism

Cluster 1 trackers split review wait into T1 (request to first human action) and T2 (first action to approval). None measures the leg after approval: approval-to-merge dwell. Approved work that waits for a merge slot is finished inventory that consumes WIP and is invisible to the review constraint. The tool adds a per-PR turn clock with five mutually exclusive states (T1 reviewer-queue, T2 review-iteration, A1 author-rework, A2 approved-idle (approval to merge), CI merge-wait), applies Little's Law per state so queue depth is measured rather than guessed, and publishes only team-level aggregates plus a PR-numbered approved-idle stale board. No author field is emitted anywhere.

## Customer-value link

Approved-idle dwell is engineering-cleared value not yet merged to customers. The tool reports the share of merged-PR lead time spent in approved-idle and the count of approved-but-unmerged PRs past the stale threshold, showing whether review throughput converts to merged value. Post-merge release is out of scope (finished-goods-release-gauge #44).

## Inputs and fixtures

- **Primary input:** JSON export of PR/MR timeline events with `iid`, `created_at`, `merged_at`, `closed_at`, `draft`, and `events[]` of type `review_requested|review_submitted|approved|changes_requested|commit_pushed|ci_completed|merged|closed` with `actor_role` `author|reviewer|bot`. Actor identities are used only for author-vs-non-author classification and never written to output.
- **Git fallback:** Optional `git log --merges` timestamps when no event export exists; approval states are then reported as unclassified, never guessed.
- **Fixtures:** `tools/approval-dwell-clock/fixtures/events-basic.json` (12 PRs covering each state, re-approval after new push, draft stuck in T1, approval after merge ignored), `events-empty.json`, `events-no-approvals.json`.
- **As-of:** Explicit `--as-of` required; no wall-clock reads in the library.

## CLI contract

`node tools/approval-dwell-clock/cli.mjs --events <file.json> --as-of <iso8601> [--window-days 30] [--stale-hours 24] [--format json|md|html] [--out <path>]`

Exit codes: `0` ok; `2` invalid input or missing required flag.

JSON shape: `{window:{from,to}, states:{T1:{share_pct,p50_h,p85_h},T2:{},A1:{},A2:{},CI:{}}, littles_law:{arrival_rate_per_day,avg_wip_by_state:{A2},avg_dwell_h:{A2}}, merged_lead_time:{p50_h,p85_h,approved_idle_share_pct}, approved_idle_board:[{iid,approved_at,idle_h,blocker_kind:"merge-slot|ci|unknown"}], unclassified_count, notes}`.

Invariants: state shares sum to 100 +/- 0.1 over merged PRs; no key named author, actor, login or email in any output.

## HTML UI

`tools/approval-dwell-clock/index.html`: single self-contained HTML, no external scripts, file input or drag-drop, pure module inlined at build time. Panels: stacked bar of lead-time share by state; Little's Law readout (arrival rate, A2 average WIP, A2 average dwell); sortable approved-idle board (PR number, idle hours, blocker kind; no author column); stale-threshold toggle re-renders the board. Keyboard operable, colors paired with text labels, works under `file://`.

## Acceptance tests

1. PR approved at T0 and merged at T0+5h with no later push yields A2 = 5h; T2 ends at approval.
2. Commit pushed after approval and before merge resets approval; re-approval starts A2; earlier approval counts as iteration.
3. Approval timestamped after `merged_at` is ignored for A2 and noted.
4. Draft with no `review_requested` stays in T1 until `as_of`; unclassified only if it has no events.
5. Little's Law: `avg_wip_by_state.A2` equals arrival_rate x avg_dwell within 1e-6 on fixture (units to be reconciled: spec says days, output reports hours).
6. Identical input and `--as-of` yield byte-identical output.
7. No author, actor, login, or email substring in output for events-basic.json.
8. Empty input yields zero states, empty board, exit 0.
9. Missing `--as-of` exits 2 with usage message.
10. Dependency-free; `node --test` passes on Node 20+.
11. `boxes/`, `index.html`, `GUIDE.html` untouched (`git diff --stat`).

## Deduplication

Distinct from review-wait-split #35 and review-wait-ledger #18 (T1/T2 only), review-cliff-gauge #7 (queue utilization), approval-drift-audit #10 (tree diff, not time), and finished-goods-release-gauge #44 (merged-to-shipped age). This tool owns the approved-to-merged leg and its stale board.

