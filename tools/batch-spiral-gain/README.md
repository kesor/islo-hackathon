# Batch Spiral Gain

The CRT proposes that review queues encourage larger batches (U2, U5), while larger batches consume review capacity; unpaced starts (R20, R21) can turn extra output into inventory (E40). This tool estimates both lagged associations at team level. Customer-linked merged lines and open linked lines make the value and inventory context visible, but lines are not customer outcomes or revenue. There are no individual metrics or manual forms.

## Run

Requires Node.js 18 or newer; no packages or network. Open `index.html` directly for the embedded demonstration. Generate your own offline report:

```sh
node tools/batch-spiral-gain/cli.mjs --demo
node tools/batch-spiral-gain/bin/batch-spiral-gain.mjs --input export.json --json report.json --html report.html
node --test tools/batch-spiral-gain/test.mjs
```

Options: `--window iso-week|calendar-month` (default iso-week), `--min-weeks 8` (minimum observed periods, including for months), `--permutations 2000`, `--seed 42`, `--bands 50,240` (ascending positive integer inclusive upper boundaries), `--help`. JSON also prints to stdout. Only explicitly named output files are written. Exit 0 means a report was produced, 2 means invalid input/options or I/O failure, and 3 means insufficient history (the report is still written).

Input is a nonempty JSON array of records with unique `id`, ISO timestamps `opened_at`, `merged_at` and `first_review_at` (the latter two can be null), positive integer `lines_changed`, and `customer_ref` (nonempty string or null). Export and transform existing gh/glab artifacts into this schema; no identity fields are needed. Opening is used as a proxy for review request, since the schema has no request timestamp. First review must be after opening and, if merged, before merge. Lines represent changed lines, not a measure of actual value.

## Interpretation

Cohorts are UTC opening weeks (Monday start) or calendar months. T1 is hours from opening to first review; missing reviews are excluded. Medians of all opened changes are used, including unmerged changes. Adjacent occupied periods only provide pairs: log(wait at t) predicts log(lines at t+1), and log(lines at t) predicts log(wait at t+1). Zero waits cannot be logged and are omitted. OLS slopes are elasticities; their product is gain. The two-sided permutation test shuffles batch medians among periods, recomputes both slopes, and compares absolute gains using the plus-one correction. This tests this specific exchangeability null; serial dependence and small samples can invalidate its calibration. Significant positive gain is `reinforcing`; significant negative gain is `damped`; otherwise it is `no_evidence`. Constant predictors produce no evidence. Insufficient observations produce no gain.

Band share is the fraction of changes, and linked share is the fraction of changes in that band with a customer reference and a merge. Linked lines per week divides linked merged lines by observed periods (months converted using the average Gregorian month length), so missing periods are not counted. Linked merged and open lines are grouped by opening cohort, not merge date. Phase comparisons label a cohort reinforcing if both medians rose or both fell relative to the previous adjacent period, damped if they moved in opposite directions, and unclassified otherwise. Open linked lines are observed unfinished inventory, not a measured causal quantity held back by the feedback loop. Cohort phase is descriptive and is distinct from the whole-series verdict. Neither regression nor phase proves causation; changes in demand, routing, and composition can drive the same pattern.

Fixtures are reproducible with `node tools/batch-spiral-gain/fixtures/generate.mjs`. They are synthetic demonstrations, not empirical evidence.
