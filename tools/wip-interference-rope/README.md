# WIP Interference Rope

Unpaced starts (R20/R21) increase concurrent work (E40). Streams touching the same files can compete for review and merge capacity; larger batches and repeat work (U2/U5) consume that capacity. The rope suggests admitting one most-finished stream in each connected overlap cluster and holding the rest. This is a coordination signal, not a prediction of actual conflicts. Holding interference can free capacity for customer outcomes; the report counts held streams with and without request links separately. A link is a trace, not proof of delivered value.

## Run

Requires Node.js 18+ and Git for Git mode; no dependencies or build step.

```sh
node tools/wip-interference-rope/cli.mjs --demo
node tools/wip-interference-rope/cli.mjs --demo --json
node tools/wip-interference-rope/src/cli.mjs analyze tools/wip-interference-rope/fixtures/streams.json --threshold 0.05 --json
node tools/wip-interference-rope/src/cli.mjs git /path/to/repo --base main branch-a branch-b --json
node --test tools/wip-interference-rope/test.mjs
```

`analyze` also accepts a literal JSON array as its argument. Errors and invalid options exit 1. Open `index.html` or `ui/index.html` directly and paste a JSON report generated with `--json`. All processing stays local.

## Data and decisions

Each stream has a unique nonempty `id`, `state` (`approved`, `review`, or `open`), nonnegative numeric `age_days`, a `files` object mapping paths to nonnegative churn (added plus deleted lines), and optionally a nonempty `value_link`. Supply data extracted from existing PR and issue systems; no additional filing is required. Git mode uses merge-base, numstat and commit log; it treats all branches as open and untraced, and uses the oldest commit since merge-base for age. Binary changes cannot be measured and cause an error. Git alone does not provide review states or request links.

Similarity is weighted Jaccard: sum of per-file minimum churn divided by sum of per-file maximum churn; zero total churn gives zero similarity. An edge requires positive similarity at least the threshold (default 0.05, range 0–1). Clusters are connected components, so members need not all overlap directly. Singletons are independent. Admit approved before review before open, then older first, then ID as a deterministic tie-break. Each other member is held and appears in `rope`. Overlap churn is the held stream's own churn on paths also changed by another member of its cluster, counted once per path; the summary sums held overlap churn. It is exposure, not measured rework. `held_share` is held streams divided by all streams, rounded to three decimals. `untraced` counts held streams without a value link. A snapshot does not order dependencies or guarantee conflict-free merges; use team judgment when releasing work.
