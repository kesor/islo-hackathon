# Implementation Claim & Plan: `batch-spiral-monitor`

- **Issue:** #115 (https://github.com/kesor/islo-hackathon/issues/115)
- **Title:** [micro-tool] batch-spiral-monitor: Batch Spiral Monitor: is batch size rising with review wait across merged-PR windows, split by customer-linked versus failure-demand work?
- **Branch Mutex:** `tool/batch-spiral-monitor`
- **Claimed At:** 2026-12-31T14:01:25Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Batch Spiral Monitor: is batch size rising with review wait across merged-PR windows, split by customer-linked versus failure-demand work?

**CRT nodes:** U2, U5, U1, R20, R21, E40, E11

## Mechanism and customer value
Long human first-touch wait (T1) makes authors batch more changes (U2); larger batches take longer to review and escape more defects (U5, E11), increasing T1. Bucket merged PRs into 14-day windows; calculate large-batch share (>=240 lines) and median human-only T1. Report SPIRAL when large-batch share rises >=10 points and median T1 rises >=25% (last 4 vs first 4 windows), with rank correlation >=0.3 between window k batch share and window k+1 T1. Name the review queue as constraint and recommend release pace, not a batch target. Split verdict by customer_linked: linked spiral means value demand is starved; unlinked spiral indicates failure-demand inflation.

## Inputs and CLI
JSONL merged PR export: opened_at, first_human_touch_at, merged_at, lines_changed, files_changed, customer_linked. Derive from git log --numstat and gh/glab API; drop authors/reviewers. Fixtures: clean spiral, flat, insufficient data, bot-only first touches.

`node tools/batch-spiral-monitor/bin/batch-spiral.mjs analyze --input <prs.jsonl> --window-days 14 [--format json|html] [--out <path>]`. Exit 0 verdict, 2 INCONCLUSIVE, 1 error. Output contains no author, email, or reviewer.

## UI
One self-contained HTML, no network/build, works over file://. Inline SVG series per window (median T1, large-batch share), verdict card with printed thresholds, customer-linked/unlinked split.

## Acceptance
- Synthetic rising series => SPIRAL; flat => NO_SPIRAL; <8 windows or <30 PRs in a compared window => INCONCLUSIVE/exit 2.
- No identity fields/strings in output; bot-only first touches excluded; shuffled rows preserve verdict.
- Customer-linked split partitions rows without duplication; report includes thresholds and window count.
- `node --test` passes with zero external dependencies.

