# Pre-Queue Hold Ledger

**Slug:** `pre-queue-hold-ledger`  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism

Splits per-PR lead time into T0 author hold (opened to review requested), T1 queue wait (requested to first non-author action), T2 rework (first action to approval), and T3 merge lag (approval to merge). Stages sum exactly to lead time. Shows which court holds the most lead time so the constraint's real queue is not mistaken for author or reviewer delay.

## Customer value link

Reports lead-time share separately for release_bucket=value and failure PRs, showing how much value-bearing work waits in the hold versus the queue.

## Inputs and fixtures

fixtures/sample.json: 6 PRs with ISO timestamps opened_at, ready_at, review_requested_at, first_other_action_at, approved_at, merged_at, and release_bucket. Incomplete records are dropped and counted.

## CLI contract

node pqhl.mjs <prs.json> [--json]; exit 0 on success, 2 on missing argument. Text output lists median and p85 per stage, stage shares, and the largest stage. --json emits the full ledger with per_pr rows keyed by PR number only.

## HTML UI

Not built. Single self-contained HTML file: stacked horizontal bar per PR of T0/T1/T2/T3 sorted by lead time, plus a stage-share summary. No external scripts, no author or reviewer labels.

## Acceptance tests

- Stage split sums to lead time for every fixture PR (node --test).
- PR 101 yields T0 30.17h, T1 1.83h, T2 1.00h.
- Nearest-rank percentile behaves correctly on even and empty inputs.
- Shares sum to 1 within 0.01 and JSON output contains no 'author' field.
- Incomplete timestamp records are dropped and counted in prs_dropped_incomplete_timestamps.
