# Implementation Claim & Plan: `tier-mix-dilution-ledger`

- **Issue:** #200 (https://github.com/kesor/islo-hackathon/issues/200)
- **Title:** [micro-tool] tier-mix-dilution-ledger: Tier Mix Dilution Ledger
- **Branch Mutex:** `tool/tier-mix-dilution-ledger`
- **Claimed At:** 2026-12-31T22:03:16Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Tier Mix Dilution Ledger

**Slug:** `tier-mix-dilution-ledger`  
**Title:** Tier Mix Dilution Ledger: how much human-gate reading in mixed PRs lands on hunks the risk-tier rules would not send to a human  
**CRT:** R1, R3, R7, U6, E2

## Mechanism and value

Human approval is the constraint. Highest-tier-wins sends every line in a mixed low/standard/high PR through the gate. Dilution is low-tier lines inside human-gated PRs; tier splitting could free that capacity. Pre-commit verdicts against a ceiling; tool does not set policy. Split freed constraint lines into customer-linked and failure-demand.

## Input, CLI, UI

`fixtures/merged-prs.json`: eight merged PRs with id, merged_at, customer_linked, hunks `{path,lines}`, ignored author. `tier-rules.json`: default tier and ordered regex rules. `node tools/tier-mix-dilution-ledger/tier-mix.mjs --prs <file> [--rules <file>] [--ceiling 0.5] [--json]`; exit 0 success, 1 invalid input. Text/JSON: overall, windows, top_mixed_prs; deterministic, excludes author. `ui.html` self-contained/no network; file load JSON report; overall verdict/freed lines, monthly dilution bars with ceiling, top mixed PR table by id/path; accessible labelled role=img bars, aria-live, visible focus.

## Acceptance

Fixture: 790 human-gated lines, 295 diluted, 230 freed value-linked, 65 freed failure-demand, 4 mixed PRs. All-low gives `NO_GATE_LOAD`; first matching rule wins; ceiling .3 changes verdict to `DILUTED` without changing values; reordering input preserves deterministic output and no author names; invalid merged_at, negative lines, bad default tier, ceiling outside [0,1] error; text names ids/paths only.

