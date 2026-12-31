# Tier Mix Dilution Ledger

When one PR contains both low-tier and human-gated hunks, highest-tier-wins routes all of its lines to human review. This ledger estimates the low-tier lines in that gate load and compares their share with a chosen ceiling. It does not set or change policy. For R1/R3/R7, a uniform gate consumes scarce reviewer capacity (E2); identifying dilution can inform a tier-splitting experiment without treating rubber-stamping (U6) as a solution.

Customer-linked freed lines show where capacity may support customer value; remaining lines are classified as failure demand by this input convention. The boolean is a proxy, not proof of customer outcomes or that every unlinked change is rework. Lines are a reading-load proxy, not time saved, actual throughput, or a guarantee that splitting is safe. Preserve appropriate controls and validate outcomes before changing a gate.

## Run

Requires Node.js; no dependencies or network access.

```sh
node tools/tier-mix-dilution-ledger/cli.mjs --demo
node tools/tier-mix-dilution-ledger/cli.mjs --prs path/to/merged-prs.json --rules path/to/tier-rules.json --ceiling 0.3 --json > report.json
node --test tools/tier-mix-dilution-ledger/test.mjs
```

`--rules` defaults to the included rules and `--ceiling` to 0.5. `tier-mix.mjs` also accepts the same options. Open `index.html` (also available as `ui.html`) directly in a browser and select the JSON report. Nothing is uploaded. The CLI returns 0 for valid reports, including a DILUTED verdict; invalid inputs return 1.

## Inputs and calculation

Use an array of merged PRs from existing artifacts. Each has a unique string or nonnegative integer `id`, ISO timestamp `merged_at` with timezone, boolean `customer_linked`, and nonempty `hunks` array with `path` and nonnegative integer `lines`. Additional fields including author are ignored. The fixture shows the shape. Supply `default_tier` and an ordered `rules` array of `{ "pattern": "regex", "tier": "low|standard|high" }`. The first JavaScript regex matching a path wins; unmatched paths use the default. Both standard and high require human review.

A PR with any standard or high hunk gates all its lines. Its low-tier lines are diluted; all-low PRs add no gate load. Monthly windows use UTC merge month. The dilution ratio is diluted divided by gated lines, with `NO_GATE_LOAD` for a zero denominator; otherwise it is `DILUTED` only when the ratio exceeds the ceiling. Freed lines are estimates, split by the PR's `customer_linked` flag. Reports sort months and mixed PRs deterministically and omit author information.
