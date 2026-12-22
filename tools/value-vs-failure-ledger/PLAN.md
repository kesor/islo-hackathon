# PLAN — value-vs-failure-ledger

**Issue:** #4 — https://github.com/kesor/islo-hackathon/issues/4
**Branch:** `tool/value-vs-failure-ledger`

## CRT Bottleneck

- **CRT Nodes:** `C19`, `U15` (Throughput), `R13`, `R23`, `E40`, `E50`, `E51`
  (`research/frt-candidates.md` — Count customer requests answered, not PRs;
  `notes-throughput-vs-prs.md`)
- **TOC / Factory Principle (*The Goal* Throughput & John Seddon):** Shipping 28x more PRs
  with flat changelog/revenue is overproduction, not Throughput. Automatically classify
  merged commits/PRs/releases from git & issue trailers/links into **Value Demand**
  (answering a customer request/hypothesis), **Failure Demand** (fixing/reverting a defect
  shipped earlier), or **Unlinked Inventory**; track feature-hypothesis sunset deadlines;
  compare against CI/review/AI cost — no per-person metrics, no manual forms.

## Files to Build

- `tools/value-vs-failure-ledger/cli.mjs` — zero-dependency Node ESM CLI with `--demo`,
  `--json`, `--git-repo <path>`, `--help`. Classifies changes, computes the
  Value-to-Failure ratio, flags expired feature hypotheses, estimates true customer
  Throughput.
- `tools/value-vs-failure-ledger/fixtures/` — sample release streams illustrating PR
  inflation vs high-value customer flow.
- `tools/value-vs-failure-ledger/index.html` — self-contained interactive Throughput &
  Value-Flow executive ledger with scenario comparison and keyboard controls.
- `tools/value-vs-failure-ledger/test.mjs` — `node --test` suite.
- `tools/value-vs-failure-ledger/README.md` — usage, rationale, classification rules.

## Acceptance Criteria

- `node --test tools/value-vs-failure-ledger/test.mjs` passes.
- `node tools/value-vs-failure-ledger/cli.mjs --demo` and `--json` classify every fixture
  change into Value Demand / Failure Demand / Unlinked Inventory deterministically.
- Value-to-Failure ratio and expired-hypothesis flags are computed and reported.
- Classification derives from git history, commit trailers, and issue links — no manual
  tagging forms.
- Cost comparison (CI/review/AI cost vs value throughput) is reported at stream/release
  level only; no individual developer scores.
- `index.html` is standalone, zero-build, with scenario comparison and keyboard controls.
- `boxes/`, `index.html` (root), and `GUIDE.html` untouched.
