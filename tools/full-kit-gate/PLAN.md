# PLAN — full-kit-gate

**Issue:** #5 — https://github.com/kesor/islo-hackathon/issues/5
**Branch:** `tool/full-kit-gate`

## CRT Bottleneck

- **CRT Nodes:** `E15 -> U13` (52/55 multi-start review bounces), `R1`, `R3`, `R6`, `R7`, `U6`, `E14 -> E11`
  (`research/frt-candidates.md` — CC8.1 & PCI DSS 6.2.3 draft)
- **TOC / Factory Principle:** Subordinate to the review bottleneck in two ways:
  1. Block incomplete PRs at pre-flight until they have a **Full Kit** (stated intent, test
     delta / verification artifact, blast radius), eliminating avoidable review ping-pong.
  2. Deterministically classify diffs into `Tier 1 (Low Risk — auto-gate + audit sample)`,
     `Tier 2 (Standard — 1 reviewer)`, or `Tier 3 (High Risk — domain + security review)`,
     while flagging post-approval rebase drift.

## Files to Build

- `tools/full-kit-gate/cli.mjs` — zero-dependency Node ESM CLI with `--demo`, `--json`,
  `--diff <file>`, `--help`. Scores Full-Kit readiness and deterministic CC8.1 risk tier;
  emits a machine-verifiable audit record.
- `tools/full-kit-gate/fixtures/` — low-risk docs/test PR, missing-kit feature PR,
  high-blast-radius auth/schema PR, post-approval conflict drift sample.
- `tools/full-kit-gate/index.html` — self-contained interactive PR Full-Kit & CC8.1
  Risk-Tier inspector (works over `file://`).
- `tools/full-kit-gate/test.mjs` — `node --test` suite.
- `tools/full-kit-gate/README.md` — usage, rationale, metric definitions.

## Acceptance Criteria

- `node --test tools/full-kit-gate/test.mjs` passes.
- `node tools/full-kit-gate/cli.mjs --demo` and `--json` produce deterministic output
  covering every fixture class (full-kit pass, missing-kit block, tier 1/2/3, drift flag).
- Full-Kit check requires: stated intent, test delta / verification artifact, blast radius.
- Risk-tier classification is deterministic (same diff → same tier) and includes a
  machine-verifiable audit record.
- Post-approval rebase/conflict drift is detected and flagged.
- No per-person metrics; no manual form filing — signals derive from diff/PR artifacts only.
- `index.html` is standalone, zero-build, and renders the fixtures.
- `boxes/`, `index.html` (root), and `GUIDE.html` untouched.
