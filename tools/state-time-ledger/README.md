# State-Time Ledger

See where pull-request hours sit relative to the review constraint. The board lane contains `awaiting_first_touch`, `awaiting_review`, and `awaiting_author`; draft and approved-but-unmerged work are hidden. The tool measures shared queues and PRs, never people.

## Run

Requires Node.js 18+ and no packages.

```sh
node tools/state-time-ledger/cli.mjs --demo
node tools/state-time-ledger/cli.mjs --demo --json
node tools/state-time-ledger/bin/state-time-ledger.mjs tools/state-time-ledger/fixtures/prs.json --from 2026-01-01T00:00:00Z --to 2026-01-03T00:00:00Z --format json
node --test tools/state-time-ledger/test.mjs
python3 -m http.server
```

Visit `http://localhost:8000/tools/state-time-ledger/` to load a JSON file, paste JSON, or load the demo. The browser processes the data locally. The alternate UI path is `ui/index.html`; HTTP serving is required for modules and the demo.

## Input

Provide a JSON array of PRs or an object with a `prs` array. Each PR has `created_at` (ISO timestamp with timezone), optional boolean `draft`, optional machine-readable `customer_ids` strings or `labels` matching `customer:<id>`, `customer/<id>` or `customer-<id>`, and a chronologically ordered `events` array. Events have `at` and `type`: `ready_for_review`, `convert_to_draft`, `review_requested`, `review`, `commit`, `merged`, or `closed`. Reviews require boolean `by_author` and a `state` of `commented`, `changes_requested`, or `approved`. Actor identities are neither used nor emitted. A review request preserves the current state: a non-draft PR starts awaiting first touch, and a ready draft joins that queue unless previously touched. A non-author review is a touch; changes requested waits for a commit, and any commit after changes requested or approval returns to review. Merged and closed are terminal. No reopening is modeled.

## Interpretation

The window is half-open `[from, to)`: merges and closures at `to` count in the next window, and a PR still open at that boundary is counted as open. Supply explicit endpoints for reproducible reports; otherwise endpoints default to the earliest and latest recorded timestamps. Open work is censored at the window end. Each state's hours are clipped to the window. Average WIP is hours divided by window hours. `arrivals_per_hour` counts fully observed state intervals per window hour, and mean dwell is their mean duration; `littles_gap_hours` is observed hours minus the completed-interval Little's Law estimate. `edge_hours` is the clipped time in intervals crossing either window edge, including censored work. Thus the gap equals edge hours (up to floating-point rounding); this is an accounting diagnostic, not a steady-state claim. A transition exactly on a boundary is observed. Hidden customer-linked share is linked hidden hours divided by all hidden hours. First-touch hours per merge divides all window first-touch hours by all window merges, and is null when there are no merges; it is not individual PR latency.

U1a first-touch queue time and U1b review/author iteration accumulate in the board lane; E2/E3 expose the overloaded review constraint. R2's unowned end-to-end queue becomes visible alongside hidden inventory, avoiding U14 attribution to individuals. U15 is addressed by comparing merged and customer-linked throughput with parked PR-hours: a customer link is evidence of association, not proof of delivered value or revenue. Labels and IDs must come from existing machine-readable artifacts; no additional filing is required.
