# Implementation Claim & Plan: `stack-dependency-wait`

- **Issue:** #256 (https://github.com/kesor/islo-hackathon/issues/256)
- **Title:** [micro-tool] stack-dependency-wait: Stack Dependency Wait Ledger
- **Branch Mutex:** `tool/stack-dependency-wait`
- **Claimed At:** 2026-12-31T22:45:12Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Stack Dependency Wait Ledger

Slug: `stack-dependency-wait`  
CRT: U1a, U1b, R2, U14, E2

## Purpose and mechanism

Split each merge request's review-cycle time into three non-overlapping intervals: dependency hold (ready_at until upstream merge while upstream remains open), T1 reviewer queue wait (max(ready_at, upstream_merged_at) until first non-author action), and T2 rework (first non-author action until approval). Dependency hold is reported as sequencing constraint, not reviewer headcount. Report customer-linked share of held hours and median ready-to-release delay for linked work.

## Input and derivation

Input is a JSON array of normalized records: `iid`, `ready_at`, `first_review_request_at`, `first_non_author_action_at`, `approved_at`, `merged_at` (nullable UTC ISO-8601), `base_ref`, `head_ref`, `owner_area`, `lines_changed`, `linked_ticket` (nullable), and `body`. Drop author fields at ingest. Upstream is the record whose `head_ref` equals this `base_ref`, or a record named by `Depends on !N` / `Depends on #N`. Detect cycles and report them as data errors. Stack depth follows the upstream chain. Hold is zero if upstream merged by `ready_at`; an unmerged upstream is measured to as-of time and flagged open.

Fixtures: `tools/stack-dependency-wait/fixtures/sample-mrs.json` (12 records: three-deep stack, branch-only and body-only dependencies, unmerged upstream, cycle, customer-linked held MR) and `expected-report.json` golden output.

## CLI and report

`node tools/stack-dependency-wait/bin/stack-dependency-wait.mjs --input <mrs.json> [--format json|md] [--html <out.html>] [--since <iso>] [--until <iso>]`

Exit 0 report; 1 validation/cycle error on stderr; 2 usage error. Pure logic: `src/ledger.mjs`, no I/O or DOM; zero dependencies. JSON includes totals (`review_cycle_hours`, `dependency_hold_hours`, `t1_queue_hours`, `t2_rework_hours`, `dependency_hold_share`), same totals by owner area, stacks (`root_iid`, depth, member_iids, held_hours), customer-linked held count and median ready-to-release hours, p50/p85/p95 held hours, and data errors. No individual identifiers.

## UI

`tools/stack-dependency-wait/ui/index.html`: standalone inline CSS/vanilla JS, local file picker/drop only; stacked labeled hold/T1/T2 bar per MR, sortable stack table, owner-area hold-share summary, customer-linked held list. Keyboard navigable; color is not the only encoding; show data errors; no author fields.

## Acceptance

Non-stacked hold is zero and T1 starts at ready_at; a MR ready 10h before upstream merge and first action 2h later has hold 10/T1 2; upstream merged before ready means zero hold; body-only dependency resolves; depth-three root is bottom MR and intervals are not double-counted; cycle exits 1 without partial report; open upstream measured to as-of and flagged; no author/assignee/reviewer/username keys; deterministic bytes; approved review-cycle total equals hold+T1+T2 within 1e-9; offline HTML has no requests/errors; `node --test tools/stack-dependency-wait/test/*.test.mjs` passes without packages.

Distinct from #241, #216, #162, #189, #242, #196: attributes waits to upstream stacking.

