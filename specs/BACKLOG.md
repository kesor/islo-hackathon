# Validated Micro-Tool Specification Backlog

This batch adds six validated specifications from the approved request. The six existing open `flow-tool-ready` issues leave room under the approximate 12-item buffer.

| Slug | Title | CRT | Specification |
| --- | --- | --- | --- |
| `review-wait-survival` | Review Wait Survival: censored first-touch curves for the review constraint | U1a, U1b, E2, E3, R2, U14 | [spec](review-wait-survival.md) |
| `scope-drift-gate` | Scope Drift Gate: does the declared intent cover what the diff touches, before review consumes capacity? | E15, U13, E7, E8, GUIDE §7 | [spec](scope-drift-gate.md) |
| `freeze-set-robustness` | Freeze Set Robustness: which WIP to freeze is stable under ranking noise, and which is a coin flip | R20, R21, E40, U2, U5 | [spec](freeze-set-robustness.md) |
| `fix-origin-attribution` | Fix-Origin Attribution: which upstream changes create the failure demand that merges back into the value stream | C19, U15, R13, E50, E51 | [spec](fix-origin-attribution.md) |
| `control-escape-attribution` | Control Escape Attribution: which change-control stage let each shipped defect through | R1, R3, R6, R7, U6, E14, E11 | [spec](control-escape-attribution.md) |
| `check-backtest-replay` | Check Backtest Replay: would a proposed check have caught the corrections it claims to codify, and how many clean merges would it have blocked? | C20, C21, E10, E11, U13, R1 | [spec](check-backtest-replay.md) |

## Batch 2026-12-31 22:01 UTC

Full validated specs are in the linked Markdown files. Earlier batches are tracked in the existing GitHub specification PRs and the `flow-ideation-atlas` Knowledge item.
