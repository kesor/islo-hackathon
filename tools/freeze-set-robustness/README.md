# Freeze Set Robustness

CCPM subordinates work release to the constraint: R20/R21 unpaced starts inflate WIP and PR inventory (E40), while long review queues encourage larger batches (U2/U5). This tool tests whether a proposed freeze is robust to plausible changes in ranking weights. It measures work and queues, never people, and consumes exported machine-readable artifacts without manual forms or network access.

## Run

Node.js 18+; no dependencies. From the repository root:

```sh
node tools/freeze-set-robustness/cli.mjs --demo
node tools/freeze-set-robustness/src/cli.mjs --wip wip.json --merged merged.json --now 2026-12-31T00:00:00Z --format json --out report.json
node --test tools/freeze-set-robustness/test.mjs
```

Open `tools/freeze-set-robustness/index.html` (or `ui/index.html`) locally and load the JSON report. The fraction slider recalculates the view using the original simulated rankings; rows are keyboard accessible. `--help` lists flags; `--json` selects JSON. Formats are JSON (default), text, and a static HTML report. Exit codes: 0 success, 2 invalid input, 3 empty WIP.

Inputs are arrays shaped like the fixtures. Timestamps must be ISO date-times no later than `--now`. IDs are unique strings within each array; customer links are arrays of nonempty strings. Fields named author, assignee, owner, or user (including underscore-prefixed derivatives) are rejected recursively. Merged rows must already be restricted to the constraint and historical window of interest. There is no inference about which tier is the constraint.

## Method and interpretation

Each item receives normalized age, inactivity, lines changed, review wait, and incomplete-kit signals, with default weight 1 each. Larger scores are freeze candidates. An optional `--weights` JSON object overrides any of `age`, `inactivity`, `size`, `wait`, `incomplete` with nonnegative numbers. For each seeded simulation, every weight is independently multiplied by a uniform factor between 0.75 and 1.25; identical scores tie by ascending ID. The rounded fraction of WIP is the number of freeze slots, capped at the number of eligible items. Customer-linked items with complete kits are always protected; incomplete kits can be frozen. The rank histograms retain all simulations so the slider can recalculate fractions accurately.

The stable core has freeze rate at least 0.9; the noise band has rate strictly between 0.1 and 0.9; the keep set has rate at most 0.1. Only the stable core is a robust freeze recommendation, so it may contain fewer items than the freeze-slot target. Noise share is expected noise-band slots divided by freeze slots, rounded to four decimals. A band above 30% deserves investigation rather than automatic selection.

Pace is merged items divided by elapsed weeks from the earliest supplied merge to `--now`, with a one-week minimum observation window. The rope ceiling is the ceiling of pace multiplied by a one-week buffer depth, an explicit default rather than a measured buffer. Empty merged data gives zero pace. Customer-linked share before is the fraction of supplied merged items with links; after is null because historical merges cannot establish a post-freeze outcome. The separate projected share of retained WIP is a mix indicator, not measured customer throughput. Links connect work to customer demand rather than treating PR count as value delivered. A batch-spiral candidate has at least 240 changed lines and 24 hours' review wait; this is a cross-sectional screening heuristic, not proof that its size grew during the wait. Compare repeated snapshots to establish growth.
