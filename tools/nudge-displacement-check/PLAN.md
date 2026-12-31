# Implementation Claim & Plan: `nudge-displacement-check`

- **Issue:** #196 (https://github.com/kesor/islo-hackathon/issues/196)
- **Title:** [micro-tool] nudge-displacement-check: Nudge Displacement Check
- **Branch Mutex:** `tool/nudge-displacement-check`
- **Claimed At:** 2026-12-31T22:02:53Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Nudge Displacement Check

**Slug:** `nudge-displacement-check`  
**Title:** Nudge Displacement Check: does a blocker nudge remove queue wait, or only move it to another PR in the same owner area?  
**CRT:** U1a, U1b, E2, E3, R2, U14

## Constraint mechanism and value

Review capacity is shared per CODEOWNERS area. For each nudge, net relief is the nudged PR's wait saved minus additional wait imposed on other queued PRs in the same area during the same window. Positive net is relief; near-zero or negative is queue reshuffling. Report queue-hours per area, never per person. Classify nudged PRs as customer-linked or failure-demand via label/branch convention and report net relief by class, exposing repairs accelerated at the cost of customer-linked work.

## Input, fixtures, privacy

JSONL, one GitHub/GitLab timeline object per line: `{pr, area, opened_at, review_requested_at, first_human_touch_at, approved_at, merged_at, labels, nudges:[{at, marker}]}`. Reviewer ids are input-only and must never appear in output. Fixtures: `clean-relief` (12h saved, no displaced wait, +12h); `pure-displacement` (10h saved, 10h added to PR B, net 0); `cross-area` (area X nudge delays Y, not counted); `few-nudges` (3 nudges, `insufficient_n`); `expected-report.json`. Hash identifiers with CLI-supplied salt; raw names absent from stdout, report.json, report.html.

## CLI and report

Node.js >=18, zero-dependency ESM. `node tools/nudge-displacement-check/src/cli.mjs analyze --events <file.jsonl> --window-hours <n> --min-nudges <n> [--marker <s>] [--out report.json] [--html report.html]`. Exit 0 complete; 1 input/argument error; 2 at least one area has insufficient_n (report still written).

JSON `areas[]`: `{area,nudges,nudged_wait_saved_h,displaced_wait_added_h,net_relief_h,verdict,by_class:{customer_linked:<net_relief_h>,failure_demand:<net_relief_h>}}`; verdict is `relief|displacement|neutral|insufficient_n`. `method`: window `[nudge_at,nudge_at+window_hours]`; controls are other same-area PRs awaiting first touch in the window; displacement sums `min(delay,nudged saving)` over controls; deterministic.

## HTML

`tools/nudge-displacement-check/ui/index.html`, single self-contained file, JSONL file picker, no CDN, works via file://. Per-area table (nudges, saved/displaced/net hours, verdict badge), inline SVG two-tone saved-vs-displaced bars, customer_linked/failure_demand toggle. Tooltip gives PR count and window only, never reviewer names. Verdict text plus color; keyboard-navigable table.

## Acceptance

`node --test tools/nudge-displacement-check/test/` passes; clean relief net is 12 within 1e-9; pure displacement net is 0 and never relief; cross-area displacement is 0 for other area; few-nudges reports insufficient_n and exit 2; repeated report JSON is byte-identical; fixture reviewer/author logins absent in stdout/JSON/HTML; report HTML has no http(s) references; protected repository artifacts remain unchanged.

