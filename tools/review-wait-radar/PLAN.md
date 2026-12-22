# PLAN — review-wait-radar

**Issue:** #2 — https://github.com/kesor/islo-hackathon/issues/2
**Branch:** `tool/review-wait-radar`

## CRT Bottleneck

- **CRT Nodes:** `U1` (`U1a` & `U1b` split in `research/branches.md` §1), `E2`, `E3`,
  `E7`, `U13`, `R2`, `U14`
- **TOC / Factory Principle (`GUIDE.html` §6–§7):** Little's Law utilisation cliff &
  Sadowski et al. (2018) / Microsoft Nudge (60.62% lifetime reduction). Separates queue
  starvation (`T1`: review request → first non-author human action) from review rework
  (`T2`: first human action → approval) and computes Rolled Throughput Yield (first-round
  approval share) at the queue/repo level — **never scoring or naming individual people**.

## Files to Build

- `tools/review-wait-radar/cli.mjs` — zero-dependency Node ESM CLI with `--demo`,
  `--json`, `--input <prs.json>`, `--help`. Computes `T1`/`T2` medians and p90s,
  batch-size heavy-tail share (>200 LOC, Minh et al. 2026), Rolled Throughput Yield, and
  Little's Law queue diagnostics.
- `tools/review-wait-radar/fixtures/` — realistic before/after PR timeline datasets
  (overloaded AI-overproduction queue vs Drum-Buffer-Rope paced queue).
- `tools/review-wait-radar/index.html` — self-contained interactive HTML/CSS/JS radar with
  T1 vs T2 stacked breakdown, utilisation cliff simulator, keyboard shortcuts, and JSON
  paste/load.
- `tools/review-wait-radar/test.mjs` — `node --test` suite.
- `tools/review-wait-radar/README.md` — usage plus metric definitions tied to
  customer-value lead time.

## Acceptance Criteria

- `node --test tools/review-wait-radar/test.mjs` passes.
- `node tools/review-wait-radar/cli.mjs --demo` and `--json` output `T1`/`T2` medians and
  p90s, heavy-tail share, Rolled Throughput Yield, and queue diagnostics for both fixture
  datasets.
- All metrics are aggregate (queue/repo level); no person is named or scored.
- Metrics derive from PR timeline events (review request, human action, approval) — no
  manual data entry.
- After/fixture comparison shows the paced queue beating the overloaded queue on lead time.
- `index.html` is standalone, zero-build, with stacked T1/T2 breakdown, utilisation cliff
  simulator, keyboard shortcuts, and JSON paste/load.
- `boxes/`, `index.html` (root), and `GUIDE.html` untouched.
