# Implementation Claim & Plan: `state-time-ledger`

- **Issue:** #229 (https://github.com/kesor/islo-hackathon/issues/229)
- **Title:** [micro-tool] state-time-ledger: State-Time Ledger: where review-constraint PR-hours sit, and how much WIP no review board counts
- **Branch Mutex:** `tool/state-time-ledger`
- **Claimed At:** 2026-12-31T22:28:29Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# State-Time Ledger: where review-constraint PR-hours sit, and how much WIP no review board counts

- **Slug:** `state-time-ledger`
- **CRT nodes:** U1a, U1b, E2, E3, R2, U14, U15

## TOC mechanism
The human review and approval capacity is the constraint. Board-visible states (`awaiting_first_touch`, `awaiting_review`, `awaiting_author`) are the queues it serves. Hidden states (`draft`, `approved_unmerged`) inflate Little's Law WIP without throughput. Reporting both in one window shows whether subordination targets the queue or parked work.

## Customer value link
Report merged throughput and customer-linked merges beside hidden-WIP share, comparing release-boundary inventory with value shipped in the same window. Customer links come only from machine-readable labels or IDs, never people.

## Inputs and fixtures
`fixtures/prs.json` has 8 PRs covering draft, first-touch wait, changes-requested rework, post-approval push, carry-over from before the window, censored open PRs, and closed-unmerged. Forge timeline events use `ready_for_review`, `convert_to_draft`, `review_requested`, `review(state: commented|changes_requested|approved)`, `commit`, `merged`, and `closed`, with boolean `by_author`. Actor identities are never read.

## CLI contract
`node tools/state-time-ledger/bin/state-time-ledger.mjs <prs.json> [--from ISO] [--to ISO] [--format json|text]`

Exit 0 on success, 2 for missing file argument, 1 for invalid input. JSON includes `window`, `throughput`, `states[]` (`hours`, `share_of_active`, `avg_wip`, `arrivals_per_hour`, `mean_dwell_hours`, `littles_gap_hours`, `edge_hours`, `customer_linked_hours`), `board_hours`, `hidden_wip_hours`, `hidden_share_of_active`, `hidden_customer_linked_share`, `first_touch_hours_per_merge`, `largest_state`, and `verdict`.

## HTML UI
`ui/index.html` is self-contained, loads `../lib/ledger.mjs`, and requires HTTP serving. File load or paste and optional from/to controls feed state bars colored by board/hidden lane, KPI tiles for merged throughput, board hours, hidden share, and first-touch wait per merge, and a verdict sentence. Supports light and dark schemes; no external dependencies.

## Acceptance tests
- PR1 states: `awaiting_first_touch`, `awaiting_review`, `awaiting_author`, `awaiting_review`, `approved_unmerged`; first `awaiting_review` interval is 2h.
- A non-author commit after `changes_requested` moves to `awaiting_review`; a commit after approval also moves back to `awaiting_review`.
- Open PRs are censored at window end; drafts are in hidden lane.
- Clean closed fixture without window-edge crossing has `littles_gap_hours=0` and `edge_hours=0`.
- Full fixture reports carry-over and censored hours as `edge_hours`.
- Fixture throughput: 5 merged, 4 customer-linked, 1 closed-unmerged, 2 open at window end.
- JSON has no `by_author`, actor, login, or author-id fields.
- Invalid timestamps throw; CLI exits 2 with no file argument.

