# Implementation Claim & Plan: `gate-rubber-stamp-audit`

- **Issue:** #45 (https://github.com/kesor/islo-hackathon/issues/45)
- **Title:** [micro-tool] gate-rubber-stamp-audit: Gate Rubber-Stamp Audit: Does Each Risk Tier's Approval Do Any Review Work?
- **Branch Mutex:** `tool/gate-rubber-stamp-audit`
- **Claimed At:** 2026-12-31T12:20:16Z
- **Claimed By Run:** `01a2cc0a-f9fb-71f1-9fc2-7c33b91b6b60`

## Specification

# Gate Rubber-Stamp Audit: Does Each Risk Tier's Approval Do Any Review Work?

- **Slug:** `gate-rubber-stamp-audit`
- **CRT:** R1, R3, R7, U6, U1, U15, E14, E11.
- **TOC mechanism:** The uniform approval gate consumes constraint capacity. Measure approval effort per risk tier from machine-readable review events; classify `CONTROL_WORKING`, `RUBBER_STAMP`, or `INSUFFICIENT_EVIDENCE`. A rubber-stamp tier consumes queue time without catching defects (U6).
- **Customer value:** Gate time on rubber-stamp tiers delays customer-bound value without defect detection. Report reverts/hotfixes within 14 days as failure demand per tier.

## Inputs

Primary: PR export JSONL (`id`, `opened_at`, `merged_at`, `author_team`, `changed_lines`, `files`, `risk_tier`); review events JSONL (`request_at`, `first_human_action_at`, `approval_at`, `change_request_count`, `comment_count`, `review_round`, `reviewer_team`); post-merge revert/hotfix references with source PR id. Optional gate-stratifier sampling records are cross-check only. Fixtures: `tier_working.jsonl` → CONTROL_WORKING; `tier_stamp.jsonl` → RUBBER_STAMP; `tier_thin.jsonl` (12 PRs) → INSUFFICIENT_EVIDENCE; `escape_link.jsonl` reports escapes, not CONTROL_WORKING.

## CLI and rules

`node tools/gate-rubber-stamp-audit/cli.mjs --prs <file> --reviews <file> [--postmerge <file>] [--tiers <file>] [--sampling <file>] [--min-n 30] [--stamp-seconds 60] [--stamp-share 0.8] [--format json|md|html] [--out <path>]`

Exit 0 no RUBBER_STAMP tier; 2 at least one RUBBER_STAMP tier; 1 input/schema error. Zero dependencies (Node stdlib, node --test), deterministic byte-identical output. Effort per tier = median(approval_at - first_human_action_at) per 100 changed lines. Stamp share = approvals with latency <= stamp-seconds and zero comments and zero change requests / approvals. Verdict: `INSUFFICIENT_EVIDENCE` if N < min-n; `RUBBER_STAMP` if N >= min-n, stamp_share >= threshold, and no escapes indicating failure; otherwise `CONTROL_WORKING`.

## HTML UI

Single self-contained HTML, no external scripts, works via file://. Show tier table with stamp share, change-request rate, escapes and verdict; stamp-share bar against threshold; verdict rule legend. Tiers/teams only, no person identifiers rendered or sortable. Arrow keys move rows; Enter expands verdict rule.

## Acceptance tests

- Working fixture gives CONTROL_WORKING with rates; stamp fixture gives RUBBER_STAMP/exit 2; thin fixture gives INSUFFICIENT_EVIDENCE.
- Escape link preserves escape count in report.
- No reviewer/author identifiers in JSON, Markdown, or HTML; repeated output byte-identical; thresholds echoed.
- Malformed rows rejected with exit 1 and row number; HTML has no external script or HTTP(S) URLs.

## Non-duplication

Does not tier PRs (#22/#25), sample (#22), compare merged trees (#10), or classify bounce causes (#8). Unique output: per-tier stamp-share verdict over approval effort and escapes.

