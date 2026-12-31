# Implementation Claim & Plan: `value-inventory-ledger`

- **Issue:** #178 (https://github.com/kesor/islo-hackathon/issues/178)
- **Title:** [micro-tool] value-inventory-ledger: Value Inventory Ledger: Goldratt Throughput and Inventory at the release boundary, with value vs failure demand classification
- **Branch Mutex:** `tool/value-inventory-ledger`
- **Claimed At:** 2026-12-31T21:45:00Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# [micro-tool] value-inventory-ledger: Value Inventory Ledger: Goldratt Throughput and Inventory at the release boundary, with value vs failure demand classification

# Value Inventory Ledger

**Slug:** `value-inventory-ledger`  
**CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism
At the release boundary classify each merged change as customer value, failure demand, or unlinked. Throughput is value changes that reached a release and their share of released work. Inventory is merged changes absent from any release, counted and age-weighted in days, split by class. Measure lead time to release for value work only (median and p90). Flag when non-value inventory exceeds value inventory, customer links dangle or are missing, or no releases exist. This exposes merged work piling up before customers and does not widen review or add starts.

## Customer value and inputs
Tie value changes to a customer request ID checked against a request register. Report released customer value, time for value work to reach release, and value changes not traceable to a request (C19). Separate value demand from failure demand so rework is not Throughput.

Fixture `fixtures/input.json`: 14 changes across 3 tags, 4 requests, one out-of-window change, dangling request link, value change without request ID, failure-by-subject, failure-by-Rework-Of, and explicit Demand trailer. `fixtures/expected-report.json` is generated report. Git input reads local `git log HEAD` and tags; trailers come from commit bodies.

## CLI and report
`node bin/value-inventory-ledger.mjs --input <changes.json> [--json] | --git <repo> [--requests <requests.json>] [--window-end <ISO>] [--json]`. Exactly one of `--input` or `--git` is required. Exit 0 on success; invalid `window_end` or unknown argument prints an error.

JSON fields: `window_end, counts, throughput, inventory, lead_time, links, by_class, releases, flags, not_measured, rows` (rows contain SHA and class only).

## HTML UI
Self-contained HTML, no external scripts. Loads a `--json` report via file input. Six tiles: value released, value share of released, unreleased count, inventory age-days, median merge-to-release, broken or missing links. Stacked bar per release by value/failure/unlinked, flag chips, and not-measured note. Light/dark via `prefers-color-scheme`; escapes report text; renders no author or person fields.

## Acceptance criteria
- Classification precedence: Demand trailer > Rework-Of > customer link; failure subject > customer link; `Customer-Request: none` is unlinked; ID is value.
- Fixture throughput: 5 value released of 10 released, value share 0.5.
- Fixture inventory: 3 unreleased; value 14.16 age-days, unlinked 6.58, total 20.74.
- Value lead time to release: median 18.58 days, p90 26.58 days (nearest rank).
- Links: 5 resolved, 1 dangling, 1 missing; out_of_window=1; flags include `dangling_customer_links` and `value_without_request_id`.
- Per-release value, failure, and unlinked counts sum to `released_total`.
- JSON has no author, committer, email, or assignee fields; identical input analyzes deterministically.
- Invalid `window_end` throws an error naming `window_end`.
- Git reader parses Customer-Request trailers and tags as releases using a temp repository.
- `node --check` passes for lib, bin, git-input; `node --test test/` passes 10 of 10.

## Out of scope and overlap
No operating expense or revenue. Distinct from #57 throughput-spend-ledger (spend), #70 changelog-claim-reconciler (release-note text), #147 shipped-defect-dwell (exposure days), #116 sunset-clock (deadlines), and #95 release-train-displacement (wait behind failure merges).

