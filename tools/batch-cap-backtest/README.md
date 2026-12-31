# Batch Cap Backtest

Explore whether splitting merged changes at preregistered diff caps could change pressure on review, while keeping customer-linked clearance visible. This is an illustrative replay, not evidence that a cap will cause an improvement.

## Use

Requires Node.js 18+; no packages or identities. Try `node tools/batch-cap-backtest/cli.mjs --demo` or `node tools/batch-cap-backtest/cli.mjs --demo --json`. For real data, register caps and a window before looking at the results:

```
node tools/batch-cap-backtest/src/cli.mjs --input merged.json --caps 100,150,250 --window-days 90 --format json
node --test tools/batch-cap-backtest/test.mjs
```

`--format text` is the default; `--json` is a shorthand. Missing or invalid flags and data exit 2. SHA-256 is over the exact input bytes, and the output echoes the registered values. The demo supplies its own example registration. Open `index.html` directly and select a local JSON file; the interface uses fixed example caps 100, 150, 250 and 90 days. For other settings use the CLI. A browser with Web Crypto SHA-256 is required. No data is sent anywhere.

Input is a nonempty JSON array with unique `id`, nonnegative integer `lines_changed` and `files_changed`, ordered timestamps `first_review_request_at`, `first_human_action_at`, `approved_at`, `merged_at`, `demand_class` (`value` or `failure`), and `customer_link` (string or null). A nonblank link counts as customer-linked. Extra fields are ignored and never reported. Generate these fields from existing artifacts rather than asking engineers to file forms. The three fixtures show steady, batch spiral, and failure-heavy mixes.

## Model and interpretation

The merged cohort is selected by `(latest merged_at - window_days, latest merged_at]`, including the latest merge. Baseline uses one observed slot per merged change, observed first-action wait T1, and request-to-merge lead time. For a cap that affects at least one change, each observed first human action supplies one slot at that time. Changes enter a FIFO queue by request time, breaking ties by ID; each slice of at most cap lines consumes a slot, with zero-line changes consuming one. Slices of a change are served consecutively while eligible. An unused slot cannot be saved. The first slice determines replay T1; after the last slice, the observed first-action-to-merge interval is added to estimate merge time. Changes without all slices or whose estimated merge is after the cohort's latest merge are deferred. Partial slices count toward reviewed lines and used slots. A cap above all changes preserves the observed baseline exactly.

After T1 is the median among **started** changes; customer-linked lead time is the median among **cleared** linked changes. Missing populations yield `null`. These populations can shrink, so a faster median by itself is not success. The slot events are a proxy: they exclude other work and extra historical review rounds; splits, arrival times, parallelism, dependencies, and subsequent approval time are assumptions, not observed counterfactuals. The window and finite observed slots create right-censoring. The model cannot prove causality or predict capacity; check deferral, reviewed lines, and customer-linked counts alongside every median. Caps may increase work, so no recommendation is a valid result.

`throughput_lost` takes precedence if linked clearance falls. Otherwise `failure_only_gain` identifies a slot reduction with only failure-demand changes deferred; `slots_freed_throughput_flat` requires a slot reduction with linked clearance flat and is a scenario, not demonstrated value creation. The smallest candidate with that verdict is recommended. If slots do not fall the verdict is `no_effect`, even if other measures change. Failure demand is tagged from input, not inferred from people or activities.

## Theory of Constraints

R20/R21 and E40 describe unpaced starts and local output; U2/U5 describe larger batches and the feedback spiral; U1 is review waiting and E11 is review/defect exposure. The replay treats review as the drum, makes the extra slots from splitting explicit, and checks customer-linked clearance and lead time to avoid celebrating shifted inventory. It does not measure individuals or assert that more PRs equal customer value.
