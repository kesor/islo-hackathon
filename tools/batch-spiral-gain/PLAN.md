# Implementation Claim & Plan: `batch-spiral-gain`

- **Issue:** #258 (https://github.com/kesor/islo-hackathon/issues/258)
- **Title:** [micro-tool] batch-spiral-gain: Batch Spiral Gain
- **Branch Mutex:** `tool/batch-spiral-gain`
- **Claimed At:** 2026-12-31T22:45:26Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Batch Spiral Gain

Slug: `batch-spiral-gain`  
CRT: U2, U5, R20, R21, E40

## Purpose and mechanism

Model the team-level feedback loop: weekly median T1 review wait drives next-week median batch size (lines per change), and batch size drives later wait. Loop gain is the product of two log-log OLS elasticities on weekly cohorts. Gain above zero with permutation p below 0.05 is `reinforcing`; other verdicts are `damped`, `no_evidence`, or `insufficient_history`. Report customer-linked merged lines and share by batch band, including customer-linked output held back in reinforcing versus damped weeks.

## Input, fixtures, CLI

JSON array records: `id`, `opened_at`, `merged_at`, `first_review_at` (nullable), `lines_changed`, `customer_ref` (nullable), derived from gh/glab exports. No author/login/reviewer data. Fixed-seed generator, no network. Fixtures: `spiral-reinforcing.json` (26 weeks, seeded positive loop), `independent-flat.json` (26 weeks), `damped.json` (26 weeks), `short-history.json` (5), `empty.json`.

`node tools/batch-spiral-gain/bin/batch-spiral-gain.mjs --input <file> [--window iso-week|calendar-month] [--min-weeks 8] [--permutations 2000] [--seed 42] [--bands 50,240] [--json <path>] [--html <path>]`

Exit 0 report; 2 unreadable/schema-invalid input; 3 insufficient history (report still written). Report keys: verdict, loop_gain, both elasticities, p_value, weeks, weekly_series, band_summary, notes. No author/login/reviewer/developer/person keys.

## UI and acceptance

Self-contained HTML: keyboard-first (1/2/3 switches weekly series, bands, notes), weekly chart plus regression fit, text verdict and p-value, band table (changes, median T1, linked share and linked lines/week), SVG loop diagram with elasticities/gain; 44px minimum targets, light/dark contrast. Embedded report JSON; no dependencies.

Tests: seeded reinforcing fixture has gain>0/p<.05; independent no_evidence/p>=.05; damped verdict; short history exits 3 without loop_gain; empty exits 2; deterministic output; recursive forbidden-key check; no external URLs; band shares sum to 1 within 1e-9; writes only requested outputs; boxes editor files unchanged. Overlaps #146/#162 conceptually; unique focus is feedback direction and gain. If #146 is a loop-gain tool, merge rather than build.

