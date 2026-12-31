# Constraint Buffer Fever Chart

Measure consumption of the release-to-review buffer, see the trend, and relate it to customer-visible delivery. The review queue is the drum; release of work is the rope. This measures work items and queues, never people.

## Run

Requires Node.js; no packages or network are needed.

```sh
node tools/buffer-fever-chart/cli.mjs --demo
node tools/buffer-fever-chart/cli.mjs --demo --json
node tools/buffer-fever-chart/bin/fever.mjs items.json --buffer-hours 24 --planned-offset-hours 2 --window-days 14 --format json --html report.html
node --test tools/buffer-fever-chart/test.mjs
```

`--help` lists options. `--zone-green` and `--zone-red` override the default fractions. Exit status is 0 for a report, 1 for invalid input/options or an I/O error, and 2 for an empty input array. Identical input and options produce identical JSON. HTML output contains only the report and item IDs with release times, not extra input fields.

Open `index.html` (or `ui/index.html`) directly in a browser; load an existing JSON export or the sample. Everything runs locally. Buffer, offset, and window controls recalculate the chart. An exported `--html` report opens with its result already displayed. To regenerate both standalone pages after editing shared analysis, run `node tools/buffer-fever-chart/build-ui.mjs`.

## Input

Supply a JSON array produced from existing git/PR and changelog data, with one object per item:

```json
[{"id":"PR-42","released_at":"2026-01-01T00:00:00Z","reached_review_at":"2026-01-01T08:00:00Z","merged_at":"2026-01-01T12:00:00Z","shipped_at":"2026-01-02T00:00:00Z","changelog_ref":"release-1-entry-3"}]
```

IDs must be unique strings or safe integers. Release and review timestamps are required; timestamps must include a timezone and be chronological. `merged_at`, `shipped_at`, and `changelog_ref` may be null or omitted; a shipment requires a merge timestamp. A changelog reference should identify a customer-visible entry derived from the changelog naming that merged PR. The tool does not infer a link where one is absent. Additional input fields are ignored. No manually filed signals or person-level fields are required. Fixtures show steady flow, a batch spiral, missing value links, and no items.

## Calculation and interpretation

* Penetration is `max(0, (review time − release time − planned offset) / buffer)` in hours. Green is at most 1/3, yellow is above 1/3 through 2/3, and red is above 2/3. Penetration may exceed 100%.
* The default buffer is the nearest-rank p80 of release-to-review elapsed hours over all supplied items. If that percentile is zero, the fallback is one hour to avoid division by zero. Supply a stable planned buffer for meaningful comparisons over time; recalculating p80 as congestion rises can hide deterioration.
* Windows are fixed, UTC, epoch-aligned `--window-days` intervals (14 days by default), inclusive at start and exclusive at end. Each item contributes to its release window. The timeline extends through the latest release or shipment; gaps are retained with null shares. This makes repeated runs independent of the current clock.
* `value_red_share` is red items with a nonempty changelog reference divided by all items with a reference in the release window; it is null when there are none. `shipped_value_from_red` counts distinct referenced entries from red items in the window in which they shipped, even when their release was earlier. A reference is a customer-value proxy, not proof of realized outcomes; unlinked shipments cannot be counted.
* If the last two consecutive windows both have red share at least 0.33, hold starts. If both are at most 0.10, release one permit. Otherwise hold steady. An empty or shipment-only window has no red share and cannot satisfy either rule. These are queue-level recommendations, not automatic actions.

The per-window `n` is the denominator for shares, not a throughput goal. The shipped value count is customer-visible entries, not PR volume.

## Why this helps

Unpaced starts (R20/R21) can grow work in process and local PR output (E40) faster than the review drum can absorb it. Waiting encourages larger batches (U2/U5), further consuming review capacity. Buffer penetration makes that queue pressure visible early enough to subordinate starts to the constraint. Pairing red share with linked, shipped changelog entries asks whether strained flow is producing customer-visible outcomes, rather than rewarding inventory. The chart does not choose which work to freeze or estimate review latency from change size.
