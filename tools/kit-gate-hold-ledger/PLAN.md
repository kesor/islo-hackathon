# Implementation Claim & Plan: `kit-gate-hold-ledger`

- **Issue:** #68 (https://github.com/kesor/islo-hackathon/issues/68)
- **Title:** [micro-tool] kit-gate-hold-ledger: Pre-Review Gate Two-Sided Ledger: Bounces Prevented vs Clean Work Held
- **Branch Mutex:** `tool/kit-gate-hold-ledger`
- **Claimed At:** 2026-12-31T12:48:05Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Pre-Review Gate Two-Sided Ledger

**Slug:** `kit-gate-hold-ledger`  
**Title:** Pre-Review Gate Two-Sided Ledger: Bounces Prevented vs Clean Work Held  
**CRT:** E15, U13, E7, E8, U1, U15

## TOC mechanism and value link

Review is the constraint. Replay a proposed full-kit pre-review gate on merged-PR history and compare reviewer hours saved by preventing kit-addressable bounce rounds with added queue time for clean PRs held by the gate. Report both sides and rolled throughput yield (RTY), per repo and period. Reviewer time freed for customer/release-linked merges is separated from failure-demand time. Suppress cells below the minimum size. No people scoring.

## Inputs and fixtures

Input is a user-exported JSON array from host API (`gh api`/`glab api`); tool has no network. Fields: `id`, `repo`, `opened_at`, `first_ready_at`, `merged_at`, `kit_at_open`, `rounds`, `linked_customer_item`, `paths_touched`, `author_hash`. Kit fields: `declared_intent`, `test_delta_present`, `verification_artifact_fresh`, `blast_radius_covers_paths`. Each round has ISO `at`, verdict `approve|change_requested`, and reason codes `missing_intent|no_test_delta|stale_verification|unlisted_path|other`. Derive kit status from PR body, diff test paths, CI check timestamps and CODEOWNERS/path map; no manual filing. Rule JSON: `{required: [kit fields], reviewer_minutes_per_round: number, clean_hold_minutes_cap: number}`. Fixtures: `history-small.json` (40 mixed); `history-no-bounces.json`; `history-all-held.json`.

## CLI and outputs

`node tools/kit-gate-hold-ledger/bin/kit-gate-hold-ledger.mjs --history <file> --rule <file> [--period-start YYYY-MM-DD --period-end YYYY-MM-DD] [--min-cell 5] [--format text|json|html]`

Exit 0 ledger computed (ENABLE or TIGHTEN); 1 invalid input; 2 REJECT (negative net constraint effect or clean-held ceiling breach). Outputs: `bounces_prevented`, `reviewer_hours_saved`, `clean_prs_held`, `clean_hold_hours_added`, `net_reviewer_hours`, `rty_before`, `rty_after`, `value_hours_freed`, `failure_hours_freed`, `verdict`. Enable when net hours > 0, clean-held share <= 0.20, and RTY improves. Reject when net <= 0 or clean-held share > 0.40; otherwise tighten. Rule thresholds are pre-committed. Never emit `author_hash`; groups under `min-cell` become `<suppressed>`. Node standard library only.

## HTML

`tools/kit-gate-hold-ledger/index.html`: self-contained browser processing, drag/drop or picker. Two-column ledger (bounces/hours saved; clean PRs/hold hours), net bar, RTY before/after, verdict and crossed threshold. Text plus icon, table fallback, keyboard input, aggregate rows only.

## Acceptance criteria

- Complete kit, zero change requests contributes zero bounces and hold hours.
- Missing test delta with one matching `no_test_delta` round prevents one bounce and saves configured round minutes.
- Rule-held PR with no kit-addressable reason is clean-held; its added delay is capped.
- `other` never counts as prevented. No-bounce fixture has RTY 1.0 both sides and net 0 (TIGHTEN, exit 0); any hold makes net negative/REJECT (exit 2). All-held fixture rejects above 40%.
- No author hashes or undersized groups leak; identical inputs/rules yield byte-identical JSON.

