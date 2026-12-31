# Implementation Claim & Plan: `buffer-fever-chart`

- **Issue:** #56 (https://github.com/kesor/islo-hackathon/issues/56)
- **Title:** [micro-tool] buffer-fever-chart: Constraint Buffer Fever Chart: Start-Release Penetration per Item and Customer-Outcome Realization
- **Branch Mutex:** `tool/buffer-fever-chart`
- **Claimed At:** 2026-12-31T12:27:40Z
- **Claimed By Run:** `01a2cc10-5dd0-7089-afde-785e07f6c3a1`

## Specification

# Constraint Buffer Fever Chart: Start-Release Penetration per Item and Customer-Outcome Realization

- **Slug:** `buffer-fever-chart`
- **CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism

Drum-Buffer-Rope: the review queue is the drum. Each release of new work is a rope start. Penetration = (actual release-to-review elapsed minus planned offset) / buffer. Zones: green <= 1/3, yellow 1/3 to 2/3, red > 2/3. The tool plots penetration per item over reporting windows (fever chart) and recommends holding new starts when the red share rises.

## Customer-value link

Items may carry a `changelog_ref` derived from a changelog entry naming the merged PR. The tool reports the red share among value-bearing items and how many shipped customer-visible entries per window came from red-zone items. It does not count PR volume.

## Inputs and fixtures

- Primary input: JSON array from gh/glab: `{id,released_at,reached_review_at,merged_at,shipped_at|null,changelog_ref|null}`. No author or reviewer field.
- Config: `--buffer-hours` (default p80 of reached_review_at minus released_at over the window), `--planned-offset-hours` (default 0), `--window-days` (default 14), `--zone-green` 0.333, `--zone-red` 0.667.
- Fixtures: `tools/buffer-fever-chart/fixtures/{steady-flow,batch-spiral,value-leak,empty-window}.json`.

## CLI contract

`node tools/buffer-fever-chart/bin/fever.mjs <items.json> [--buffer-hours N] [--planned-offset-hours N] [--window-days N] [--format text|json] [--html out.html]`

Exit codes: 0 report produced; 1 invalid input; 2 no items in analysis window.

JSON: `{buffer_hours,windows:[{start,end,n,green_share,yellow_share,red_share,value_red_share|null,shipped_value_from_red}],recommendation,rule,items_penetration:[{id,penetration,zone}]}`. Recommendation: `hold_starts | release_one_permit | hold_steady`; hold_starts if last two windows' red_share both >= 0.33; release_one_permit if both <= 0.10; else hold_steady.

## HTML UI

`tools/buffer-fever-chart/ui/index.html`: single self-contained HTML, inline CSS/JS/SVG, no external URLs, works via `file://`. Pure logic in `src/fever.mjs` shared with CLI. Renders fever chart, window table, recommendation badge, value-red-share line. Light/dark via `prefers-color-scheme`. Item IDs only; no author names.

## Acceptance tests

1. `node --test tools/buffer-fever-chart/test/*.test.mjs` passes with zero dependencies.
2. steady-flow: every item green, red_share 0.
3. batch-spiral: last two windows red_share >= 0.33 yields hold_starts.
4. penetration equal to buffer-hours + offset yields 1.0 (red); early items clamp to 0.
5. value-leak: value_red_share uses only items with changelog_ref.
6. Exit 1 on missing released_at; exit 2 on empty window set.
7. CLI and HTML report identical red_share for the same fixture.
8. JSON and HTML contain no author, reviewer, login, or assignee keys.
9. Same input and flags produce byte-identical JSON.
10. No fetch, XMLHttpRequest, or http/https imports in source.

## Distinction from tracked tools

Differs from #34 and #20/#26 (WIP freeze and start-permit board) by measuring per-item buffer penetration and fever trend, not which WIP to freeze. Differs from #11 by using the buffer as the control signal, not size-on-wait regression. Differs from #44 by measuring the release-to-constraint buffer, not merged-but-unshipped age.

