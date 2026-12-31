# Implementation Claim & Plan: `source-artifact-pairing`

- **Issue:** #176 (https://github.com/kesor/islo-hackathon/issues/176)
- **Title:** [micro-tool] source-artifact-pairing: Source–Artifact Pairing Gate
- **Branch Mutex:** `tool/source-artifact-pairing`
- **Claimed At:** 2026-12-31T21:52:24Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# [micro-tool] source-artifact-pairing: Source–Artifact Pairing Gate

# Source–Artifact Pairing Gate

**Slug:** `source-artifact-pairing`  
**CRT nodes:** E15, U13, E7, E8

## TOC mechanism and customer value
A pre-review gate at the review constraint flags a change that edits a derived artifact without its declared source, or the reverse, before reviewer capacity is spent reading generated text. Replay measures whether unpaired changes return as repair work and reports rolled first-pass yield of the pairing step. Repair units are failure demand consuming review and CI capacity; value units are non-repair merges. Report the share of value units that survived without repair.

## Inputs and fixtures
Use git log (subject, date, file list; authors are not read) or a units JSON array, plus `rules.json` with artifact/source glob pairs. Fixtures: `fixtures/history.json` (30 units) and `fixtures/rules.json`.

## CLI
`check --rules R (--files F | --git REPO --base REF [--head HEAD]) [--strict]`: exit 0 if paired, 1 if unpaired with `--strict`, 2 for usage error.

`replay --rules R (--history J | --git REPO [--since D]) [--horizon-days 30] [--min-n 10] [--repair-pattern RE] [--out report.json]`.

## HTML UI
`index.html` loads a replay report from a file input; shows yield, repair share, orphan files, unpaired vs paired repaired counts with 95% Wilson intervals, verdict, per-rule and per-change tables. Render with `textContent` only.

## Acceptance criteria
- Correct glob semantics for `**`, `*`, `?`, and escaped literals.
- Correct orphan and stale classification per rule.
- Paired and irrelevant changes produce no violations.
- Reject duplicate rule IDs and empty sources.
- Count repair only when it re-touches a file the change touched, inside the horizon.
- Fixture replay pinned counts: 22 value, 11 paired, 11 unpaired, 8 repair, yield 0.5455.
- Verdict is insufficient-sample below `min-n`; clear separation yields `unpaired-changes-return-as-repairs`.
- Check CLI exit codes work with and without `--strict`.
- Git round trip reads history and diff from a real repository.

## Overlap check
Distinct from #42 co-change-sentinel (source companions), #19 and #32 full-kit gates, #55 intent-diff-gap, #145 review-reading-budget, #101 kit-claim-resolver, and #83 defect-origin-chain.

