# Freeze Effect Ledger

A retrospective audit of a declared WIP freeze. R20 and R21 describe unpaced starts and the need to subordinate release to the constraint; E40 is excess PR inventory; U2 and U5 describe larger batches and longer review waits. Reducing WIP is useful only when flow improves without sacrificing throughput tied to a customer request, hypothesis, or outcome. This ledger compares those outcomes and exposes starts that bypass the pre-freeze ceiling. It does not select releases, measure people, or require manual filing.

## Run

Requires Node.js 18 or later; no packages. From the repository root:

```sh
node tools/freeze-effect-ledger/cli.mjs --demo
node tools/freeze-effect-ledger/cli.mjs --items items.jsonl --freeze freeze.json --json
node tools/freeze-effect-ledger/bin/freeze-effect-ledger.mjs --items items.json --freeze freeze.json --html report.html
node --test tools/freeze-effect-ledger/test.mjs
```

`--window-days N` overrides the declaration. `--help` lists options. Exit codes: 0 for RELIEVED and NO_EFFECT, 1 for INVENTORY_RELOCATED, LEAKED, or INSUFFICIENT_DATA, and 2 for invalid input or usage. Open `index.html` or `ui/index.html` directly via `file://` to explore the embedded example or load the two machine-readable files locally. `--html` creates a portable report containing only aggregate results; input remains on the device.

Items are a JSON array or JSONL, one object per item: `id` (unique nonempty string), `start_ts` and `finish_ts` (ISO timestamps with timezone; null finish for open items), `outcome` (`merged`, `abandoned`, `open`), and `customer_link` (nonempty string or null). Closed items require a finish at or after the start. Only these fields are accepted; person fields and all other unknown fields are rejected without printing metrics. Freeze JSON contains `declared_at`, optional `window_days` (default 28), and optional `frozen_ids`. Declared IDs must be unique, known, and open immediately before the declaration. When omitted, the oldest 25% of open items are selected, rounded up. The fixtures contain both input objects for reproducible examples; split their `items` and `freeze` properties into separate files for the CLI.

## Definitions

The pre and post windows are equally long, `[declaration − window, declaration)` and `[declaration, declaration + window)`. WIP is the time-weighted average number of started, unfinished items, including items later abandoned; the pre-freeze ceiling is the maximum concurrent WIP during the pre window. At a shared timestamp finishes precede starts. Leakage counts each post-window start whose resulting WIP exceeds that ceiling, even if the ceiling was already exceeded. Frozen fates are measured at the end of the post window, with finishes at the boundary treated as still open.

All-item throughput counts merged finishes per day, and all-item lead time is Little's Law W = average WIP / merged throughput. Customer-linked throughput counts only merged items with a link; customer-linked lead time is the mean observed start-to-finish duration among those merges, not total WIP divided by linked throughput. This avoids attributing unlinked inventory to linked items. The two lead-time measures have different populations and estimators. Zero-denominator values are reported as zero; verdicts require at least eight merges and one linked merge per window, so missing customer evidence cannot imply success. Estimates describe the supplied history and assume it includes all relevant work; they do not establish causation.

Verdicts are applied in order: insufficient data; leakage over 10% of post starts; customer throughput down over 5% or WIP down at least 15% with linked lead-time improvement under 5% (inventory relocated); all-item W down at least 15% with linked throughput retained (relieved); otherwise no effect. The final fallback includes WIP increases or decreases outside 15% that meet no other rule, because the specified verdict set has no separate deterioration category. The receipt records thresholds and window choices. Anonymous item IDs are used only to select and track frozen items; reports do not include IDs or customer links.
