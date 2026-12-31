# Implementation Claim & Plan: `changelog-reconciliation-ledger`

- **Issue:** #296 (https://github.com/kesor/islo-hackathon/issues/296)
- **Title:** [micro-tool] changelog-reconciliation-ledger: Changelog Reconciliation Ledger
- **Branch Mutex:** `tool/changelog-reconciliation-ledger`
- **Claimed At:** 2026-12-31T23:24:07Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# Changelog Reconciliation Ledger

**Slug:** `changelog-reconciliation-ledger`  
**CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism

Reconcile two machine-readable streams per release bucket: first-parent merge log (`git log --first-parent --numstat`) and changelog entries citing PR numbers or SHAs. Report phantom claims (claimed but no matching merge), unclaimed merged inventory (merged change without customer-facing claim), and failure demand on claimed value (fix/revert/hotfix commits touching the same files within the window). Bottleneck relieved: merged inventory that never converts to customer value becomes visible at release level, without people attribution.

## Customer value

Per release bucket report claimed value units, surviving claimed value (claims not followed by rework within the window), and unclaimed merge inventory. Aggregates only; no author fields.

## Inputs and CLI

Fixtures: `fixtures/git-log.txt` (first-parent log with numstat), `fixtures/CHANGELOG.md` (entries cite PR numbers/SHAs), and `fixtures/expected.json` (exact expected counts). No network access.

`node tools/changelog-reconciliation-ledger/bin/ccl.mjs --log <file> --changelog <file> [--window-days 14] [--format json|md|html] [--out <path>]`. Zero dependencies, Node standard library only.

## HTML UI

Single self-contained HTML file with bucket table and claimed-vs-merged bar chart. No external assets or URLs.

## Acceptance tests

- Exact fixture counts match expected.json (phantom, unclaimed, churn per bucket).
- Output is deterministic across repeated runs and contains no author/email fields.
- Generated HTML contains no external URLs.
- `node --test` passes for tools/changelog-reconciliation-ledger suite.

## Differentiation

Not duplicated by #232 request-lineage-coverage (traces merged work to requests, not claims vs merges), #244 surviving-throughput-net (nets value against rework, does not reconcile claims), or #284 outcome-witness-ledger (waits for outcome evidence, does not reconcile claims).

