# Implementation Claim & Plan: `little-law-trust-receipt`

- **Issue:** #92 (https://github.com/kesor/islo-hackathon/issues/92)
- **Title:** [micro-tool] little-law-trust-receipt: Little's Law Trust Receipt: are the review-wait numbers true enough to act on?
- **Branch Mutex:** `tool/little-law-trust-receipt`
- **Claimed At:** 2026-12-31T13:01:31Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Little's Law Trust Receipt: are the review-wait numbers true enough to act on?

**Slug:** `little-law-trust-receipt`

## CRT nodes
U1a, U1b, R2, U14, E2, E3

## TOC mechanism
Review-wait tools steer the review constraint from PR timestamps. Censored (still-open PRs), inconsistent, or too-small samples can distort the queue. Check L = lambda x W on the same records, measure censoring bias, and release T1/T2 and WIP numbers only on TRUSTED; otherwise print UNVERIFIED with failed checks named.

## Customer value link
Run Little's Law on customer-linked PRs too. Label unlinked review WIP as queue inventory, not value throughput.

## Inputs and fixtures
PR lifecycle export, one row per PR: pr_id, opened_at, first_human_action_at, approved_at, merged_at, closed_at, customer_link, changed_lines. Drop author, reviewer, assignee at export. Zero-filing sources: git merge commits and first commit time; gh/glab API timeline events; customer_link regex on branch/title. Fixtures: clean-window.csv (TRUSTED), censored-window.csv (UNTRUSTED on censored_share), inconsistent.csv (duplicate/order/lifecycle failures), small-sample.csv (UNTRUSTED on min_sample).

## CLI contract
`node tools/little-law-trust-receipt/src/cli.mjs --events <file> --start <iso> --end <iso> [--customer-field customer_link] [--max-censored 0.20] [--min-sample 20] [--tolerance 0.01] [--json]`

TRUSTED iff integrity failures=0, little_residual<=tolerance, censored_share<=max-censored, arrivals>=min-sample. Exit 0 TRUSTED, 2 UNVERIFIED, 1 usage/read error. JSON keys: verdict, failed_checks, window, arrivals, lambda_per_day, L_avg, W_days, W_closed_days, little_residual, censored_share, integrity_failures, customer_linked, downstream_gate, released_numbers.

## HTML UI
`tools/little-law-trust-receipt/index.html`: single self-contained file, no external scripts, file://, keyboard operable, light/dark. File/date inputs using shared pure logic; verdict banner naming failures; four metric tiles; censoring bar with max tick; daily linked/unlinked WIP chart; downstream gate. No person names, per-author grouping, or leaderboard.

## Acceptance tests
Clean fixture TRUSTED exit 0, residual<=.01, censored_share 0. Censored fixture UNVERIFIED naming censored_share, gate closed, W_closed_days differs W_days. Inconsistent reports duplicate_pr_id 1, order_violation 1, opened_after_lifecycle 1, UNVERIFIED. Small sample names min_sample. All-linked linked_wip_share=1.0. No author/reviewer/assignee/login output keys. Missing --events exits 1 with stderr only. node --test, zero npm dependencies. HTML makes no network requests.

