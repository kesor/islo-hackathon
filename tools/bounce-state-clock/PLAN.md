# Implementation Claim & Plan: `bounce-state-clock`

- **Issue:** #113 (https://github.com/kesor/islo-hackathon/issues/113)
- **Title:** [micro-tool] bounce-state-clock: Bounce State Clock: which side of the review ping-pong holds the PR (author fix queue vs reviewer re-review queue), aggregated without naming people
- **Branch Mutex:** `tool/bounce-state-clock`
- **Claimed At:** 2026-12-31T14:01:13Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Bounce State Clock: which side of the review ping-pong holds the PR (author fix queue vs reviewer re-review queue), aggregated without naming people

**CRT nodes:** U1a, U1b, E2, E3, U13, R2, U14

## Mechanism and customer value
Model the review loop from machine-readable PR timelines as AWAITING_FIRST_TOUCH (T1), AWAITING_AUTHOR (changes requested, no new head commit), AWAITING_REVIEWER (new head commit or re-request, no human verdict), DRAFT (paused), and APPROVED_IDLE (excluded; owned by #54). Report per-state dwell, bounce rounds, and loop-time share by side; the dominant side identifies the constraint and policy lever. Little's Law per state: WIP = throughput × cycle time. Optional customer keys come from branch, title, or timeline reference. Show customer-linked loop-days by state and separate failure-demand fix-up pushes without new customer scope.

## Inputs and CLI
Timeline JSON array: `{id, opened_at, draft_intervals, customer_key|null, events:[{at,type,side,head_sha?}]}`. Adapter derives side; configurable bot logins excluded, and identities never emitted. Fixtures: clean-single-round, three-round-author-bound, reviewer-bound, draft-paused, bot-only-reviews, force-push-same-tree, open-loop-censored.

`node tools/bounce-state-clock/bin/bounce-state-clock.mjs --input <timelines.json> --window-start <ISO> --window-end <ISO> [--format text|json] [--html <out.html>]`. Exit 0 report; 2 invalid schema; 3 empty window. JSON keys: window, pr_count, loops_closed, loops_open_censored, dwell_days_by_state, share_of_loop_time_by_side, dominant_side, bounce_rounds_histogram, little_law, customer_linked, recommendation_text. Pure and deterministic.

## UI and privacy
Self-contained `ui/index.html`, no network/build. Dominant-side banner, weekly stacked state bars, bounce histogram, Little's Law table, customer-linked strip. Keyboard 1/2/3 toggles states, j/k weeks, f customer view. Printed labels, no per-person tooltips. No logins or author breakdowns in output.

## Acceptance
- Clean single round has zero AWAITING_AUTHOR dwell; three-round author fixture has author dominant and histogram `3` = 1; reviewer fixture is reviewer dominant.
- Draft intervals add zero dwell; bot-only reviews add no bot dwell and output excludes input login strings.
- Same-tree force push does not add a bounce; open loops are censored and excluded from cycle days.
- Little's Law identity holds within 1e-9; repeated output is byte-identical; unknown event exits 2 naming field.
- HTML has no HTTP(S) URLs and renders embedded fixture verdict without JS errors; changes only under `tools/bounce-state-clock/`.

**Overlap:** distinct from #2/#18/#35 (T1/T2), #100 (bot-masked first touch), #80 (dependency wait), #11 (batch growth), #54 (approval dwell), #93 (within-window rework), #41 (routing), #67 (nudge ceiling). Novel unit is side-attributed bounce-state clock across the loop.

