# Rope Pull Test

R20 and R21 describe starts released without a rope tied to completed work. This can produce excess PR inventory (E40), larger batches and review waits (U2, U5). The test compares team-level daily starts with earlier landings and WIP. When there is evidence of pull and WIP is stable or falling, it estimates a CONWIP cap from customer-visible value throughput and a target lead time. Failure demand consumes capacity but cannot inflate that cap; more merged work is not automatically more customer value.

## Use

Node.js is the only requirement; analysis runs locally without network access or dependencies.

```sh
node tools/rope-pull-test/cli.mjs --demo
node tools/rope-pull-test/cli.mjs analyze events.json --format json --window-days 28 --max-lag 14 --target-lead-days 5 --permutations 999 --seed 42
node --test tools/rope-pull-test/test.mjs
```

`rope-pull-test.mjs` is an equivalent CLI entry point. `--json` selects JSON; `--format text|json|html` and `--out FILE` choose output. Exit codes: 0 for pull, mixed or insufficient data; 1 for push; 2 for input or usage errors. Open `index.html` directly to select a JSON file or paste its contents and inspect accessible charts. All analysis stays in the browser.

## Input

Use a machine-generated `rope-events/1` JSON object with `window: {from, to}` (inclusive UTC dates) and `events` containing `{stream, type, at, kind, customer_visible}`. `type` is `start` or `land`, `at` is an ISO UTC timestamp ending in Z, `kind` is `value` or `failure`, and `customer_visible` is a boolean. Events must fall in the window. Derive starts from first commit or branch creation, landings from merge time, failure from revert/hotfix labels and visibility from changelog links in an upstream export. No person fields are used or returned. Fixtures illustrate this format; the tool does not connect to a provider or perform the export.

## Interpretation

The last `window-days` of the inclusive input window are analyzed (default 28). At each lag from 1 through the smaller of `max-lag` and window length minus two, Pearson correlation compares all daily landings with later starts. A one-sided permutation test shuffles landings, uses the seeded Mulberry32 generator, applies the plus-one correction, then Bonferroni-adjusts for the number of tested lags. The strongest positive correlation must be at least 0.3 with adjusted p ≤ 0.05. Pull also requires a non-positive least-squares daily WIP slope (reported per week); push requires a positive slope and no significant strongest lag. All other cases are mixed. Fewer than 28 days or 20 starts is insufficient. Correlation does not establish causation; day-of-week patterns, trends and dependencies between observations can affect the permutation test.

WIP is cumulative starts minus all landings, including failures. The schema has no opening WIP, so the smallest opening balance that keeps the entire observed window nonnegative is inferred; absolute WIP and Little's Law lead time are lower-bound estimates, not measured inventory. The slope is unaffected by this offset. `value_share` is customer-visible value landings divided by all landings; failure and non-visible value landings do not set the cap. Little's estimate divides mean total WIP by the daily customer-visible value landing rate, and is unavailable at zero throughput. The cap is `ceil(value landings per day × target lead days)` only for pull. No cap is proposed with insufficient evidence. Counts, slopes and rates describe shared flow, never individuals.
