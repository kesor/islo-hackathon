# Implementation Claim & Plan: `gate-policy-relaxation`

- **Issue:** #96 (https://github.com/kesor/islo-hackathon/issues/96)
- **Title:** [micro-tool] gate-policy-relaxation: Gate Policy Relaxation Window: did a loosened risk-tier gate leak repairs, and did it carry customer value?
- **Branch Mutex:** `tool/gate-policy-relaxation`
- **Claimed At:** 2026-12-31T13:01:57Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Gate Policy Relaxation Window: did a loosened risk-tier gate leak repairs, and did it carry customer value?

**Slug:** `gate-policy-relaxation`

## CRT nodes
R1, R3, R7, U6, E14, E11

## TOC mechanism
Uniform gate is the constraint. Loosening a tier can clear merges faster, but repairs consume the same review/CI capacity. Measure repair ratio per relaxation window against a limit fixed in policy before the window, judging flow effect rather than policy edit alone.

## Customer value link
Cleared customer value = customer-linked merges in relaxed window not repaired. Failure demand = repairs of relaxed merges. Report in change units, never per person.

## Inputs and fixtures
fixtures/events.json: as_of, policy(max_repair_ratio, repair_window_days, snapshots[] with rules/default_tier/escalate_over_lines), changes[](started_at, merged_at, gated_tier, files[], customer_ref, repair_of). Expected policy-v2-auth-relaxed: LEAKED, relaxed 7, repaired 2, linked 4, cleared 2, gate_below_policy 1. policy-v3-auth-restored: NO_RELAXED_MERGES.

## CLI contract
`node tools/gate-policy-relaxation/cli.mjs analyze --input <events.json> [--json] [--out <report.json>] [--fail-on-leak]`
Exit 0 ok, 2 usage/input, 3 if LEAKED and --fail-on-leak. No deps, Node 18+.

## HTML UI
`tools/gate-policy-relaxation/index.html`: load report JSON; verdict tiles, transition table (verdict, merged, relaxed, linked/cleared, failure demand, mature repair ratio vs limit, baseline, immature), flagged changes. No recompute; light/dark; no individuals.

## Acceptance tests
Glob ** crosses directories, * does not. Tier=max touched paths; escalate over line threshold. snapshotAt returns active snapshot/null before first. Auth relaxation expected counts above; tightening NO_RELAXED_MERGES. Flag gate below policy for size escalation and tier. Repairs link only in repair window. Immature transition IMMATURE. Reject unknown tier, empty snapshots, duplicate id clearly.

