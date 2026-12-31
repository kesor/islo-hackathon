# Implementation Claim & Plan: `wip-knee-backtest`

- **Issue:** #43 (https://github.com/kesor/islo-hackathon/issues/43)
- **Title:** [micro-tool] wip-knee-backtest: WIP Knee Backtest: empirical CONWIP cap from merged-PR history, with value-throughput knee and starts-to-hold count
- **Branch Mutex:** `tool/wip-knee-backtest`
- **Claimed At:** 2026-12-31T12:20:05Z
- **Claimed By Run:** `01a2cc0a-b1a7-76b0-923b-ba2bb1625df3`

## Specification

# WIP Knee Backtest: empirical CONWIP cap from merged-PR history, with value-throughput knee and starts-to-hold count

- **Slug:** `wip-knee-backtest`
- **CRT:** R20, R21, E40, U15.
- **TOC mechanism:** Derive an empirical rope/WIP cap. Treat review queue as drum and observed value merges/week as constraint capacity. Plot weekly average WIP against value merges/week. Knee is the lowest WIP band whose mean value throughput reaches 90% of peak, using bands with at least three supporting weeks. Set cap to that WIP; `starts_to_hold = max(0, current open WIP - cap)`.
- **Customer value:** Count value merges/week excluding failure-demand patterns; report failure merges separately. Lead time is mean open-to-merge days per week.

## Inputs and fixtures

JSON array: `{number,title,createdAt,mergedAt,closedAt,isDraft}` from gh/glab export. Author-like keys are dropped on load and never output. Fixtures: `steady-flow.json` expects cap 6 and zero past-knee weeks; `overload.json` cap 7 and positive past-knee weeks; `too-few-weeks.json` insufficient-evidence, exit 2; `rework-heavy.json` failure merges separate from value merges; `with-authors.json` output identical to steady-flow and no author strings. Weeks are Monday-Sunday UTC; WIP is mean daily open count sampled at 00:00 UTC; closed-unmerged items count toward WIP only.

## CLI contract

`node tools/wip-knee-backtest/src/cli.mjs --input <pr-export.json> [--as-of ISO] [--min-weeks 3] [--threshold 0.9] [--failure-pattern regex] [--format text|json] [--html out.html]`

Node standard library only. Layout: `tools/wip-knee-backtest/{README.md,src/*.mjs,fixtures/*.json,test/*.test.mjs}`. Exit: 0 cap computed; 1 invalid input; 2 insufficient evidence. Must not touch `boxes/`, `index.html`, or `GUIDE.html`.

## HTML UI

Single self-contained file, file:// capable, no external scripts/styles. Inline SVG scatter of WIP vs value merges/week with dashed labelled cap; band table with past-knee flag; stat tiles for current WIP, cap, starts to hold, past-knee weeks, failure share. Color is not the only signal (dashed line, hollow past-knee markers). No per-author filter, sort, or label.

## Acceptance tests

- Steady flow cap 6/past-knee 0; overload cap in [6,8]/past-knee >=3.
- Too few weeks exits 2 with no cap. Failure merges are excluded from value merges; changing failure pattern changes cap.
- Author fixture output is byte-identical to steady-flow and contains no author strings.
- Sunday 23:59 UTC merge stays in its Monday-start week; Monday 00:00 starts the next. Item created Monday 12:00 and merged Wednesday 09:00 is open at Monday, Tuesday, Wednesday 00:00 samples. Closed-unmerged items add only to WIP.
- `mergedAt < createdAt` exits 1 naming item number.
- HTML contains no `script src`, HTTP(S) URLs, or author-like keys.

