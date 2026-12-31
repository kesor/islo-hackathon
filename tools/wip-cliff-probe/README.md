# WIP Cliff Probe

This tool looks for a review WIP level where completed work takes more than twice the baseline lead time and the completion rate has stopped increasing. It splits the review delay into T1 (opening to first human action, U1a) and T2 (first action to approval, U1b). WIP and queue-level evidence make the utilization cliff (E2/E3) visible to an end-to-end queue owner (R2), rather than blaming individuals for systemic waits (U14). Use the ceiling as a hypothesis for a shared WIP policy, then observe customer outcomes; correlation is not proof of causation.

## Run

Requires Node.js only. Open `index.html` directly in a browser for an offline interface; choose or drop the MR export, and optionally choose the changelog tag list. Arrow keys move between bins; Enter pins the current bin. Sliders recompute locally. No data leaves the device.

```sh
node tools/wip-cliff-probe/cli.mjs --demo
node tools/wip-cliff-probe/src/cli.mjs --input export.json --changelog tags.json --window-days 90 --min-n 8 --tolerance 0.15 --format json
node --test tools/wip-cliff-probe/test.mjs
```

`--json` abbreviates `--format json`; `--help` lists options. CLI exits 0 for a report, including insufficient data; 1 for invalid input or files, 2 for usage errors. Text displays up to 10 bins and 10 stale items; JSON retains all bins and scatter points.

## Input and customer value

Export existing MR events into a JSON array; all fields below are required, with absent events as `null`. Times must be ISO-8601 UTC (`Z`) and ordered. `iid` is a unique positive integer or nonempty string; `area` is a nonempty string. Unknown fields, including people fields, are rejected.

```json
[{"iid":1,"opened_at":"2026-01-01T00:00:00Z","first_human_touch_at":"2026-01-01T06:00:00Z","approved_at":"2026-01-01T12:00:00Z","merged_at":"2026-01-02T00:00:00Z","closed_at":null,"release_tag":"v1","area":"product"}]
```

The optional changelog JSON is an array of release tags extracted from customer-facing changelog entries, for example `["v1"]`. A tag alone is not evidence of a customer-facing release: only merged MRs whose tag occurs in that array count as customer-linked; all other merged MRs are inventory. This is a release-link proxy, not proof that a customer benefited or revenue grew. Extract data from existing MR/event exports and changelog artifacts; the tool does not request manual issue forms or calculate person-level metrics.

## Measurement choices and limitations

The observation window ends at the latest event in the export (the epoch for an empty export), making reruns deterministic. Use `--as-of 2026-12-31T00:00:00Z` to include time after the latest event; it must not precede any event. Supply **all** MRs overlapping the window and arrivals needed to reconstruct their arrival WIP, including still-open and closed-unmerged records. Incomplete history biases WIP and rates. A window includes merges after its start through its end. WIP at arrival includes the incoming MR and all simultaneous arrivals, excluding departures at that instant; open and unmerged closed items contribute until their closing time. Lead time is opening to merge, in calendar days; T1 and T2 use available events. Merges require both touch and approval timestamps.

Each bin's throughput is its merge count divided by total time the system spent at that WIP during the window, expressed per week. This is a descriptive exposure-normalized rate, not a causal or capacity estimate: arrivals before the window and merges after the WIP level changes can introduce boundary and cohort mismatch. The baseline is the lowest WIP bin with at least `min_n` merges and nonzero exposure. Eligible bins are sorted by WIP; a cliff is the first above baseline with median lead over twice baseline and throughput no higher than the preceding eligible bin; that preceding eligible bin is the ceiling. Sparse bins are excluded from both comparisons. No qualifying baseline yields `insufficient_data`; no detected cliff does not prove safety.

Little's Law compares time-weighted mean WIP over the window with merges/day multiplied by mean completed lead time. Relative residual is `abs(L - λW)/L` (zero if both are zero). A residual above tolerance is flagged as possible right-censoring; open work, closed-unmerged work, changing load, and window boundary/cohort effects can all cause discrepancies. The stale board is the ten oldest open items as of the window end, with IID, age, and stage only. These diagnostics do not correct censoring or establish stationarity.
