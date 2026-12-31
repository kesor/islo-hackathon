# Start-Finish Ledger

An aggregate, local ledger for seeing unlanded starts, restart review effort, and the gap between observed flow and Little's Law. It uses work keys, never individual scores or names. No dependencies beyond Node.js; input is read only.

## Run

```
node tools/start-finish-ledger/cli.mjs --demo
node tools/start-finish-ledger/cli.mjs --demo --json > ledger.json
node tools/start-finish-ledger/bin/sfl.mjs --events events.json --since 2026-01-01T00:00:00Z --until 2026-02-01T00:00:00Z --format json
node tools/start-finish-ledger/bin/sfl.mjs --git /path/to/repo --format text
node --test tools/start-finish-ledger/test.mjs
```

Formats are `text`, `json`, and `html`; `--json` is shorthand. Open `index.html` locally and upload or drop **CLI JSON output** to sort the table and inspect the chart. It does not upload data. Git and event files can be combined, but Git-derived records and event records can overlap: remove duplicates upstream or use one source. `--key-regex` changes the default `([A-Z]+-\d+|#\d+)`; the first capture group, or the whole match if no group, is the displayed key. Keys themselves must not contain personal information. Exit codes: 0 success, 1 invalid arguments, file, events, regex, or window, 2 residual outside tolerance. Output is still written on exit 2.

## Input and counting

An event file is a JSON array, or `{ "since": "...", "until": "...", "events": [...] }`. Each event has an ISO `timestamp`, `type`, and a key in `key`, `branch`, `title`, or `changelog`. Supported types: `branch_push`, `opened`, `reopened`, `resubmitted`, `review_requested`, `changes_requested`, `closed`, `merged`. Supply machine-derived events once each. The first four types count as starts; a reopened PR adds one start, not an additional opening. A re-created PR is another `opened`; a review-bounced resubmission is `resubmitted`. A branch push and PR opening for the same attempt should not both be supplied. Closed without merge is not a landing and remains open inventory. Every merged event is a landing. Per key, open starts are `max(0, starts − landings)`; excess landings do not create negative inventory. Keyless events are counted separately, excluded from flow and freeze candidates, and never echoed.

`changes_requested` may carry a nonnegative `review_minutes` derived from existing review telemetry. Minutes after the second or later start are summed as restart review minutes; absent minutes contribute zero, not an estimate. This is review effort, not elapsed review wait. A `merged` event may carry boolean `customer_linked` and `repair`; linked non-repair landings are value throughput and repair landings are reported separately. Never-landed starts are inventory and may indicate failure demand, but are not automatically classified as failures. Omitted metadata is unknown, not proof of no customer value. The output contains only derived keys, counts, and dates; arbitrary input fields including person identifiers are discarded.

Git mode infers a start from each current local or remote branch ref's creator date and a landing from each merge commit subject/date in `git log --all`. These are approximations: Git cannot recover first push, deleted branches, PR review events, customer linkage, or distinguish duplicate refs and unrelated merge subjects. Use normalized PR events for accurate counts; do not treat inferred results as complete history. By default the window begins at the epoch and ends at execution time; provide both bounds for reproducibility. Events at `since` are included and events at `until` excluded. Earlier starts establish opening inventory.

## Flow interpretation

Weekly throughput counts keyed merges within the window. Mean lead time is FIFO start-to-merge time for matched window landings, including starts before the window. Observed WIP is the time-weighted average of open starts throughout the window. The residual is observed WIP minus weekly throughput × mean lead time in weeks; relative residual divides its absolute value by the larger of observed WIP, predicted WIP, and 1. Default tolerance is 0.25 (`--tolerance` overrides it). With no matched landings the residual is unknown and status is insufficient data. The demo deliberately uses tolerance 1 so it runs successfully while exposing its substantial residual; use `--tolerance 0.25` to flag it. Transient windows, incomplete history, and unmatched merges violate steady-state/completeness assumptions; a residual is a diagnostic, not proof of causation.

Freeze candidates are the bottom quarter of keyed items with open starts, ordered by youngest oldest-open start, then fewest starts invested, then key; ties use key order. This is a review list, not an automatic freeze. Compare total open starts with the review constraint's locally chosen drain buffer before admitting more work; this tool does not guess that buffer.

`small-repo.json` has 12 keys, 31 starts, 9 landings, and five restarts on WK-1 (45 restart review minutes). `little-law.json` approximates a steady WIP of one; `no-key.json` demonstrates exclusion. R20/R21 and E40 describe unpaced starts and excess inventory; E15/U13 describe avoidable review restarts, and U2 links waits to larger batches. Making those queues visible supports pacing to the review constraint rather than optimizing PR output. Customer-linked non-repair landings connect that constraint to customer value; they are not revenue measurement.
