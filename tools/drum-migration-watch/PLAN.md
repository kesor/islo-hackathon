# Implementation Claim & Plan: `drum-migration-watch`

- **Issue:** #231 (https://github.com/kesor/islo-hackathon/issues/231)
- **Title:** [micro-tool] drum-migration-watch: Drum Migration Watch: has the constraint moved, and does the freeze plan still point at the right queue?
- **Branch Mutex:** `tool/drum-migration-watch`
- **Claimed At:** 2026-12-31T22:28:41Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# Drum Migration Watch: has the constraint moved, and does the freeze plan still point at the right queue?

- **Slug:** `drum-migration-watch`
- **CRT nodes:** R20, R21, E40, U2, U5, U1, U1a, U1b, C19, U15

## TOC mechanism
Split merged PR lead time into `open_to_request`, `request_to_first_touch`, `first_touch_to_approval`, and `approval_to_release`. Name the stage with most waiting hours per rolling window as drum. Declare migration only when a seeded stationary bootstrap 95% interval for the old/new top-stage margin excludes zero. With `--assumed-drum`, flag a freeze plan stale when latest confident drum differs. Flow aggregates only; do not rank people.

## Customer value link
Split waiting hours into value and failure demand per stage. Drift toward failure-demand stages means rework consumes the constraint; freeze should draw first from failure-linked starts. Report value share of waiting beside merged-and-released customer-linked PR throughput per window.

## Inputs and fixtures
Offline JSONL merged PR/MR export (e.g. produced via gh/glab): `pr_id`, `repo`, optional `area`, `size_lines`, `opened_at`, `review_requested_at`, `first_touch_at`, `approved_at`, `merged_at`, nullable `released_at`, and `demand_class` (`value|failure|null`). Ignore author/assignee/reviewer/login keys and never echo them. Optional `--assumed-drum <stage>`. Fixtures: `stable-review-drum.jsonl` (0 migrations; `request_to_first_touch`), `moved-to-release.jsonl` (week 6 migration to `approval_to_release`), `noisy-tie.jsonl` (0 migrations, unresolved windows), `malformed.jsonl` (exit 2 naming lines).

## CLI contract
`node tools/drum-migration-watch/drum-migration-watch.mjs --events <file.jsonl> [--window-days 28] [--step-days 7] [--boot 1000] [--seed 42] [--assumed-drum <stage>] [--format json|md]`

JSON windows contain `start`, `end`, `n_prs`, `stage_hours`, `stage_share`, `value_share_of_wait`, `drum`, `status`; migrations contain `at_window_start`, `from`, `to`, `margin_ci95`; freeze plan is `{assumed_drum,latest_confident_drum,stale}` or null. Fewer than 20 PRs => `thin`, no drum/migration. Per-PR stage intervals must sum to lead time; inconsistent ordering rejects row. Unreleased merges contribute only first three stages. Seeded stationary bootstrap (block length 3, ordered by merged_at); same input/seed yields byte-identical output. No person fields. Exit 0 success, 1 usage error, 2 invalid row with line on stderr. Node >=18 standard library, `node --test`.

## HTML UI
Self-contained `tools/drum-migration-watch/index.html`, works over `file://`, no external scripts/network. Stacked stage-share bars per window with drum outlined; migration markers with bootstrap margin whiskers; freeze-plan banner green when current and red “freeze plan stale” otherwise; value-share line beside drum timeline. Arrow-key navigation, text table under each chart, colorblind-safe palette, no tooltip-only info. Render only JSON output fields.

## Acceptance tests
- Per-PR stage hours sum to lead time within 1e-9 h on fixtures.
- Stable fixture: zero migrations and drum `request_to_first_touch` in confident windows.
- Moved fixture: exactly one week-6 migration to `approval_to_release`, CI excludes zero.
- Noisy tie: zero migrations and at least one unresolved window.
- Same seed gives byte-identical JSON.
- Malformed fixture exits 2 naming lines 1 and 2; no partial output.
- Assumed `request_to_first_touch` on moved fixture sets stale true.
- Output contains no author/assignee/reviewer/login fields.
- Value share is 0 for all-failure and 1 for all-value input.
- HTML contains no external script or origin link.
- Scoped tests pass with no npm dependencies; nothing outside this tool directory changes.

