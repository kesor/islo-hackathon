# Implementation Claim & Plan: `single-route-review-wait`

- **Issue:** #293 (https://github.com/kesor/islo-hackathon/issues/293)
- **Title:** [micro-tool] single-route-review-wait: Single-Route Review Wait: how much first-touch wait sits behind requests with only one eligible review pool
- **Branch Mutex:** `tool/single-route-review-wait`
- **Claimed At:** 2026-12-31T23:12:26Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# Single-Route Review Wait

**Slug:** `single-route-review-wait`  
**Title:** Single-Route Review Wait: how much first-touch wait sits behind requests with only one eligible review pool  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism

Review requests are routed by CODEOWNERS ownership rules. If changed files resolve to exactly one owning pool, no other pool can absorb the request; its T1 wait is constraint queue wait that a routing or capacity change can relieve. Split T1 (review request to first non-author human action) into single-route, multi-route absorbable, and unroutable wait. Apply Little's Law (L = λ × W) over the window per pool to find the WIP level where single-route queues break. Report the drum location: which pool's fan-in is the constraint and what routing change could relieve it. Scope is team/pool level.

## Customer value

Tag each PR as value or failure demand from optional `request_id` (commit trailer or PR label). Report single-route T1 hours separately for value, failure, and untraced PRs. Untraced PRs remain a visible bucket so C19 remains visible without manual filing.

## Inputs and fixtures

- `events.json`: array of `{pr_id, opened_at, merged_at|null, author_pool, changed_files[], review_requests:[{at,pool}], human_actions:[{at,actor_kind:"human"|"bot",pool,action}], request_id|null}`. Drop logins at parse time.
- `codeowners.txt`: standard CODEOWNERS file mapping globs to team handles only.
- Fixtures: `tools/single-route-review-wait/fixtures/small-two-pools.json` (hand-computed expected output); `fan-in-overload.json` (single-route fan-in with WIP cliff); `mixed-multi-route.json` (second pool could absorb); `unroutable-and-bot.json` (no-owner files, bot-only actions, unmerged and no-request PRs). These fixtures are to be created.

## CLI contract

`node tools/single-route-review-wait/bin/srw.mjs --events <events.json> --codeowners <CODEOWNERS> --from <YYYY-MM-DD> --to <YYYY-MM-DD> [--format json|html] [--out <path>]`

Zero dependencies. JSON report by default, or self-contained HTML with `--format html`. Exit 0 when written; 2 for malformed events or CODEOWNERS (stderr message, no partial report); 3 when the window contains zero PRs with a review request.

Report schema: `window {from,to}`; `totals {prs_in_window:int, prs_with_request:int, t1_hours_total:number, t1_hours_single_route:number, t1_hours_multi_route:number, t1_hours_unroutable:number}`; `split_check` requires single + multi + unroutable to equal total within 1e-9; `by_pool[] {pool, prs:int, lambda_per_day, W_median_hours, L_avg_wip, t1_hours_single_route, t1_hours_multi_route_absorbable, single_route_share, breaks_at_wip:int|null}`; `by_demand_class {value, failure, untraced}`; `excluded {no_review_request:int, open_unmerged_in_window:int}`.

## HTML UI

File: `tools/single-route-review-wait/ui/index.html`. Self-contained, no external dependencies. Load report JSON by file input or drag-and-drop, with no network calls. Show stacked per-pool T1 bars for single-route, multi-route absorbable, and unroutable; Little's Law panel per pool (x = L_avg_wip, y = W_median_hours, vertical rule at breaks_at_wip); and value/failure/untraced toggles. Keyboard-first: Tab cycles pools, Enter pins a detail row. No per-person labels. Work under `file://` and `python3 -m http.server`.

## Acceptance tests

- `node --test tools/single-route-review-wait/tests/*.test.mjs` passes; small-two-pools reproduces hand-computed T1 totals and pool L values within 1e-6; split check holds for every fixture within 1e-9.
- Exactly one owning pool is single-route; two or more is multi-route; none is unroutable. Input event-order shuffling yields byte-identical JSON.
- Serialized report contains no fixture actor/login strings. Only `actor_kind==='human'` terminates T1; bots are ignored. PRs without review requests go to `excluded.no_review_request` and no pool.
- Malformed input exits 2 with stderr message and no partial report. Per pool, `L_avg_wip` is within 5% of λ × median W in days; document tolerance in test. `breaks_at_wip` is null if WIP never exceeds observed range, otherwise integer.
- HTML has no external `script src` or `link href`; `--format html` has no console errors under file:// (headless DOM smoke test if available, otherwise static structure test).

## Metrics policy and differentiation

Pool and demand-class metrics only. No per-person ranking, velocity, or leaderboard; logins are dropped at parse time. Distinct from #241 (all review traffic WIP cliff), #216 (censored first-touch survival), #281 (shift-window coverage), #189 (reassignment/withdrawal churn), #196 (nudge effect), and #268/#270 (idle and starvation clocks). Unique signal: single-route vs multi-route T1 tells whether wait is fixable by rerouting or only capacity in one pool. Duplication judgment is based on registry titles, not issue bodies.

