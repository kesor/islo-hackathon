# Overdue Tail Board: review-queue hours beyond each pool's own overdue line, shown as a public pool-level board

## CRT nodes
U1a, U1b, R2, U14, E2, E3, C9, C15, C26

## TOC mechanism
The constraint is first-touch capacity of review pools. Each pool's overdue line is the 80th percentile of its own T1 (review request to first non-author human action) over merged PRs in a trailing window (default 90 days, minimum 20 samples; pools below minimum are reported as insufficient history and not ranked). Historical tail hours per merged PR are the sum of max(0, T1 minus the pool line). Open PRs with no first human touch and past their pool line form the board, ordered oldest-overdue first. Each item is labelled with its blocking court: reviewer (review requested, no touch) or author (no review requested). Actor identifiers are dropped at parse time.

## Customer value link
Tail hours are counted as lead time on value-bearing PRs. Each PR joins to a customer outcome via an outcome label (default prefix `outcome/`) or an `outcome:<id>` token in the PR body. Tail hours are reported separately for outcome-linked and untraced PRs, so waiting cost is visible against the customer value it delays. Untraced PRs are reported as a count, not dropped.

## Inputs and fixtures
- `events_file`: JSON array of `{pr, kind, at (ISO-8601 UTC), pool, actor_role: author|other_human|bot, labels, body_outcome}` events; kinds are `opened|review_requested|human_touch|merged|closed`. Actor ids are not required and must not be read if present.
- `pools_file`: `{pools: {<pool_id>: {label}}, outcome_label_prefix, quantile: 0.8, window_days: 90, min_samples: 20}`. Member lists map reviewer to pool and are never echoed.
- Fixtures: `fixtures/events-small.json` (12 PRs, 3 pools; bot touch, author self-review, unmerged close, untraced PR), `fixtures/events-thin-pool.json` (one pool, 5 samples), `fixtures/pools.json`, `fixtures/expected-small.json` (golden output at `--now 2026-12-31T00:00:00Z`).

## CLI contract
`node tools/overdue-tail-board/bin/overdue-tail-board.mjs --events <file> --pools <file> [--now <ISO>] [--format json|md] [--html <out.html>]`

JSON stdout: `{generated_at, pools:[{pool,label,status,samples,overdue_line_hours,tail_hours_historical,tail_share}], outcome_split:{linked_tail_hours,untraced_tail_hours}, board:[{pr,pool,court,overdue_hours,age_hours,outcome}]}`. Board sorted by overdue hours descending, ties by PR ascending. No actor fields. Exit 0 success; 2 malformed input, unknown pool, or invalid `--now`.

## HTML UI
Single self-contained HTML with board JSON inline, no network/CDN/build. Header with generated time and window; per-pool tiles (overdue line, samples, tail share); board table; insufficient-history notices. Sortable headers, keyboard-navigable rows, text filter on pool or court. CSS-only light/dark via `prefers-color-scheme`; print stylesheet. No reviewer names, avatars, per-person totals or leaderboards.

## Acceptance tests
Golden fixture byte-matches at specified `--now`; author self-review and bot touch do not end T1; requested/no touch means reviewer court and no request means author court; thin pool is insufficient and absent from board; equal overdue ties sort by PR; actor ids never appear in output; tail hours sum `max(0,T1-line)` for merged PRs in window and pre-window merges are excluded; malformed event exits 2 and names event index on stderr only; HTML has no external URLs and zero DOM-test JS errors; `node --test tools/overdue-tail-board/test/` has zero dependencies and `node --check` passes every `.mjs`.
