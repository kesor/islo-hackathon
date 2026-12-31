# Implementation Claim & Plan: `review-round-delta`

- **Issue:** #242 (https://github.com/kesor/islo-hackathon/issues/242)
- **Title:** [micro-tool] review-round-delta: Review Round Delta: how much of each re-review is code the reviewer already read versus new surface
- **Branch Mutex:** `tool/review-round-delta`
- **Claimed At:** 2026-12-31T22:37:07Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# Review Round Delta: how much of each re-review is code the reviewer already read versus new surface

- **Slug:** `review-round-delta`
- **CRT nodes:** E15→U13 (review failure demand), E7, E8, U13, GUIDE §7 rolled throughput yield

## TOC mechanism and customer value

After a change request each new head makes reviewers rebuild context. Re-surfaced lines (same path and normalized content already present in an earlier reviewed head) consume capacity without new information and count as failure demand. Report fresh/resurfaced share per round and rolled rework yield; distinguish genuine new scope from churn to guide upstream kit or stable-head fixes. Relate re-surface share to customer-linked lead time.

## Inputs and fixtures

Local git via CLI, no network; review_events.json: PRs {pr_id, base_sha, customer_request_id|null, rounds:[{round, review_requested_at, head_sha, change_requested_at|null, reviewer_area}]}; identities dropped on load. Optional codeowners path-prefix map. Fixtures: deterministic tiny git repo with 3 rounds (fresh edit, rebase reshuffle, genuine fix), expected golden, no-bounce.

## CLI contract

node tools/review-round-delta/src/cli.mjs --repo <path> --events <file> [--codeowners <file>] [--format json|html] [--out <path>]. Exit 0 report; 2 bad input/SHA/git object/events. JSON per-round fresh_added_lines, resurfaced_added_lines, resurface_share, rebuild_cost_lines, area; per-PR rounds, rework_lines, rework_yield, request id; area and customer-link aggregates, rolled_rework_yield. Classification: added line resurfaced when (path, normalized content hash) occurs among earlier reviewed heads in same PR; whitespace normalized; deleted lines excluded.

## HTML UI

tools/review-round-delta/ui/index.html standalone; file/drop report; stacked fresh/resurfaced bars, area table by rebuild cost, linked/unlinked rolled yield; keyboard rows, classification text, no identities.

## Acceptance tests

No dependencies, node --test. Golden tiny repo: round 2 rebase hunks resurfaced, round 3 genuine fix fresh; no-bounce has no re-review and yield 1; whitespace reindent resurfaced; no author/reviewer/login keys; unknown SHA exit 2 names PR/round. README distinguishes approval-carry-over-ledger and review-reading-budget.

