# Validated Micro-Tool Specification Backlog

This batch publishes six validated specifications from the approved request. At publication start, six open `flow-tool-ready` issues left six slots under the approximate 12-item buffer.

| Slug | Title | CRT | Specification |
| --- | --- | --- | --- |
| `state-time-ledger` | State-Time Ledger: where review-constraint PR-hours sit, and how much WIP no review board counts | U1a, U1b, E2, E3, R2, U14, U15 | [spec](state-time-ledger.md) |
| `evidence-head-binding` | Evidence Head Binding: does the verification evidence a review request cites still describe the head the reviewer will read? | E15, U13, E7, E8, GUIDE §7 | [spec](evidence-head-binding.md) |
| `drum-migration-watch` | Drum Migration Watch: has the constraint moved, and does the freeze plan still point at the right queue? | R20, R21, E40, U2, U5, U1, U1a, U1b, C19, U15 | [spec](drum-migration-watch.md) |
| `request-lineage-coverage` | Request Lineage Coverage: how much merged work can be traced to a customer request, and whether the untraced work is systematically larger or slower | C19, U15, R13, E50, E51 | [spec](request-lineage-coverage.md) |
| `approval-carry-over-ledger` | Approval Carry-Over Ledger: which post-approval changes keep the approval, which need a re-review, and how much review capacity rebase churn burns by risk tier | E14, E11, R3, R7, U6, U8 | [spec](approval-carry-over-ledger.md) |
| `suppression-accretion-ledger` | Suppression Accretion Ledger: how much of the codified check net is quietly switched off, and how fast agent changes add exemptions | C20, C21, E10, E11, U15 | [spec](suppression-accretion-ledger.md) |

## Batch 2026-12-31 22:12 UTC

The six full specifications are linked above. Six matching `flow-tool-ready` GitHub issues are created for the available buffer slots. A `flow-builder` run is started after publication.

## Earlier published specifications

The immediately preceding validated batch is published in PR #215: `review-wait-survival`, `scope-drift-gate`, `freeze-set-robustness`, `fix-origin-attribution`, `control-escape-attribution`, and `check-backtest-replay`. Earlier batches are referenced by their existing specification PRs and tracked in the `flow-ideation-atlas` Knowledge item.
