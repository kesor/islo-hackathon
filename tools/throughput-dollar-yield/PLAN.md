# Implementation Claim & Plan: `throughput-dollar-yield`

- **Issue:** #192 (https://github.com/kesor/islo-hackathon/issues/192)
- **Title:** [micro-tool] throughput-dollar-yield: Throughput-Dollar Yield: customer-released value per unit of CI and agent operating expense, with repair runs split out
- **Branch Mutex:** `tool/throughput-dollar-yield`
- **Claimed At:** 2026-12-31T21:52:35Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# Throughput-Dollar Yield

**Slug:** `throughput-dollar-yield`  
**CRT nodes:** C19, U15, R13, E50, E51

## Purpose and TOC mechanism

Apply throughput accounting: value reaching customers in a release divided by operating expense (CI minutes and agent token spend). Report yield per release and repair share of operating expense, including reverts, fix-ups, and triggered CI. Merged PR count is not a metric; no per-person output.

## Customer value

A value item is a merged change whose commit or PR trailer has a customer request or hypothesis ID found in the release changelog. Unlinked merges are unlinked inventory, not value. Optional revenue-per-item file supports revenue-weighted yield.

## Inputs and fixtures

Read-only git log export or repo path; annotated tags (`v*` default, windows between tags); CI JSON rows `{id, ref, started_at, duration_seconds, billed_minutes, trigger_commit, status}` without actors; optional token spend `{period_start,period_end,usd}`; optional rates `{usd_per_ci_minute,default_usd_per_ci_minute}`. Fixtures: tiny repo with 3 tags, 7 merges, 2 reverts, 1 unlinked fix, 12 CI runs, token spend, rates, and golden expected report.

## CLI

`node tools/throughput-dollar-yield/bin/tdy.mjs --repo <path> --log <file> --tags 'v*' --ci <file> --tokens <file> --rates <file> --since <iso> --until <iso> --format json|md|html --out <file>`. Node >=20 built-ins only, no network. Exit 0 report, 2 usage/schema, 3 no release windows. Each release reports tag/window, linked items, unlinked merges, reverts, total/repair OE USD, repair share, items per kUSD, optional revenue yield. Summary reports median yield trend, unlinked share, repair trend, and data-quality notes. Repair class: Revert/fix/hotfix subject plus revert or value commit same window, or `Repairs:` trailer.

## UI

`tools/throughput-dollar-yield/ui/index.html`, self-contained, local JSON picker/drop, yield line by release with repair share second axis, release table, no names, keyboard navigation, file:// support, color-blind-safe blue value/orange repair.

## Acceptance

Fixture linked values match golden; unlinked fixes remain unlinked. Revert and repair CI counted; without CI, OE total and repair share are null. Adding customer trailer raises only the target release by one. No author/email/actor output. Deterministic. Schema errors identify field and file. UI renders 3 points locally without console errors. Tests pass; changes confined to tool directory.

