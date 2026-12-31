# Implementation Claim & Plan: `merge-wave-pacer`

- **Issue:** #102 (https://github.com/kesor/islo-hackathon/issues/102)
- **Title:** [micro-tool] merge-wave-pacer: Merge Wave Pacer: Arrival Burstiness and Rope Ceiling at the Review Constraint
- **Branch Mutex:** `tool/merge-wave-pacer`
- **Claimed At:** 2026-12-31T13:08:43Z
- **Claimed By Run:** `01a2cc37-36c6-7058-b3d2-a0e21facd3ab`

## Specification

# Merge Wave Pacer: Arrival Burstiness and Rope Ceiling at the Review Constraint

**Slug:** `merge-wave-pacer`  
**CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism and customer value
Measure repository-level burstiness of ready-for-review arrivals and merged lines per fixed window. Waves are top-decile arrival windows or windows whose merged lines exceed rolling median by a set factor. Report index of dispersion, wave share of merged lines, and verdict (`smooth`, `wave`, `rework-wave`, `insufficient-data`). For wave, recommend a start-permit rope ceiling equal to median smooth-window arrivals; do not choose WIP freeze candidates. Split customer-linked merges (configurable title/branch regex) and failure-demand merges (fix/revert/hotfix/rework markers); failure-dominated waves are `rework-wave`.

## Inputs and fixtures
JSON PR events `{id,branch,title,opened_at,ready_at,merged_at,lines_changed,author_hash}`. Hash is used only to drop duplicate events and never reported. Optional git-log fallback supplies merge timestamps, sets ready time to opened time, and marks `degraded_inputs:true`. Fixtures: `smooth-repo.json`, `wave-repo.json`, `rework-wave-repo.json`, `sparse-repo.json`, `malformed.json` under `tools/merge-wave-pacer/fixtures/`.

## CLI and output
`node tools/merge-wave-pacer/bin/merge-wave-pacer.mjs --events <path.json> [--window days|weeks] [--wave-threshold <number>] [--customer-pattern <regex>] [--failure-pattern <regex>] [--format text|json|html] [--out <path>]`

Default window weeks, threshold 2.0, format text. Exit 0 report; 1 input/parse error; 2 wave verdict with rope ceiling emitted. JSON includes windows `{start,arrivals,merged_lines,wave,customer_lines,failure_lines}`, dispersion variance/mean, wave line share, customer share wave vs smooth (number or null), verdict, integer/null rope ceiling, and degraded-input flag. No author identifiers, per-person aggregates or rankings; deterministic for identical inputs.

## UI
`tools/merge-wave-pacer/ui/index.html`: self-contained, no external scripts, file:// compatible; JSON picker/drop; no network. Bar chart of merged lines per window with wave shading and rope-ceiling line; verdict card with dispersion, wave line share, customer-share split; wave-window table with customer/failure line counts. Keyboard controls, chart text alternatives, respects `prefers-color-scheme`.

## Acceptance
- Node tests pass; smooth fixture => smooth/null rope; wave fixture => wave and rope ceiling equals median smooth-window arrivals; rework fixture => rework-wave.
- Sparse fixture => insufficient-data/exit 0. Malformed input exits 1 and names row indices.
- JSON contains no key matching author/login/name at any depth; identical inputs produce byte-identical JSON.
- Git fallback sets degraded flag. UI renders all views from wave fixture without console errors.

