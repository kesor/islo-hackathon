# PLAN — dbr-wip-freezer

**Issue:** #3 — https://github.com/kesor/islo-hackathon/issues/3
**Branch:** `tool/dbr-wip-freezer`

## CRT Bottleneck

- **CRT Nodes:** `R20`, `R21`, `R22`, `E40`, `E44`, `E45`, `U2`, `U5`
  (`research/frt-candidates.md` — Direction & Release Mechanism)
- **TOC / Factory Principle (*The Goal* & Goldratt CCPM 2008):** "Stop starting, start
  finishing." Ranks active workstreams/branches/PRs by customer-outcome readiness and age,
  identifies the bottom ~25% of open WIP to freeze immediately, and computes
  Drum-Buffer-Rope release pacing tied to the review/validation constraint buffer
  (zero manual form filing; zero individual developer scoring).

## Files to Build

- `tools/dbr-wip-freezer/cli.mjs` — zero-dependency Node ESM CLI with `--demo`, `--json`,
  `--freeze-ratio 0.25`, `--buffer-size N`, `--help`. Analyzes open branches/PRs/epics and
  outputs freeze candidates, the active priority queue, and a release signal
  (`HOLD` vs `RELEASE N`).
- `tools/dbr-wip-freezer/fixtures/` — overproducing software factory snapshot vs
  post-freeze high-flow snapshot.
- `tools/dbr-wip-freezer/index.html` — self-contained interactive Drum-Buffer-Rope board
  with live freeze-slider, rope release signal, lead-time impact calculator, and keyboard
  navigation.
- `tools/dbr-wip-freezer/test.mjs` — `node --test` suite.
- `tools/dbr-wip-freezer/README.md` — usage, rationale, pacing rules.

## Acceptance Criteria

- `node --test tools/dbr-wip-freezer/test.mjs` passes.
- `node tools/dbr-wip-freezer/cli.mjs --demo` and `--json` produce deterministic rankings,
  a freeze-candidate list honoring `--freeze-ratio`, and a `HOLD`/`RELEASE N` signal
  honoring `--buffer-size`.
- Freeze selection is driven by customer-outcome readiness and age at the workstream/PR
  level — never by individual developer metrics.
- Post-freeze fixture demonstrates measurably shorter lead time vs the overproducing
  fixture (Little's Law).
- `index.html` is standalone, zero-build, with freeze slider, release signal, lead-time
  calculator, and keyboard navigation.
- `boxes/`, `index.html` (root), and `GUIDE.html` untouched.
