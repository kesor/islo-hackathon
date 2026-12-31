# Implementation Claim & Plan: `rope-pull-test`

- **Issue:** #69 (https://github.com/kesor/islo-hackathon/issues/69)
- **Title:** [micro-tool] rope-pull-test: Rope Pull Test: are new starts pulled by finished work (CONWIP rope) or pushed regardless?
- **Branch Mutex:** `tool/rope-pull-test`
- **Claimed At:** 2026-12-31T12:48:11Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Rope Pull Test

**Slug:** `rope-pull-test`  
**Title:** Rope Pull Test: are new starts pulled by finished work (CONWIP rope) or pushed regardless?  
**CRT:** R20, R21, E40, U2, U5

## TOC mechanism and value link

Compare daily starts and landings; seeded permutation tests check whether starts at t follow landings at t-k for k=1..maxLag. Pull means starts follow finished work; push means WIP grows without response. When pull holds, `rope_cap = ceil(value_landings_per_day * target_lead_days)`. Only customer-visible value landings set the rope; failure landings (reverts, hotfixes, rework) are reported separately and excluded. `value_share` is customer-visible share.

## Input and fixtures

`events.json`, schema `rope-events/1`: `{schema, window:{from,to}, events:[{stream,type:start|land,at:ISO-8601 UTC,kind:value|failure,customer_visible}]}`. Export derives starts from first commit/branch creation; land from merge time; failure kind from revert/hotfix labels; customer visibility from changelog links. Any author/assignee keys are ignored and never echoed. Fixtures: `pull-rope.json` (16 weeks, start one day after landing, pull); `push-flood.json` (16 weeks, independent starts, growing WIP, push); `mixed-failure.json` (30% failure excluded, pull, value share ~0.7); `short.json` (10 days, insufficient data).

## CLI

`node tools/rope-pull-test/rope-pull-test.mjs analyze <events.json> [--window-days 28] [--max-lag 14] [--target-lead-days 5] [--permutations 999] [--seed 42] [--format json|text|html] [--out <file>]`

Node built-ins only; no network. Insufficient data: fewer than 28 days or 20 starts. Pull: max lag correlation r >= 0.3 with Bonferroni-adjusted permutation p <= 0.05 and WIP slope <= 0/week. Push: WIP slope > 0/week and no significant lag. Otherwise mixed. JSON fields: verdict, `xcorr[{lag,r,p_adj}]`, `wip{current,mean,slope_per_week}`, `littles{landings_per_day_value,avg_wip,lead_time_days}`, rope_cap, value_share, failure_landings_excluded, seed. Exit 0 pull/mixed/insufficient; 1 push; 2 usage/input error. Mulberry32 seeded PRNG assures determinism.

## HTML

Self-contained file input or pasted JSON, no external scripts. Inline SVG panels for starts/value landings, WIP and dashed rope cap, lag correlation with 0.3 line. Show verdict rule, numeric aria labels and keyboard access; no individual labels.

## Acceptance criteria

- Pull fixture: pull, strongest lag 1, exit 0. Push fixture: push, exit 1, positive WIP slope. Short fixture: insufficient-data and no rope cap.
- Mixed fixture excludes failure landings and value share is 0.6–0.8. Hand fixture cap equals ceiling formula.
- Same seed yields byte-identical JSON; author/assignee input does not echo keys/values.
- Malformed schema/format exits 2; no network or non-built-in imports; CLI check and tests pass; HTML has no external origin.

