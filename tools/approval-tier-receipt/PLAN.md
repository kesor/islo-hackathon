# Implementation Claim & Plan: `approval-tier-receipt`

- **Issue:** #104 (https://github.com/kesor/islo-hackathon/issues/104)
- **Title:** [micro-tool] approval-tier-receipt: Approval-Tier Receipt: does the approved risk tier still cover the tree that merged?
- **Branch Mutex:** `tool/approval-tier-receipt`
- **Claimed At:** 2026-12-31T13:08:54Z
- **Claimed By Run:** `01a2cc37-36c6-7058-b3d2-a0e21facd3ab`

## Specification

# Approval-Tier Receipt: does the approved risk tier still cover the tree that merged?

**Slug:** `approval-tier-receipt`  
**CRT nodes:** R1, R3, R7, U6, E14, E11

## Mechanism and customer value
The approval gate is the constraint. Approval that does not cover the shipped tree carries a control label without covering the change. Report gate capacity spent on changes whose approved tier did not match the merged tier, so the gate can be fixed at its source. Escalated merges count as failure demand and link to customer-outcome tags where present, separating shipped customer value from unapproved risk.

## Inputs and CLI
Use `git log --first-parent`, `git diff base...merged`, `approvals.json` review events/tier stamps, and `classifier.json` blast-radius rules. Fixtures: synthetic git repo setup script; approvals with 3 covered merges, 1 rebase-escalated merge, 1 unstamped merge.

`node tools/approval-tier-receipt/bin/approval-tier-receipt.mjs --repo <path> --base <ref> --since <date> --approvals <approvals.json> --classifier <classifier.json> [--json | --html <out.html>]`. Exit 0 if no escalations, 1 if any escalated merge, 2 for bad input. Deterministic; no network.

## UI and privacy
Single self-contained, keyboard-first HTML over file://. Merge table (sha, approved tier, merged tier, status), per-tier count bar, escalation list. No per-author fields or external scripts.

## Acceptance
- Equal approved and merged tier => covered; conflict resolution raising diff tier => escalated/exit 1.
- Missing approval => unstamped, never covered. Output contains no per-author fields.
- Identical inputs yield byte-identical output.
- No reads or writes to `boxes/`, `boxes-and-arrows.html`, `index.html`, or `GUIDE.html`.

