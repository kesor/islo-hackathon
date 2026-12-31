# Implementation Claim & Plan: `review-wait-split`

- **Issue:** #35 (https://github.com/kesor/islo-hackathon/issues/35)
- **Title:** [micro-tool] review-wait-split: Review Wait Split: T1 queue vs T2 rework, WIP cliffs, public stale-blocker board
- **Branch Mutex:** `tool/review-wait-split`
- **Claimed At:** 2026-12-31T12:06:51Z
- **Claimed By Run:** `01a2cbfe-818d-7601-94f9-6f73192164b9`

## Specification

# Review Wait Split: T1 queue vs T2 rework, WIP cliffs, public stale-blocker board

- **Slug:** `review-wait-split`
- **CRT nodes:** U1a, U1b, R2, U14, U2, U5, C26, C15, C9, C19, U15

## TOC mechanism and customer value

Split review wait into T1 (queue starvation, shaped by routing and reviewer capacity) and T2 (iteration rework, shaped by PR intent and kit quality). Use Little's Law (`WIP = throughput × lead time`) to expose the WIP level where lead time explodes and stop new starts before the review constraint saturates. Publish stale blockers at queue level so constraint work is visible without DM bottlenecks.

Merged PRs are value demand when linked by an `outcome:<id>` token in the body or labels; titles or labels indicating revert/fix are failure demand. Report value-demand merges per week against total merges. Do not compute revenue or per-person measures.

## Inputs, definitions, fixtures

Accept JSON or NDJSON PR records: `{id, created_at, author_is_bot, author, labels[], body, merged_at|null, closed_at|null, reviewer_group_at_creation|null, events:[{type: review_requested|review|comment|approval|assign, at, actor, actor_is_bot, requested_group}]}`. Live gh/glab adapters are out of scope for v1.

- `T1`: earliest `review_requested` or `created_at` to first `review`, `comment`, or `approval` by a non-author, non-bot actor.
- `T2`: first human action to approval, or to merge when there is no approval. Null if neither approval nor merge exists; never negative.
- `stale`: open, non-draft PR with no human action for at least `stale-hours` (default 72).
- `lead_time_littles`: weekly WIP divided by average merges per week over the trailing four weeks.
- `cliff`: week where WIP grows at least 50% week over week while merges grow at most 10%.
- Fixtures: `clean-queue.json` (40 PRs, fast T1, low WIP, empty board); `wip-cliff.json` (WIP 8 to 35 over six weeks, flat merges, cliff at week 4); `stale-blockers.json` (five open >72h in `platform-review`, no human action); `assignment-lag.json` (30 PRs assigned at creation vs day 3); `bot-and-self-review.json` (exclude bot and author self-comments from T1).

## CLI contract

`node tools/review-wait-split/bin/review-wait-split.mjs <export.json> [--since YYYY-MM-DD] [--stale-hours 72] [--out-dir DIR] [--format json|md|html]`

JSON stdout shape: `{summary:{prs,median_T1_h,median_T2_h,p90_T1_h,p90_T2_h,value_demand_share}, weeks:[{week,wip,merges,lead_time_h,cliff}], stale_board:[{group,prs:[{id,age_h,state}]}], assignment_lag:{at_creation:{n,median_T1_h},late:{n,median_T1_h}}}`. Write `<out-dir>/board.md` and self-contained `report.html`. Exit 0 success, 2 malformed input/schema, 3 no PRs after `--since`.

Output never includes author or reviewer names. Actor identity is used only to exclude self/bot events and is discarded before output. Node.js >=18 standard library only; tests use `node --test`.

## HTML UI

`tools/review-wait-split/ui/index.html` is self-contained and accepts a dropped or pasted JSON export. Show T1/T2 stacked bars per week, WIP vs merges with cliff weeks marked, and a stale-blocker table grouped by requested group with age bars. `j`/`k` moves stale rows; Enter copies the PR id. Share pure `lib/compute.mjs` with the CLI, keep DOM code out of the library, use at most three series colors, and keep the legend visible.

## Acceptance tests

- T1 excludes bots and author self-review, and uses `review_requested` when present, else `created_at`.
- T2 is null without approval or merge and is never negative.
- Cliff detector flags exactly week 4 on `wip-cliff` and none on `clean-queue`.
- Little's Law lead time matches WIP divided by trailing four-week average merges in a hand-computed table.
- Stale board contains only open non-draft PRs with no human action for at least the threshold and no author/reviewer names.
- Assignment-lag median T1 difference is within 0.5h of hand calculation; value-demand share is linked merges/all merges.
- CLI exits 2 on malformed JSON/missing events and 3 when `--since` excludes all PRs.
- HTML makes no network requests; execution writes only within `--out-dir`.

