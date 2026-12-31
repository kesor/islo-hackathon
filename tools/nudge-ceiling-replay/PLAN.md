# Implementation Claim & Plan: `nudge-ceiling-replay`

- **Issue:** #67 (https://github.com/kesor/islo-hackathon/issues/67)
- **Title:** [micro-tool] nudge-ceiling-replay: Nudge Ceiling Replay: how much review-queue wait a stale-blocker policy could reach, and how much of it sits on customer-linked work
- **Branch Mutex:** `tool/nudge-ceiling-replay`
- **Claimed At:** 2026-12-31T12:47:59Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Nudge Ceiling Replay

**Slug:** `nudge-ceiling-replay`  
**Title:** Nudge Ceiling Replay: how much review-queue wait a stale-blocker policy could reach, and how much of it sits on customer-linked work  
**CRT:** U1a, U1b, E2, E3, R2, U14, U15, C19

## TOC mechanism and value link

Replay merged PR history against fixed nudge thresholds H (4, 8, 24, 48, 72 hours). For each H compute `pool(H) = sum(max(0, T1-H))`, split by customer-link class and aggregated reviewer-pool utilization. This estimates the nudgeable ceiling and indicates when queue wait is capacity-bound past the Kingman knee. Customer-linked means a changelog or issue reference to a customer request; report those hours separately. Output is per repo or queue, never per person.

## Inputs and fixtures

JSONL, one PR per line: `pr_id`, `repo`, optional `queue`, `size_lines`, `opened_at`, `review_requested_at`, `first_non_author_action_at` (null if none), `approved_at` (null if none), `merged_at` (null if open), `customer_link` (string or null). Optional per-queue reviewer count and hours/week budget calculate aggregate rho. Fixtures: `fixtures/sample-prs.jsonl` (60 PRs, 3 queues, long tail, censored opens); `fixtures/no-customer-links.jsonl`; `fixtures/saturated-queue.jsonl` (rho > 0.9); `fixtures/empty.jsonl`.

## CLI contract

`node tools/nudge-ceiling-replay/src/cli.mjs --in <prs.jsonl> [--capacity <capacity.json>] [--out <report.json>] [--html <report.html>]`

Exit 0 report written; 1 bad input; 2 usage error. Stdout is a Markdown table per queue with H, pool hours, pool share, customer-linked pool hours, verdict. Open PRs lacking first action are censored at export time at current age, not dropped. Pool is non-increasing in H. Outputs contain no author/reviewer identifiers; ordering is deterministic and numbers rounded to 2 dp.

Verdicts: `CAPACITY_BOUND` if rho >= 0.85; `NO_CUSTOMER_LINK` if customer pool at H=24 is zero; `NUDGE_WORTH_IT` if rho < 0.85 and customer pool at H=24 is at least 20% of total customer-linked T1 hours; otherwise `MARGINAL`.

## HTML

One self-contained HTML file, drag-in JSONL, no build/network. Threshold ladder bars per H split customer vs other, verdict per queue, keyboard operation, screen-reader table fallback, and class labels alongside colors. No per-person labels or avatars.

## Acceptance criteria

- `pool(0)` equals closed T1 sum; pool(H) is non-increasing.
- Censored open PR with no first action contributes `max(0, age-H)`.
- All null customer links yield zero customer pool and `NO_CUSTOMER_LINK`.
- Saturated fixture yields `CAPACITY_BOUND`; empty input succeeds.
- Repeated identical inputs produce byte-identical output; malformed JSON reports line number and exits 1.
- No author/reviewer strings; built-in Node modules only; `node --test` passes.

## Distinction

Not #35/#18 (T1/T2 decomposition and stale board), #41 (routing), #7 (arrival-rate Kingman locator; rho here is only a verdict gate), or #54 (post-approval dwell). This replays a counterfactual nudge ceiling.

