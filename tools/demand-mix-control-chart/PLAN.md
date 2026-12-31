# Implementation Claim & Plan: `demand-mix-control-chart`

- **Issue:** #103 (https://github.com/kesor/islo-hackathon/issues/103)
- **Title:** [micro-tool] demand-mix-control-chart: Demand Mix Control Chart: did the failure-demand share of merged work shift after a pre-registered change, or is it noise?
- **Branch Mutex:** `tool/demand-mix-control-chart`
- **Claimed At:** 2026-12-31T13:08:48Z
- **Claimed By Run:** `01a2cc37-36c6-7058-b3d2-a0e21facd3ab`

## Specification

# Demand Mix Control Chart: did the failure-demand share of merged work shift after a pre-registered change, or is it noise?

**Slug:** `demand-mix-control-chart`  
**CRT nodes:** C19, U15, R13, E50, E51

## Mechanism and value
Split merged commits into failure demand (reverts and fix-prefixed repair work) and value demand; bin by ISO week. Freeze p-chart limits on baseline weeks before a pre-registered change date, test post-change weeks against frozen limits and an eight-week run rule. An unstable baseline blocks attribution. Value commits with a `Customer-Outcome` trailer are customer-linked; report unlinked share of value commits. Trailer does not change demand class.

## Inputs and CLI
Input from `git log --no-merges` of local repo (optional `--since`) or history JSON array `{sha,date,subject,body}`. Seeded deterministic fixture generator `fixtures/generate.mjs`; fixtures `shift-after-check.json` (shift, change 2026-04-27), `stable-noise.json` (no shift, same change), `thin-baseline.json` (insufficient baseline, change 2026-01-26).

`node tools/demand-mix-control-chart/mix-chart.mjs (--git <dir> [--since <date>] | --history <file.json>) --change YYYY-MM-DD [--json] [--html <file>]`. Exit 0 for completed analysis; 2 for bad args/date/missing change. Default stdout: `<verdict>: <reasons>`; `--json` prints full JSON. Verdicts: `insufficient_baseline`, `baseline_unstable`, `too_early`, `shift_detected`, `no_detectable_shift`.

## HTML and privacy
Standalone HTML with inline SVG written by `--html`; show verdict/reasons, weekly failure-share line, frozen dashed UCL/LCL, change-week marker, red out-of-limit points with week/share/count tooltips, baseline failure share and unlinked value share footer. Weekly aggregates only; no author or SHA display.

## Acceptance
- Revert subject, “This reverts commit” body, and `fix(...)` subject are failure; “prefix fix later” is value.
- `Customer-Outcome` sets outcomeLinked without changing class. `2026-01-04` maps to week `2025-12-29`; timezone offsets convert to UTC.
- Given fixtures return expected verdicts; 2026-12-21 change on shift fixture => too_early; all-failure baseline => baseline_unstable.
- Missing change throws. HTML includes `Verdict: shift_detected` and no author text.

