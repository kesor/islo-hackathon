# Implementation Claim & Plan: `owner-lane-idle-gap`

- **Issue:** #144 (https://github.com/kesor/islo-hackathon/issues/144)
- **Title:** [micro-tool] owner-lane-idle-gap: Owner Lane Idle Gap: queued review demand vs idle approver capacity per CODEOWNERS area
- **Branch Mutex:** `tool/owner-lane-idle-gap`
- **Claimed At:** 2026-12-31T21:20:13Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Owner Lane Idle Gap

**Title:** Owner Lane Idle Gap: queued review demand vs idle approver capacity per CODEOWNERS area  
**CRT:** U1a, U1b, R2, U14, C11

## TOC mechanism and customer value

Group review requests by CODEOWNERS path lane, never by person. Per lane and window compute arrivals, first-touch completions (first non-author human review action), open-queue depth using Little's Law (`W = L/lambda`), and compare queue depth with the approver pool's idle hours. Queued PRs plus zero touches indicate a routing-policy idle gap. Rank by idle gap times customer-linked queue share to guide re-route, widen-pool, or hold-starts choices. Customer linkage comes from linked issue or changelog references; value-demand gaps outrank failure-demand gaps.

## Inputs and fixtures

PR export JSON fields: `id`, `opened_at`, `draft_intervals[]`, `changed_paths[]`, `review_requests[{team_or_lane,at}]`, `first_human_touch_at`, `approved_at`, `merged_at`, `linked_issue_refs[]`. Also CODEOWNERS text (pattern to lane); optional pre-aggregated lane activity `(lane, at, action)` without person identifiers. Fixtures: `prs-basic.json` (3 lanes and 48-hour idle queue), `codeowners.txt`, `prs-drafts-and-bots.json`, `expected-report.json` under `tools/owner-lane-idle-gap/fixtures/`.

## CLI and output

Node.js zero-dependency `.mjs`, tested with `node --test`. Command: `node tools/owner-lane-idle-gap/src/cli.mjs --prs <file> --codeowners <file> [--activity <file>] --from <iso> --to <iso> [--bot-logins <csv>] [--format json|md|html] [--out <path>]`. Exit 0 report written, 2 invalid schema, 3 no PRs in window. Per-lane fields: `lane`, `arrivals`, `first_touches`, `mean_T1_hours`, `avg_queue_depth_L`, `implied_W_hours_littles_law`, `idle_approver_hours`, `idle_gap_hours`, `customer_linked_queue_share`, `gap_rank`. Output is lane-level only; no author/reviewer/approver IDs; activity must be pre-aggregated.

## HTML

`tools/owner-lane-idle-gap/index.html`, self-contained, file:// compatible, accepts report JSON by picker or drop. Ranked table with gap bars, per-lane queue sparkline, and threshold-gated subordination hint (re-route | widen pool | hold starts). Keyboard navigable; status uses color and text.

## Acceptance criteria

- Four queued PRs and zero touches over 48h yield idle gap >=48 and rank 1.
- Bot touches do not reset idle time; draft intervals are subtracted from T1.
- Fixture logins never appear in output; Little's Law agrees within 1%.
- Overlapping CODEOWNERS patterns count once, in last matching pattern (GitHub semantics).
- Invalid schema exits 2 with field path; empty window exits 3 without writing a report.

## Distinction

Distinct from #41 per-PR routing mode, #80 dependency wait, and #35 aggregate T1/T2 without lane capacity.

