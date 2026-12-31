# Drum Migration Watch

Find the stage accumulating the most waiting time and check whether a freeze plan still targets it. This offline tool reports aggregate flow, never people. Node.js 18 or later is required; there are no packages to install.

```sh
node tools/drum-migration-watch/cli.mjs --demo --assumed-drum request_to_first_touch > report.json
node tools/drum-migration-watch/cli.mjs --events export.jsonl --window-days 28 --step-days 7 --boot 1000 --seed 42 --assumed-drum request_to_first_touch --format json > report.json
node --test tools/drum-migration-watch/test.mjs
```

The executable `drum-migration-watch.mjs` is also supported. `--json` selects JSON; `--format md` produces a text table. `--help` lists options. Open `index.html` directly in a browser, choose a JSON report, and use arrow keys in the window table. The report stays on your machine.

## Input

Provide one merged PR/MR per JSONL line, exported from existing records. Required fields: `pr_id`, `repo`, nonnegative numeric `size_lines`, `opened_at`, `review_requested_at`, `first_touch_at`, `approved_at`, `merged_at`, `released_at` (timestamp or null), and `demand_class` (`value`, `failure`, or null). `area` and other fields are ignored. Timestamps must be parseable and ordered, including approval before merge before release. Invalid rows are reported together with line numbers, without partial output (exit 2); invalid options or unreadable files exit 1. No author, assignee, reviewer or login field is read or emitted.

## Interpretation

Windows start at midnight UTC on the first merge date, advance by the step, and include complete calendar windows up through the last merge date. Each is a half-open interval `[start,end)` containing PRs by merge date. The first three stages span open to approval; for released PRs the fourth spans approval to release, including approval to merge. Unreleased PRs contribute only the first three stages, so their observed span ends at approval. Hours are summed, not averages, to expose queue load; release timestamps may fall outside the merge window. This is retrospective completed-work data, not a live inventory estimate.

With at least 20 PRs, the leading stage is confident only if the 95% percentile interval of its mean-hours-per-PR margin over the runner-up is strictly positive. The stationary bootstrap resamples the merge-ordered cohort circularly with geometric blocks of mean length 3. When a new candidate wins, a separate interval compares it with the last confident drum; migration is recorded only if that interval is strictly positive. Thin and unresolved windows have no drum and do not erase the last confident drum. Intervals reflect the observed cohort and bootstrap assumptions, not causation; overlapping windows are dependent. A fixed seed makes output reproducible. If no confident drum exists, freeze staleness is unknown (`null`).

`demand_stage_hours` separates value, failure, and unknown waiting hours. `value_share_of_wait` divides value hours by classified value plus failure hours; it is null when none are classified. `customer_linked_released` counts value-class PRs released in the window, regardless of their merge cohort; classifying `value` therefore asserts an existing customer link, not proof of an outcome. Counted releases are not revenue. Missing classifications remain visible as unknown, never implicitly value. Compare the value share and released throughput with the stage mix before choosing a freeze; failure-linked starts are candidates to freeze first, not automatic individual decisions.

## Theory of Constraints and CRT

Unpaced starts (R20/R21) and local PR output (E40) build WIP and larger batches (U2/U5). Splitting open-to-request, request-to-first-touch (U1a), first-touch-to-approval (U1b), and approval-to-release makes the changing queue behind U1 visible. A stale freeze can continue subordinating work to a constraint that has moved. Customer-linked releases and value versus failure waiting help check whether constraint capacity produces customer value (C19/U15), rather than absorbing rework. Bootstrap uncertainty and incomplete data should guide further investigation, not be treated as an automated freeze order.
