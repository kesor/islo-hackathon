# Gate Policy Relaxation Window

Did a lower risk-tier gate clear customer-linked changes without creating repair demand? This tool compares each policy snapshot with its predecessor for the actual files and size of each merged change. It uses existing machine-readable event exports; it never scores people or requires a new filing workflow.

## Run

Node.js 18+; no dependencies.

```sh
node tools/gate-policy-relaxation/cli.mjs --demo
node tools/gate-policy-relaxation/cli.mjs analyze --input events.json --json --out report.json --fail-on-leak
node --test tools/gate-policy-relaxation/test.mjs
```

`--demo` uses the included fixture. `--json` prints the report; `--out` writes the same JSON even without `--json`. Exit status is 0 on success, 2 on usage or input errors, and 3 when `--fail-on-leak` finds a `LEAKED` transition. Open `index.html` locally and load the report JSON to view it; the browser does not recalculate the results or upload the file.

## Input

See [fixtures/events.json](fixtures/events.json). The top level has `as_of`, `policy`, and `changes`. All times are parseable date-time strings; use UTC ISO 8601. Policy has a precommitted `max_repair_ratio` between 0 and 1, positive `repair_window_days`, and nonempty `snapshots`. Each snapshot has unique `id` and `effective_at`, `default_tier`, nonnegative `escalate_over_lines`, and `rules` with `glob` and `tier`. Tiers in increasing order are `low`, `medium`, `high`. Glob `*` matches within one path component; `**` crosses directories, and `**/` also matches zero directories. The required tier is the maximum of the default and all matching path rules; more than the line threshold escalates to high.

Each change has a unique `id`, `started_at`, `merged_at`, `gated_tier`, nonempty string `files`, nonnegative `lines_changed`, and nullable `customer_ref` and `repair_of` strings. A repair is another merged change whose `repair_of` is the original ID. Export all relevant merges, including repairs, and keep identifiers stable. Changes merged after `as_of` are ignored; merges before the first policy are flagged. The recorded `gated_tier` represents the gate actually applied, not a person or approval score.

## Interpretation

A transition's window starts at the new snapshot and ends immediately before the next snapshot, or at `as_of`. Only original (non-repair) merges are included in merged and relaxed counts. A merge is relaxed when its required tier under the new snapshot is lower than under the previous snapshot for its own files and size. Applied gates below the active requirement are separately flagged, including size escalation. A restoration or policy edit without qualifying merges yields `NO_RELAXED_MERGES`.

Repairs count if merged from the original merge through the inclusive repair-window deadline and no later than `as_of`. `repaired` counts distinct original changes; `failure_demand` counts repair changes. Linked counts have a customer reference; cleared counts linked originals without a recorded in-window repair so far. Cleared is provisional for immature changes. A change is mature only once its full repair window has elapsed. The mature repair ratio is mature repaired originals divided by mature relaxed originals. `LEAKED` means this ratio exceeds the fixed limit; otherwise any immature relaxed originals yield `IMMATURE`, and fully mature results within the limit yield `WITHIN_LIMIT`. A leak can already be evident while other changes remain immature.

The baseline is descriptive: original merges in the previous policy period over the same elapsed duration, clipped to that period; its ratio uses mature originals and the same repair window. It is not a causal estimate or the policy limit. Both ratio denominators and immature counts are shown so incomplete observation is visible. Input completeness and accurate customer/repair links determine the result; missing links are not proof of absence.

## TOC and CRT

R1/R3/R7 describe the uniform-gate constraint. Relaxing it may increase flow, but U6 warns that a weak gate can give false confidence; E14 and E11 connect insufficiently inspected changes to defects. Repairs consume the same review and CI capacity, so this tool compares mature repair demand with a limit fixed before the window, rather than treating a policy edit or merge volume as success. Customer-linked originals that have not needed a recorded repair are a change-unit proxy for cleared customer value, not revenue or proof of customer outcomes.
