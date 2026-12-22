# PLAN: review-cliff-gauge

Source: GitHub issue [#7](https://github.com/kesor/islo-hackathon/issues/7)

## CRT Bottleneck

The review queue is the constraint (U1a/U1b, E2/E3), and queues hit a
Kingman utilization cliff: wait explodes non-linearly as rho → 1. Without locating
the knee, teams overstart work (overproduction, E40/U2/U5), inflating WIP and
lead time for customer-value PRs (C19, C26). This tool computes utilization rho,
predicts Wq with Allen-Cunneen, classifies below-knee / at-knee / on-cliff /
model-misfit, and solves for the sustainable arrival rate (DBR rope) that keeps
predicted wait under an SLO (R2, U14).

## Mechanism

rho = lambda × E[S] / c, with c = effective concurrent reviewers from the distinct
active pool scaled by observed active time (sessions split at >30 min gaps, min
10 min). Ca² from inter-arrivals, Cs² from service durations. Allen-Cunneen Wq =
ErlangC(c, rho) / (c·mu·(1−rho)) × (Ca²+Cs²)/2. Compare predicted vs median
observed T1 (±35% band); large gaps → model-misfit (hidden queue/routing). Levers:
split PRs >240 lines (bimodal Cs²), reduce re-review rounds, +1 capacity — each
with new rho/Wq/sensitivity. Little's Law cross-check vs observed open-review WIP.
Customer ledger: customer-linked PR queue days and failure-demand queue hours.

## Files to Build

- `tools/review-cliff-gauge/cli.mjs` — zero-dep Node ≥20 CLI: timelines JSON +
  `--changelog`, `--window`, `--slo-hours`, `--working-hours`, `--large-pr-lines`,
  `--customer-ref-regex`, `--format json|md|csv`, `--html`, `--fail-on`.
  Exit 0 normal, 1 when `--fail-on` matches, 2 bad input or per-person options.
- `tools/review-cliff-gauge/lib.mjs` — pure exports: `loadTimelines`,
  `estimateQueueParams`, `allenCunneenWq`, `erlangC`, `solveLambdaMax`,
  `applyLevers`, `customerQueueLedger`, `verdict`.
- `tools/review-cliff-gauge/scripts/export-timelines.sh` — gh/glab pagination.
- `tools/review-cliff-gauge/index.html` — self-contained offline UI: inline SVG
  wait/service curve rho 0–0.99 with shaded knee, current/observed markers, SLO
  line, live levers sliders with recalculated customer-days saved, Ca²/Cs² bars,
  customer ledger + weekly sparkline. Keyboard-operable, text equivalents,
  colorblind-safe light/dark. No names/avatars/per-reviewer views.
- `tools/review-cliff-gauge/tests/*.test.mjs` — `node --test` suite.
- `tools/review-cliff-gauge/fixtures/` — `below-knee.json`, `on-cliff.json`,
  `dm-routing-misfit.json`, `bimodal-batch.json`, `customer-linked.json`,
  `sentinel-names.json`.
- `tools/review-cliff-gauge/README.md` — queueing model, inputs, privacy.

## Acceptance Criteria

- Erlang C / Allen-Cunneen match textbook values within 1e-6 (c=1 → Kingman;
  M/M/1 rho .8 → 4, .95 → 19; at .5/.8/.95 ≈ 1/4/20 service times). Lambda solver
  monotone in SLO, largest feasible rate to 1e-3; added capacity never increases
  wait; rho ≥ 1 → infinite Wq without crashing.
- below-knee.json: verdict below-knee, fit ratio 0.65–1.35, Little's Law WIP within
  25%. on-cliff.json: on-cliff, rho ≥ 0.9, excess starts > 0.
  dm-routing-misfit.json: model-misfit, ratio ≥ 3. bimodal-batch.json: splitting
  strictly reduces Cs² and Wq.
- customer-linked.json: hand-computed customer-days match; failure-demand hours
  count only failure cases. sentinel-names.json: no names/emails/hashes in any
  format.
- `--fail-on on-cliff` exits 1 on cliff, 0 below knee; forbidden individual flags
  exit 2. Identical input → byte-identical JSON.
- HTML has no external URLs; extracted inline module matches CLI verdict per
  fixture. Actors hashed with salted SHA-256 on read; salt discarded; no per-actor
  output.
