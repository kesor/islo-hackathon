# Freeze Thaw Drift

Freeze a portion of open work while exposing the batch and overlapping mainline churn each frozen branch will carry when resumed. This is a decision aid, not an automatic freeze or a prediction of merge conflicts.

## Use

Requires Node.js (no packages). From the repository root:

```sh
node tools/freeze-thaw-drift/cli.mjs --demo
node tools/freeze-thaw-drift/cli.mjs --json path/to/snapshot.json
node tools/freeze-thaw-drift/cli.mjs --help
node --test tools/freeze-thaw-drift/test.mjs
```

The CLI emits JSON by default; `--json` is optional. `freeze-thaw-drift.mjs` is also an entry point. Exit codes: 0 success, 1 invalid input or unreadable file (JSON `ok: false` with errors), 2 usage. Open `index.html` directly in a browser to inspect the demo or load an existing JSON snapshot locally; no data is uploaded. The page is standalone and embeds the same evaluator and demo as the CLI. If editing `core.js` or the fixture, update the embedded copies in `index.html` too.

## Snapshot and calculation

See [fixtures/sample.json](fixtures/sample.json). The snapshot contains `as_of`, optional `freeze_fraction` (default 0.25), optional `thaw_ceiling_lines` (default 240), and `items`. Each item needs a unique string `id`, `customer_link` (nonempty string or null), `started_at` date or timestamp, `progress` from 0 to 1, nonnegative integer `lines_changed`, unique touched `files`, and `main_churn_lines`, a mapping of paths to nonnegative integers of mainline churn since that branch's base. Supply this machine-derived snapshot from existing work and git artifacts; this version does not extract git data itself.

Items sort unlinked first, then ascending progress, newest start, and ID. The freeze target is the ceiling of fraction times item count. For each selected item, thaw lines equal its own changed lines plus positive churn on its touched paths only; those paths are reported as `conflict_files` as an overlap signal, not proven conflicts. More than the ceiling calls for `rebase-and-split-before-freeze`; overlap at or below it calls for `rebase-before-freeze`; otherwise the item is `freeze-ready`. The total sums estimates per branch, so shared churn can be counted for multiple frozen branches. A zero freeze fraction selects none. Dates should use ISO 8601, preferably timestamps with time zones.

Person fields (`author`, `assignee`, `owner`, `reviewer`, `user`, `login`) are rejected; paths in the churn map are file names, not person fields. No individual scoring is performed.

## Why this helps

R20 and R21 describe unpaced starts and accumulated work: following the CCPM freeze policy reduces active WIP rather than adding more starts (E40). Long waits encourage larger batches (U2), which can worsen review delay (U5). Prioritizing unlinked and less-progressed work for freezing protects customer-linked, near-finished work at the constraint. The thaw estimate makes the future cost visible so teams can rebase or split before freezing and avoid delaying customer-linked releases later. The 240-line threshold is a configurable warning, not a guarantee of review difficulty.
