# Finished-Goods Release Gauge

Merged work is finished-goods inventory until a release makes it available. R13's unpaced starts can create inventory (E50/E51) without realized customer throughput (U15). C19 makes unlinked changes hard to connect to customer value: this gauge counts them as untraced inventory and excludes them from realized customer-visible throughput. It measures queues and changes, never people. A release is a proxy for availability, not evidence of customer adoption or revenue.

## Run

Node.js 20 or later; no dependencies. No git reads or current-clock defaults.

```sh
node tools/finished-goods-release-gauge/cli.mjs --demo
node tools/finished-goods-release-gauge/src/cli.mjs --merges merges.jsonl --releases releases.json --as-of 2026-12-31T00:00:00Z --window-days 90 --json --html report.html
node --test tools/finished-goods-release-gauge/test.mjs
```

`--help` lists options. The CLI prints deterministic JSON (also when `--json` is omitted), and exits 2 on invalid input. `--html` writes a self-contained dashboard with the report embedded. Alternatively open `ui/index.html` directly and select the JSON report. Produce these inputs from existing merge, commit-trailer, and release/changelog artifacts; this tool does not require individual engineers to file additional forms.

## Input contract

* Merges are JSON Lines: `{"sha":"abc","pr":123,"merged_at":"2026-12-01T00:00:00Z","customer_ref":"REQ-1"}`. Set `customer_ref` to the value of a machine-readable `Customer-Ref` trailer, or `null` if absent. PRs are positive integers; SHA values are unique identifiers. Repeated SHA records are ignored after the first; different SHAs for the same PR are invalid.
* Releases are a JSON array such as `[{"name":"v1","released_at":"2026-12-15T00:00:00Z","prs":[123]}]`. The `prs` array is extracted from the customer-facing changelog; listing a PR records shipment, while the customer reference identifies traceable value. Unknown PRs generate warnings. A merge ships at its first listed release. A release before its merge is invalid.
* `--outcomes` accepts any JSON value supplied by the owner and copies it verbatim; no revenue is inferred. Do not include personal data in inputs or outcomes.
* Timestamps require ISO 8601 date and time with seconds and `Z` or numeric offset. Records after `--as-of` do not enter the report's counts. Use a consistent historical dataset when comparing runs.

## Interpretation

The current and previous windows have equal length, default 90 days, and are open at the start and closed at the end. Realization is the number of customer-referenced merges in that cohort shipped by the window end divided by all merges in the cohort; it is null when there are no merges. `untracedShare` uses that same denominator. Unshipped inventory includes all merges through the snapshot, even older ones; age is elapsed 24-hour days. Inventory p50/p85/max use nearest rank. Release batch lag statistics measure merge to first release, with the batch size counting known newly shipped merges. The dashboard's reference line is the nearest-rank median interval between releases.

The release-batch constraint signal is true when inventory p85 increases and realization falls between the previous and current snapshots. It is null if either comparison is unavailable, and is a prompt for investigation rather than proof of causation. The hold-merges note suggests inspecting release readiness and untraced inventory before creating more work; it does not impose a gate. Warnings identify unknown changelog PRs. Outcome data is passed through unchanged.
