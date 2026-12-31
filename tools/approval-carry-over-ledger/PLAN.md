# Implementation Claim & Plan: `approval-carry-over-ledger`

- **Issue:** #233 (https://github.com/kesor/islo-hackathon/issues/233)
- **Title:** [micro-tool] approval-carry-over-ledger: Approval Carry-Over Ledger: which post-approval changes keep the approval, which need a re-review, and how much review capacity rebase churn burns by risk tier
- **Branch Mutex:** `tool/approval-carry-over-ledger`
- **Claimed At:** 2026-12-31T22:28:53Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# Approval Carry-Over Ledger: which post-approval changes keep the approval, which need a re-review, and how much review capacity rebase churn burns by risk tier

- **Slug:** `approval-carry-over-ledger`
- **CRT nodes:** E14, E11, R3, R7, U6, U8

## TOC mechanism
Post-approval rebases and hand-resolved conflicts are a hidden second queue at review. Classify each post-approval diff delta by canonical hunk hash equivalence (patch-id-like, whitespace-flagged). Patch-equivalent deltas carry approval; only non-equivalent hunks need review. Report avoidable review-hours per tier so capacity goes to new value-bearing hunks. Measurement only; never change approvals.

## Customer value link
Re-reading rebased code is failure demand delaying customer-linked changes. Report carried-approval share beside customer-linked share in the same merge window to show whether freed capacity reaches customer-facing releases.

## Inputs and fixtures
Forge-export JSON array of merged PR records: `pr_id`, `tier`, approvals (`at`, `head_sha`, `reviewer_key` opaque hash only), `approved_diff`, `merged_diff`, `merged_at`, `linked_customer_outcome`. Fixtures: clean merge, pure rebase, whitespace rebase, hand-resolved conflict, full rewrite, no approval, tier mix. JSON export only; no forge calls.

## CLI contract
`node tools/approval-carry-over-ledger/cli.mjs --events <file.json> [--window-days N] [--format json|md]`

Exit 0 success, 2 invalid schema with offending `pr_id` on stderr. Per-PR output: `pr_id`, tier, carry status (`clean|carried|partial-carry|re-review-full|unapproved`), delta/carried/re-review lines, hunks needing review. Per-tier: tier, carried share, avoidable review lines, customer-linked share. Window: from/to/PR count. Canonical hunk strips `@@` and index lines, drops context, sorts +/- lines, hashes. Whitespace-only deltas are carried and marked `whitespace_only`. Clean means approved and merged hashes match. Carried means every merged hunk maps to approved hunk; partial lists unmatched only; full re-review means no mapping or delta exceeds 50% of merged lines. Never emit reviewer names; opaque keys only.

## HTML UI
Single self-contained `tools/approval-carry-over-ledger/index.html`, offline/file input or drag-and-drop. Tier stacked bar by status; PR scatter of delta versus avoidable review lines; unmatched hunks table for partial carry, no reviewer names. Keyboard-navigable table; pattern fill plus color for statuses.

## Acceptance tests
- Pure rebase is carried with zero re-review lines.
- Hand-resolved conflict has exactly one unmatched hunk and is partial carry.
- Whitespace-only fixture is carried with `whitespace_only=true`; runs repeat identically.
- Full rewrite is `re-review-full`.
- Output contains no reviewer name.
- Per-tier avoidable review lines sum to per-PR totals.
- Invalid schema exits 2 and names `pr_id`.
- Clean merge is clean with zero delta lines.
- Tool does not modify inputs or touch protected root artifacts.

