# Demand Mix Control Chart

Is the failure-demand share drifting out of its normal range, and when did it start?

## Causal and customer-value link

Failure demand consumes the same review and release constraint as value demand. Measure the mix that consumes the constraint and signal when to stop new starts and remove the rework source (DBR, R20/R21), rather than widening review. Value share is the fraction of shipped change whose purpose was new customer-facing capability. A rising failure share means release capacity goes to repairing earlier shipments. Date the shift for comparison with deadlines and releases; do not attribute revenue.

CRT: `C19`, `U15`, `R13`, `E50`, `E51`.

## Inputs and fixtures

Read `git log` on the default branch over a date window: commit subjects, bodies (`Reverts`/`Fixes <sha>`), and changed paths. Optional `--rules` JSON overrides regexes and path globs. Do not read author or email fields.

Fixtures: `steady.log` (exit 0); `step-shift.log` (R1/R2 at week 13–14); `slow-drift.log` (R3, no R1); `volume-spike.log` (5× volume, same share, exit 0); `reverts.log` (revert is failure, original is value); `no-author.log` (output has no author/email/name keys).

## CLI

```text
node tools/demand-mix-control-chart/bin/demand-mix.mjs --repo <path> [--ref <branch>] [--since <date>] [--until <date>] [--period week|day] [--baseline <n> | --baseline-end <date>] [--rules <file.json>] [--format text|json|html] [--out <file>] [--fixture <log.txt>]
```

Invoke git with `execFile` and argument arrays. Exit 0 means no signal; 1 means signal; 2 means usage error or insufficient data.

## HTML

Self-contained SVG page with no external scripts or resource URLs; works from `file://`. Show a p-chart with p-bar and 3-sigma limits, signal markers, a per-period table (`n`, `f`, `p`, value share, gross commits), and legend. Display gross output beside the share.

## Acceptance

- `steady.log`: exit 0, no signals, p-bar within 0.02 of 0.15.
- `step-shift.log`: exit 1; first signal is week 13 or 14; report R1 or R2.
- `slow-drift.log`: report R3 and no R1.
- `volume-spike.log`: exit 0; week-15 gross is at least 4× baseline mean; share stays within limits.
- `reverts.log`: revert is failure, original is value, with no double count.
- Fewer than 3 baseline periods exits 2 with `insufficient baseline`.
- Zero-variance baseline has no signals and says `no variation in baseline`.
- HTML contains `<svg>`, no `<script src`, and no HTTP(S) resource URL.
- JSON has no author, email, or name keys.
- `--rules` changes fixture classification and that change appears in output.
