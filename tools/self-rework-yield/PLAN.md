# Implementation Claim & Plan: `self-rework-yield`

- **Issue:** #93 (https://github.com/kesor/islo-hackathon/issues/93)
- **Title:** [micro-tool] self-rework-yield: Self-Rework Yield: reviewer-visible rework inside the reviewed window
- **Branch Mutex:** `tool/self-rework-yield`
- **Claimed At:** 2026-12-31T13:01:38Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Self-Rework Yield: reviewer-visible rework inside the reviewed window

**Slug:** `self-rework-yield`

## CRT nodes
E15, U13, E7, E8, U1

## TOC mechanism
Constraint: review capacity. Exploit: report share of rework reviewers witnessed so teams can gate review requests on settled self-rework. Subordinate: no per-author ranking; drop author fields at parse time.

## Customer value link
PRs carry declared issue links. Report reviewer-visible rework for customer-linked vs other PRs to separate value throughput from failure demand.

## Inputs and fixtures
Inputs: git log -p export (commits with per-file hunk line ranges); forge review-events JSON (review_requested timestamps and change-request events). Fixtures: fixtures/pr-timeline-basic.json (3 PRs: pre-request rework, post-request rework, clean); fixtures/pr-timeline-malformed.json (missing commits; exit 2).

## CLI contract
`node tools/self-rework-yield/cli.mjs analyze --pr-timeline <file.json> [--format json|html] [--window <days>] [--out <path>]`
Exit 0 success, 2 malformed input with line-level error. Node.js >=18, node: built-ins only.

## HTML UI
Single self-contained HTML, no external scripts/network. Per-repo summary: post-request rework total, share of reviewed commits, customer-linked share. Per-PR table: pre_request, post_request, yield_at_review, customer_linked. Inline SVG yield_at_review bars by PR. Render no author/login/email.

## Acceptance tests
Hunk rewriting a line introduced earlier in same PR counts as self-rework; base-only lines do not. Before first review request is pre_request; after is post_request. yield_at_review=1-post/reviewed, and 1 when reviewed=0. No author/login/email/per-person output keys or fixture author strings in HTML. Malformed timeline exits 2 naming missing key. No network or non-node: requires.

