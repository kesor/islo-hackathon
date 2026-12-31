# Hollow Approval Ledger: share of merged changes approved without review engagement, by blast-radius tier

## CRT nodes
U6 (rubber-stamp approval), R1/R3/R7 (uniform gate conflict), C13/E3 (approval without reading), E14→E11 context via tier denominators

## TOC mechanism
The review constraint is consumed by approvals that produce no inspection. A hollow approval is a gate that passes without gating: it spends constraint time and still lets change through. The ledger makes the hollow share visible per tier so the uniform gate can be re-pointed: a low-tier fast lane is safe only if its approvals are engaged. It does not rank people; it marks which tier's gate is a broken device.

## Customer value link
Each merged change is tagged with `outcome_id` when it serves a customer request. The ledger reports how much hollow-approved change carries an outcome versus none, and how often hollow-approved change is reworked within 30 days (failure demand). Throughput is merged, customer-linked, not reworked; hollow approval without outcome is inventory with a green check.

## Inputs and fixtures
JSON export `prs[]`: `id,tier,diff_lines,review_requested_at,approvals[{at}],inline_comments,merged_at,outcome_id,reworked_within_30d`; no reviewer identities. Fixture `tools/hollow-approval-ledger/fixtures/merged-prs.json` (7 synthetic PRs, 3 tiers, one unapproved). Thresholds: base 60 seconds, per-line 3 seconds (tunable).

## CLI contract
`node tools/hollow-approval-ledger/hollow.mjs <export.json> [--base-s N] [--per-line-s N] [--json]`. Exit 0 ok, 2 usage. Stdout per-tier table: merged, approved, hollow, hollow%, hollow_lines%, rework_of_hollow%; overall hollow rate. JSON `{options,tiers[],overall_hollow_rate_pct}`.

## HTML UI
Specified, not built: single self-contained page, file picker/drag-drop JSON; tier bars (hollow% and hollow_lines%); base/per-line threshold sliders recompute live; PR table filtered to hollow approvals, sorted by diff lines descending. PR/tier level only, no reviewer names; color-blind-safe palette.

## Acceptance tests
Fixture counts: low 2/2 hollow, standard 1/2, high 1/2; unapproved merged PR counts merged but not approved; zero thresholds yield overall hollow rate 0; no reviewer identifier in output; `node --test` has 7 tests.
