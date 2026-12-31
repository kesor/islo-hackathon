# Implementation Claim & Plan: `gate-load-ledger`

- **Issue:** #193 (https://github.com/kesor/islo-hackathon/issues/193)
- **Title:** [micro-tool] gate-load-ledger: Gate Load Ledger: where the human approval constraint's hours go, by blast-radius tier
- **Branch Mutex:** `tool/gate-load-ledger`
- **Claimed At:** 2026-12-31T21:52:41Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# Gate Load Ledger

**Slug:** `gate-load-ledger`  
**CRT nodes:** R1, R3, R7, U6, E14, E11

## Purpose and TOC mechanism

Treat human approval as the constraint. Measure what share of request-to-approval gate hours goes to each blast-radius tier, against each tier's share of changes and repair leakage. Show whether uniform gating spends constraint time where risk and customer value are, to guide subordination such as sampled low-tier gates while retaining high-tier review.

## Customer value

Report gate-hour share on customer-linked changes per tier, tying constraint time to customer-visible value rather than PR volume.

## Inputs and fixtures

`tools/gate-load-ledger/fixtures/changes.jsonl` (10 merged changes including ungated auto-merge, repair link, identity fields to drop) and `fixtures/tier-policy.json` (tiers, path-prefix rules, thresholds). Source can be glab/GitHub API export; no manual filing.

## CLI

`node tools/gate-load-ledger/gate-load-ledger.mjs --changes <jsonl> --policy <json> [--repair-window-days N] [--json]`. Default text table; JSON schema `gate-load-ledger/v1` with totals, tiers, verdicts. Exit 0 success, 2 usage; malformed rows include line number. Drop author/reviewer/approver/assignee/login fields and count dropped identity fields. Missing id, merged_at, paths[] is invalid. Ungated changes (approved_at null) have zero gate hours. Repairs count only within configured repair window. Longest matching path prefix wins; max matching tier, default when none.

## UI

`tools/gate-load-ledger/index.html`, standalone/offline; JSON report file input; per-tier table with gate-hour share bars, load ratio, customer share, repair rate, verdict callouts; no identities; dark mode by preference.

## Acceptance

Fixture totals: 10 changes; low tier 4 changes, 21 gate hours, repair rate 0.3333; high tier 3 changes, 60 hours, 0.5 repair rate. `low-tier-leaks-repairs` fires above policy ceiling. No fixture names in output. CLI text and JSON emit schema. Seven dependency-free tests pass.

