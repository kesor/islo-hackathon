# Implementation Claim & Plan: `batch-cap-backtest`

- **Issue:** #146 (https://github.com/kesor/islo-hackathon/issues/146)
- **Title:** [micro-tool] batch-cap-backtest: Batch Cap Backtest: what a diff-size cap at the review constraint would have done to merged-history review waits and customer-linked lead time, pre-registered before replay
- **Branch Mutex:** `tool/batch-cap-backtest`
- **Claimed At:** 2026-12-31T21:20:25Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Batch Cap Backtest

**Title:** Batch Cap Backtest: what a diff-size cap at the review constraint would have done to merged-history review waits and customer-linked lead time, pre-registered before replay  
**CRT:** R20, R21, E40, U2, U5, U1, E11

## TOC mechanism and customer value

Treat review slots as the drum. Replay merged changes under required, pre-registered candidate diff caps; each slice above the cap consumes one review slot. Recommend the smallest cap that lowers slot demand while keeping customer-linked throughput flat. Report customer-linked changes cleared per slot and customer-linked lead time so deferred work cannot masquerade as improvement. Tag changes value or failure demand.

## Inputs, fixtures, preregistration

JSON array: `id`, `lines_changed`, `files_changed`, `first_review_request_at`, `first_human_action_at`, `approved_at`, `merged_at`, `demand_class` (value|failure), `customer_link` (string|null). No identities. Fixtures `steady.json`, `spiral.json`, `failure-heavy.json` under tools fixtures. `--caps` and `--window-days` required and echoed; input SHA-256 included.

## CLI/output

`node tools/batch-cap-backtest/src/cli.mjs --input <merged.json> --caps 100,150,250 --window-days 90 --format json|text`; zero dependencies. Exit 0 success, 2 invalid/missing preregistration. Output header input hash/caps/window; per cap before/after review slots, reviewed lines, median T1 hours, customer-linked cleared counts, and customer-linked median lead time after; verdict `no_effect|slots_freed_throughput_flat|throughput_lost|failure_only_gain`.

## UI and acceptance

Self-contained `tools/batch-cap-backtest/index.html`, local file picker, read-only registered caps, before/after slot bars, customer-linked counts line, explanatory verdict badge, hash/window header; keyboard-first, no identity drill-down. Tests: caps above max change nothing; missing preregistration exits 2 naming flags; spiral fixture improves T1 at lowest cap; failure-heavy verdict cannot claim flat-throughput gain; no identity fields; deterministic JSON.

