# Implementation Claim & Plan: `review-request-churn`

- **Issue:** #189 (https://github.com/kesor/islo-hackathon/issues/189)
- **Title:** [micro-tool] review-request-churn: Review Request Churn Ledger: how much review-queue time is lost to requests that were reassigned, re-requested, or withdrawn before any human acted, by owner area
- **Branch Mutex:** `tool/review-request-churn`
- **Claimed At:** 2026-12-31T21:45:18Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# Review Request Churn Ledger

**Slug:** `review-request-churn`  
**CRT nodes:** U1a, U1b, R2, U14, E2, E3

## Purpose and TOC mechanism

Measure the portion of review T1 lost to routing churn: requests removed, reassigned, or re-requested before a non-author human acts. For each PR, report hours between the initial request and the request eventually acted on, excluding periods of active reviewer engagement, draft time, and ready/draft toggles. This exposes queue starvation caused by routing policy, not reviewer effort.

## Customer value

Report churn hours beside the customer-linked share by owner area. Customer-linked work represents direct customer lead time; repair/fix/revert work shows delayed failure-demand repair. Output hours, never a person score.

## Inputs and fixtures

- PR timeline JSON: `{pr_number, opened_at, ready_at, author_area, events:[{type, at, requested_area}]}`. Types: `review_requested`, `review_request_removed`, `reviewed`, `commented`, `ready_for_review`, `convert_to_draft`. Reviewer identities are hashed with a per-run salt at ingest and never printed.
- Optional CODEOWNERS-style path-glob to area mapping, only to infer missing `requested_area`.
- Optional tracker JSON map `pr_number -> {customer_linked:boolean, kind:"value"|"failure"}`; absent classifications remain unknown.
- Fixtures: `clean-single-hop.json` (0 churn), `three-hop-reassign.json` (2 hops, sum of abandoned waits), `withdrawn-then-reopened.json` (removal is hop; draft toggles excluded), `draft-period.json` (draft excluded from T1), `unknown-tracker.json` (unknown split).

## CLI

`node tools/review-request-churn/cli.mjs --events <file> [--codeowners <file>] [--tracker <file>] [--window-days N] [--format text|json|html] [--salt <string>]`

Exit 0 writes report; exit 2 is schema error naming the field without echoing data. Per-PR: PR number, hops, churn hours, T1 hours, churn share of T1. Per-area: area, PR count, median hops, p90 and total churn hours, churn share, customer-linked churn hours or unknown count. Headline: total churn, share of T1, top three areas. No reviewer grouping key exists.

## UI

`tools/review-request-churn/index.html`, self-contained and usable from `file://`; load CLI JSON with picker or drop. Area stacked bars split productive wait/churn; sortable area table; PR drill-down shows event types only. Keyboard navigable; labels and text values accompany bars.

## Acceptance

Clean hop has 0 hops/churn. Three-hop fixture has 2 hops and exact summed abandoned wait to the minute. Draft time excluded. No raw login in any output. Unknown tracker gives `customer_linked_churn_hours:null` and `unknown_count>0`. Malformed input exits 2 without values. UI and CLI area totals match. Same salt gives byte-identical output; different salt changes hashes only.

## Deduplication

Distinct from #41 routing mode (single/multi reviewer), #113 bounce state (author/reviewer ping-pong), #80 dependency wait, #100 bot-masked first touch, and #35/#18 stale-blocker boards.

