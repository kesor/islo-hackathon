# Implementation Claim & Plan: `review-routing-split`

- **Issue:** #41 (https://github.com/kesor/islo-hackathon/issues/41)
- **Title:** [micro-tool] review-routing-split: Routing Mode Wait Split: is single-reviewer routing the T1 queue?
- **Branch Mutex:** `tool/review-routing-split`
- **Claimed At:** 2026-12-31T12:19:53Z
- **Claimed By Run:** `01a2cc0a-b1a7-76b0-923b-ba2bb1625df3`

## Specification

# Routing Mode Wait Split: is single-reviewer routing the T1 queue?

- **Slug:** `review-routing-split`
- **CRT:** R2 (unowned queue), U1a (request to first qualified action), U1b (first action to approval), E3 (queue), C26 (hidden DM review routing), C15 (bystander/bottleneck delay), U14 (wait misattributed to people).
- **TOC mechanism:** Stratify PR review waits by routing mode at request time: single, pool, or none. Compare T1 and T2 within change-size strata to distinguish single-point routing from a saturated pool. Recommend moving single routes to a pool, or adding pool fallback when T1 exceeds SLA. Report team aggregates only.
- **Customer value:** Show merged changes per week by routing mode so teams can see whether faster first touch raises merged value throughput. No individual scoring.

## Inputs and fixtures

Input is a JSON export of PR records (`id`, `created_at`, `merged_at`, `approved_at`, `author_kind`, `size_lines`, `requested_events`, `touch_events`). Identifiers are hashed or dropped. A documented gh/GraphQL script produces the export; the tool makes no network calls.

Fixtures: `clean-single-vs-pool.json` → `ROUTING_CONCENTRATED`; `balanced.json` → `NO_ROUTING_SIGNAL`; `censored.json` → `censored_count: 12`, T1 lower bound; `bots-and-self.json` excludes bot and author touches from first touch; `small-sample.json` → `INSUFFICIENT_SAMPLE`.

## CLI contract

`node tools/review-routing-split/bin/routing-split.mjs --input <export.json> [--snapshot <ISO>] [--sla-hours 4] [--min-n 20] [--size-cut 50] [--format text|json] [--html <out.html>]`

Exit codes: 0 report produced; 1 invalid input or identifier leak; 2 usage error. Identical input and flags produce byte-identical output; no `Date.now()` without `--snapshot`.

## HTML UI

One self-contained HTML file with no external references; loads CLI JSON or export in browser, works with `file://`, supports light/dark via `prefers-color-scheme`, and is keyboard navigable. Views: stratified table of T1 median/p90, T2 median, and n by mode and size; paired T1-p90 bars by mode with SLA rule; verdict banner with rule text and censoring note. Bars have `aria-label`s. Render aggregates only.

## Acceptance tests

- `node --test tools/review-routing-split/tests/*.test.mjs` passes; no dependencies beyond `node:test` and `node:fs`.
- Each fixture gives its stated verdict and counts; verify nearest-rank median/p90 on hand-computed values.
- Bot and author touches never count as first touch; censored PRs are excluded from medians and counted in `censored_count`.
- `INSUFFICIENT_SAMPLE` when any stratum n < `min-n`.
- Output contains no `reviewer_ref` or actor strings (grep tested).
- HTML has no `http(s)` references.

