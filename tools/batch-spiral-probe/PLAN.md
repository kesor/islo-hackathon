# PLAN: batch-spiral-probe

Source: GitHub issue [#11](https://github.com/kesor/islo-hackathon/issues/11)

## CRT Bottleneck

Unverified CRT branch U1→U5→U2 (research/branches.md §2): long review wait at the
constraint may cause authors to batch more work into the next PR, inflating batch
size and setup cost at the review constraint — a self-reinforcing spiral (C2, E7,
E8, E11). Alternatively, the ~240-line tail may be agent output (Minh et al. MSR
2026), not batching (R20, R21). If confirmed, a DBR rope (size ceiling + T1 target)
protects the constraint; overproduction check (E40/U15) ties PR volume to changelog.

## Mechanism

Within-author regression: log next-PR size on log T1 wait of the same author's
preceding PR, with author fixed effects (IDs hashed in memory, used only for
demeaning, discarded). Report pooled elasticity, bootstrap 95% CI and verdict
(spiral_confirmed | inconclusive | no_spiral). Two-component lognormal mixture
separates rising-median batching from agent-output tail. Scope creep = post-review-
request commits touching top-level paths absent from the original diff. If
confirmed, derive DBR size ceiling and T1 target keeping predicted size near
baseline median; compare monthly median size/PR volume against changelog entries.

## Files to Build

- `tools/batch-spiral-probe/cli.mjs` — zero-dep Node ≥20 CLI: `--prs`, `--git-log`,
  `--changelog`, `--agent-pattern`, `--min-pairs`, `--bootstrap`, `--seed`,
  `--format json|md|html`, `--out`. Exit 0 no_spiral/inconclusive, 2 confirmed,
  1 input error.
- `tools/batch-spiral-probe/lib.mjs` — pure exports: `pairPrs`,
  `withinAuthorElasticity`, `bootstrapCI`, `fitTwoRegimes`, `scopeCreep`,
  `deriveRope`, `overproduction`.
- `tools/batch-spiral-probe/index.html` — self-contained offline UI: verdict/CI
  whisker, de-meaned binned log scatter with fitted line/rope band, two-regime
  histogram, monthly small multiples (median/p90/T1/count/changelog), scope-creep
  tile, rope recommendation. Keys 1–5 focus panels, ? help; light/dark; no
  individual view.
- `tools/batch-spiral-probe/tests/*.test.mjs` — `node --test` suite.
- `tools/batch-spiral-probe/fixtures/` — `spiral.json` (400 PRs, elasticity ~0.35),
  `agent-tail.json` (stable median, 15% ~240-line tail), `healthy.json` (short T1,
  flat size), `CHANGELOG.sample.md`.
- `tools/batch-spiral-probe/README.md` — method, inputs, privacy guarantees.

## Acceptance Criteria

- spiral.json → confirmed, elasticity within 0.1 of planted ~0.35, CI excludes zero,
  exit 2; agent-tail.json → no_spiral/inconclusive with agent_tail diagnosis, tail
  share 0.10–0.20, mean 180–300; healthy.json → no_spiral/neither.
- Fewer than `--min-pairs` → inconclusive; fewer than 5 contributing authors
  suppresses elasticity; no login/hash/per-author output anywhere.
- Rope ceiling ≤ baseline 75th percentile, deterministic for fixed seed.
- Scope creep counts only post-request commits touching new top-level paths.
- Recursive scan finds no author identifiers in JSON/MD/HTML outputs.
- Offline fixture rendering without network.
- `node --test tools/batch-spiral-probe/tests/*.test.mjs` passes; `boxes/`, root
  `index.html` and `GUIDE.html` untouched.
