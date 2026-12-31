# Implementation Claim & Plan: `throughput-spend-ledger`

- **Issue:** #57 (https://github.com/kesor/islo-hackathon/issues/57)
- **Title:** [micro-tool] throughput-spend-ledger: Throughput-Spend Ledger: cleared customer requests per unit of AI and CI spend, with failure-demand spend carved out
- **Branch Mutex:** `tool/throughput-spend-ledger`
- **Claimed At:** 2026-12-31T12:27:45Z
- **Claimed By Run:** `01a2cc10-5dd0-7089-afde-785e07f6c3a1`

## Specification

# Throughput-Spend Ledger: cleared customer requests per unit of AI and CI spend, with failure-demand spend carved out

- **Slug:** `throughput-spend-ledger`
- **CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism

Goldratt T/I/OE. Period OE comes from a billing CSV, is split across commits by changed-line share, and is bucketed into value, failure (reverts or fixes citing a shipped sha), and unlinked (no Customer-Request trailer). Reports cost per cleared request, failure and unlinked OE shares, and an overproduction index (commit growth / cleared-request growth). No author fields are read.

## Customer-value link

A request is cleared when a value commit with a Customer-Request trailer ships in the period. Optional `requests.json` gives attributed value and due dates, yielding cleared value minus OE and a count of late requests. Failure demand is detected from git metadata, so no manual filing.

## Inputs and fixtures

- Commits JSONL from git log: `sha`, `date`, `subject`, `files_changed`, `lines_changed`, `trailers`.
- Spend CSV: `period,ci_usd,ai_usd,other_usd`.
- Optional requests JSON: `[{id,attributed_value_usd,due_date}]`.
- Fixtures: `tools/throughput-spend-ledger/fixtures/2026-11/commits.jsonl`, `fixtures/2026-12/commits.jsonl`, `fixtures/spend.csv`, `fixtures/requests.json`, `fixtures/expected-2026-12.json`.

## CLI contract

`node tools/throughput-spend-ledger/src/cli.mjs --commits <file> --spend <csv> [--requests <json>] --period <YYYY-MM> [--compare <YYYY-MM>] [--format json|text]`; exit 0 report written, 2 invalid input. Node.js >= 20 standard library only.

JSON output: `{period,cleared_requests,commits:{value,failure,unlinked},oe_usd,oe_by_bucket_usd,cost_per_cleared_request_usd,failure_oe_share,unlinked_oe_share,late_requests,cleared_value_minus_oe_usd,overproduction_index}`.

## HTML UI

`tools/throughput-spend-ledger/index.html`: self-contained page with stacked OE bars per period, cost-per-cleared-request tile, and commits vs cleared requests across periods. No per-person breakdown; keyboard-accessible table fallback.

## Acceptance tests

1. Customer-Request commit without Reverts/Fixes counts as value; a request is counted once across multiple commits.
2. Revert subject or in-window Fixes sha counts as failure.
3. Commits with neither trailer count as unlinked and their OE share is reported.
4. Bucket OE sums to period OE within 0.01 USD.
5. `cost_per_cleared_request` is null when cleared_requests is 0.
6. `overproduction_index` is null when cleared requests did not grow or are absent in the base period.
7. `late_requests` ignores requests without due_date.
8. Missing spend row exits 2 naming the period.
9. Output contains no author, email, or per-author keys.
10. `node --test tools/throughput-spend-ledger/test/*.test.mjs` runs with no network and no npm install.

## Non-duplication

Distinct from #4/#21/#33 (value vs failure, no spend), #9 (hypothesis clock, no spend), #43 (WIP knee, no spend), #44 (release realization age, no spend). The only item putting CI and AI operating expense on the Throughput ledger.

