# Freeze Sunk-Review Curve

A local, zero-dependency snapshot analysis for deciding how much work to freeze. R20/R21's unpaced starts increase inventory (E40); batching and long review queues reinforce U2/U5. Freezing work can relieve the queue, but strands review investment and can remove customer-linked work. This curve shows both costs at each candidate freeze level, supporting constraint-first release decisions rather than optimizing PR volume. It is distinct from freeze effect tracking: this is a prospective sweep of sunk review investment, not a measurement of a freeze already imposed.

## Use

Node.js 18 or newer:

```sh
node tools/freeze-sunk-review-curve/cli.mjs --demo
node tools/freeze-sunk-review-curve/cli.mjs --input snapshot.json --format json
node tools/freeze-sunk-review-curve/freeze-sunk-review-curve.mjs --input snapshot.json --fractions 0,10,20,30,40,50 --sunk-round-threshold 2 --html curve.html
node --test tools/freeze-sunk-review-curve/test.mjs
```

`--json` aliases `--format json`; `--help` lists options. Invalid data or I/O exits 1, bad usage exits 2. HTML export embeds the snapshot locally, so treat the exported file as sensitive. Open `index.html` directly over `file://`, pick or drop JSON, adjust the threshold with arrow keys, and press Enter or Run. The table provides the chart's text alternative. No data is sent to a server.

## Input

Export the existing MR/PR snapshot externally with glab/git or another adapter; this tool makes no network calls and requires no new manual fields. See `fixtures/balanced.json` for the exact schema: `as_of` and each `opened_at`/event `at` are ISO timestamps with timezone; each stream has a unique `stream_id`, nonnegative integer `lines_changed`, `customer_ref` (a nonempty machine-readable label or commit-trailer value, or null), boolean `kit_complete`, and `review_events` with `kind` of `review_requested`, `changes_requested`, or `approved`. Events must fall within the snapshot lifetime. Only the documented keys are accepted, recursively: person keys and other unexpected keys fail with their path. A customer reference indicates linkage, not proven customer value.

## Calculation

Each `changes_requested` event counts as one sunk round. Requests and approvals are retained as context but do not by themselves represent a bounced round. The remaining review-cost proxy is `1 + lines_changed / 100 + sunk rounds`; it is not measured future effort. The priority score is 1 divided by that proxy for a linked stream, or zero for an unlinked stream. Freeze lowest scores first, with stream ID as deterministic tie-breaker. Complete-kit streams with sunk rounds **greater than** the threshold are protected; incomplete kits are eligible regardless of investment. At each percentage, freeze up to `floor(total * fraction / 100)` eligible streams. Notes disclose protected counts and any shortfall.

Customer shares are the proportion of streams within the frozen or active group that have a reference. Empty groups have null share. If no streams have references, both shares and the knee are null: absence of references is not evidence of zero customer value. The knee is the first sweep point where the active share has fallen more than 10 percentage points below the original baseline **and** the increase in stranded rounds since the previous point exceeds the increase in frozen stream count. Otherwise it is null. This discrete, unit-based heuristic depends on sweep spacing and is not an estimate of time saved; compare choices with real queue and customer evidence.

Fixtures cover balanced, all-kitted, high-bounce, and unlinked snapshots, with deterministic expected JSON. A complete-kit/no-bounce population strands no rounds. The balanced example has a knee at 25%, close to the 20% planning scenario. The high-bounce example demonstrates high stranding, not a measured causal forecast.
