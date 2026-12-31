# Implementation Claim & Plan: `changelog-claim-reconciler`

- **Issue:** #70 (https://github.com/kesor/islo-hackathon/issues/70)
- **Title:** [micro-tool] changelog-claim-reconciler: Changelog Claim Reconciler: release-note claims vs merged value, with phantom-claim and invisible-throughput receipts
- **Branch Mutex:** `tool/changelog-claim-reconciler`
- **Claimed At:** 2026-12-31T12:48:17Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Changelog Claim Reconciler

**Slug:** `changelog-claim-reconciler`  
**Title:** Changelog Claim Reconciler: release-note claims vs merged value, with phantom-claim and invisible-throughput receipts  
**CRT:** C19, U15, R13, E50, E51

## TOC mechanism and customer value

For each release window, compute claim yield (traced claims / total claims), phantom claims (no traceable merge), and invisible throughput (merged feat/fix commits no claim describes), ranked by path prefix. Verdict thresholds are pre-committed via flags. Changelog lines are the customer-facing record of what changed; reconciliation makes release Throughput checkable. No individual scoring.

## Inputs and matching

Git source: `--repo <path>` via git log or `--git-log <file>` for offline runs. Changelog: Keep-a-Changelog `CHANGELOG.md`. Conventional `feat`/`fix` commits are value candidates; other prefixes are excluded and counted; unprefixed subjects are unknown. Matching: R1 explicit `#N`; R2 Jaccard token overlap >= 0.5; R3 deterministic one-to-one greedy tie-break; R4 paths only affect ranking. Fixtures: `clean-release`, `phantom-release`, `invisible-release`, `ambiguous`, `empty-release` (NO_CLAIMS).

## CLI contract

`node tools/changelog-claim-reconciler/bin/reconcile.mjs` with `--repo`, `--git-log`, `--changelog`, `--version`, `--from/--to`, `--min-claim-yield` (0.9), `--max-invisible-share` (0.2), `--json`, `--html`, `--paths`. Exit 0 CLEAR; 1 UNTRACED_VALUE; 2 usage/parse error; 3 NO_CLAIMS. Deterministic byte-identical output; no author/committer fields; Node >=18 built-ins only; no network.

## HTML

Single self-contained file with inline CSS/data and file:// support. Verdict/threshold header, stats, claims table (traced/phantom), invisible-by-path table, claimed-vs-invisible bar and threshold rule. Keyboard j/k navigation; text and color status, WCAG AA; no personal labels.

## Acceptance criteria

- Clean: yield 1.0, CLEAR, exit 0. Phantom: 3 claims with line numbers, exit 1. Invisible: 4 invisible and 3 non-value changes with golden JSON.
- Ambiguous matching is byte-identical across 5 shuffled runs; empty returns NO_CLAIMS, exit 3.
- Threshold crossing changes verdict only when crossed; defaults echoed. No author/email/committer output.
- No network URL/script source/sockets; malformed lines reported, never silently ignored; node check/tests pass.
- Only `tools/changelog-claim-reconciler/` changes for an implementation.

## Deduplication

Not #4, #9, #21, #33, #44, or #57: this audits the customer-facing release claim against merged history.

