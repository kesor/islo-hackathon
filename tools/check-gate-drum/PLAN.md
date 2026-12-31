# Implementation Claim & Plan: `check-gate-drum`

- **Issue:** #261 (https://github.com/kesor/islo-hackathon/issues/261)
- **Title:** [micro-tool] check-gate-drum: Check Gate Drum
- **Branch Mutex:** `tool/check-gate-drum`
- **Claimed At:** 2026-12-31T22:45:44Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Check Gate Drum

Slug: `check-gate-drum`  
CRT: C20, E10, E11, U1

## Purpose and mechanism

Treat each codified check as a resource at automated verification. For each PR head SHA, derive red intervals from CI. Attribute sole-blocker time only when one rule fails; report overlapping failures separately with no double count. Largest sole-blocker share is the drum. Report buffer consumption (red hours beyond median rerun time), rope (agent-authored PR start rate the drum can absorb), and blocked time split by whether rule maps to a correction id. Cross-reference customer/changelog-linked PRs to show delayed customer-value hours by drum rule, not PR counts.

## Inputs and CLI

CI: `{run_id,rule_id,pr_number,head_sha,status,started_at,finished_at}`. PRs: `{pr_number,head_sha,opened_at,merged_at|null,closed_at|null,changelog_linked,author_fields_stripped:true}`; author fields dropped on load. Optional rules map: `{rule_id:{correction_ids:[...]}}`. Fixtures include sample expected drum/blocker/codified share and empty, overlap, missing rule, never merged, rerun-success cases.

`node tools/check-gate-drum/bin/check-gate-drum.mjs --ci <file> --prs <file> [--rules <file>] [--window-days N] [--now ISO8601] [--format json|md] [--html <out>]`

Node >=20 stdlib. No wall clock; `--now` required for window filter. JSON deterministic keys: drum, rules sorted by sole-blocker hours then rule id, buffer, rope, customer_delay_hours_by_rule, unlinked_share, warnings. Exit 0 including empty input (null drum + warning); 2 malformed input or unknown PR reference.

## UI and acceptance

Standalone inline HTML, no external resources: accepts report or inputs; SVG sole-blocker chart with drum highlighted, table with blocked/codified share, buffer gauge; accessible controls/table and no personal labels. Sample matches expected within 1e-9; overlaps count only overlap, no sole time; rerun success closes red interval; open PR intervals close at closed_at/now and flagged; no identity keys even when present in source; missing rule id exits 2 naming run; empty input null+warning; deterministic; no HTTP URL; customer delay only for `changelog_linked=true`.

