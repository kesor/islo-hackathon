# Drum–Buffer–Rope WIP pacer

Pace starts against the review constraint using existing work-item records. The drum is the constraint's weekly capacity; its protective buffer is `ceil(capacity / 7 * bufferDays)`. The rope permits starts only while both buffer and WIP cap have room. When WIP exceeds the cap, the lowest-priority quarter of active work is identified for freezing, limited to work upstream of the constraint. Keep priority is further along, outcome-linked, then oldest, with ID as a deterministic tie-breaker. No work at or past the constraint is frozen.

This addresses unpaced starts (R20/R21) and excess PR inventory (E40), making space for the constrained review queue. Outcome-linked WIP and delivery rates expose the gap between local output and customer outcomes (U15/C19). This is a planning signal, not a measure of individual performance. Freezing is a recommendation, not an automated change to work items.

## Run

Requires Node.js, no packages. From the repository root:

```sh
node tools/dbr-wip-pacer/cli.mjs --demo
node tools/dbr-wip-pacer/cli.mjs fixtures.json --json
node --test tools/dbr-wip-pacer/test.mjs
```

Open `index.html` or `ui/index.html` in a browser, then load the supplied `fixtures/work-items.json` or paste an exported JSON document and select Calculate. Everything runs locally. The CLI also supports `--help`; a missing file argument exits 2, other errors exit 1.

## Input

See the fixture for a complete example. Export machine-readable records into a JSON object containing:

- `asOf`: reporting date in `YYYY-MM-DD` or UTC ISO timestamp format.
- `stages`: unique ordered stage names, upstream to downstream; `constraint` must name one of them.
- `constraintCapacityPerWeek` (positive number), `bufferDays` (nonnegative number), and optional integer `wipCap` (default buffer plus capacity). Optional `windowDays` (default 28) and `staleDays` (default 5).
- `items`: unique string `id`, `stage`, `startedAt`, `updatedAt`, and optional `outcome` (a truthy customer outcome link or identifier). A record with `deliveredAt` is delivered rather than active and only requires an ID, delivery date and optional outcome. Dates use the format above. Extra fields are ignored and never returned.

Unknown active stages are reported as skipped and excluded from calculations. Future active dates are invalid. A delivered item counts if its delivery time is after `asOf - windowDays` and at or before `asOf`; future and older deliveries are excluded. Stale means last update is at least `staleDays` old. WIP and queue counts exclude skipped records. The tool does not fetch sources; generate the export from existing artifacts rather than asking people to file new data.

Lead time applies Little's Law to all active WIP and all deliveries in the trailing window: `WIP / (deliveries / windowDays)` days. Zero deliveries produce an unavailable estimate. Outcome throughput is separately reported for linked deliveries; an observed trailing rate is an estimate, not a forecast. Fractional rates and transient WIP can make this estimate volatile.
