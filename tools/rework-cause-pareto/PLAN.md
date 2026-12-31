# Implementation Claim & Plan: `rework-cause-pareto`

- **Issue:** #257 (https://github.com/kesor/islo-hackathon/issues/257)
- **Title:** [micro-tool] rework-cause-pareto: Rework Cause Pareto
- **Branch Mutex:** `tool/rework-cause-pareto`
- **Claimed At:** 2026-12-31T22:45:19Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Rework Cause Pareto

Slug: `rework-cause-pareto`  
CRT: E15, U13, E7, E8

## Purpose and mechanism

Apply Goldratt focusing steps 1 and 2 to review-constraint consumption. Non-landing starts are failure demand using the review station. Identify the recorded cause consuming the most constraint capacity and project starts-per-landing and review-hours returned if removed. Do not recommend adding review capacity. Pair landed customer-value throughput with failure-demand starts so rework is not mistaken for productivity.

## Input

JSONL work items: `item_id`, `owner_area`, `starts[]` (`started_at`, `outcome`), `reviews[]` (`at`, `verdict`, `reason_text`, optional `review_duration_s`), `landed_at`. `causes.json` is a versioned ordered list of `{code, pattern, description}`; first regex match wins. Author fields are never read or emitted. Fixtures: `fixtures/tracker-small.jsonl`, `tracker-window-split.jsonl`, `causes.json`, and hand-computed `expected-small.json`.

## CLI and report

`node tools/rework-cause-pareto/bin/rework-cause-pareto.mjs --items <file> --causes <file> --from <date> --to <date> [--top N] [--format json|md|html] [--html <file>] [--strict]`

Node 18+ stdlib only. Exit 0 ok, 1 bad input, 2 when unclassified exceeds 20% with `--strict`. JSON: window, landed, starts_total, starts_per_landing (2dp), first_start_landing_yield, non_landing_starts, causes (`code`, starts/share/cumulative_share/items/review_hours/owner_areas), relief projection (`code`, starts_removed, projected_starts_per_landing, review_hours_returned, assumption), warnings.

## UI and acceptance

`tools/rework-cause-pareto/ui/index.html`: standalone Pareto chart, headline measures, relief panel, owner-area table, warnings, keyboard accessible; no personal views. Tests require zero dependencies, exact golden output, deterministic output, no author-like keys/values, exclusion of starts after landing, projection `(starts_total - top.starts)/landed` to 2dp, >20% unclassified warning and strict exit 2, empty input null yield plus warning (never NaN), tested first-match ordering, window-split top-cause-flip warning, no external HTTP references, and small run under one second. No individual scoring, reviewer/author ranking, capacity recommendation, or repo/tracker writes. Distinct from #191, #219, #162, #197.

