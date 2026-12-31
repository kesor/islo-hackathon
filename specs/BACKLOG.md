# Validated Micro-tool Specification Backlog

Specs in this backlog are validated candidates for isolated tools under `tools/<slug>/`. Each tool should measure shared queues, stages, releases, or customer outcomes and must not rank individuals.

| Slug | Title | CRT nodes | Issue |
|---|---|---|---|
| owner-lane-idle-gap | Owner Lane Idle Gap: queued review demand vs idle approver capacity per CODEOWNERS area | U1a, U1b, R2, U14, C11 | [#144](https://github.com/kesor/islo-hackathon/issues/144) |
| review-reading-budget | Review Reading Budget: how many changed lines a reviewer must read with no pinning evidence before the review starts | E15, U13, E7, E8, E11 | [#145](https://github.com/kesor/islo-hackathon/issues/145) |
| batch-cap-backtest | Batch Cap Backtest: what a diff-size cap at the review constraint would have done to merged-history review waits and customer-linked lead time | R20, R21, E40, U2, U5, U1, E11 | [#146](https://github.com/kesor/islo-hackathon/issues/146) |
| shipped-defect-dwell | Shipped Defect Dwell: customer-exposed defect-days per release, beside the value that shipped in the same releases | C19, U15, R13, E50, E51 | [#147](https://github.com/kesor/islo-hackathon/issues/147) |
| retro-sample-plan | Retrospective Sample Plan: seeded, reproducible sample of low-tier merges and the minimum n that backs an automated-gate claim | R1, R3, R7, U6, E14, E11 | [#148](https://github.com/kesor/islo-hackathon/issues/148) |
| rule-channel-ledger | Correction Channel Ledger: do prose rules or executable checks stop the repeat? | C20, C21, E10, E11, E8 | [#149](https://github.com/kesor/islo-hackathon/issues/149) |

See the individual spec files for mechanisms, inputs, CLI contracts, privacy constraints, and acceptance criteria.
