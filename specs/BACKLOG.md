# Validated Micro-tool Specification Backlog

Specifications are proposals published for review and implementation through GitHub issues, not merged implementations.

| Slug | Title | CRT focus | Issue |
| --- | --- | --- | --- |
| `review-wait-split` | Review Wait Split: T1 queue vs T2 rework, WIP cliffs, public stale-blocker board | U1a, U1b, R2, U14, U2, U5, C26, C15, C9, C19, U15 | #35 |
| `pr-fullkit-gate` | Pre-review full-kit gate for pull requests | E15, U13, E7, E8, C20 | #32 |
| `dbr-wip-pacer` | Drum-Buffer-Rope WIP pacer: freeze candidates and start release from the constraint buffer | R20, R21, E40, U15, C19 | #34 |
| `failure-demand-ledger` | Failure-demand ledger: value vs rework by cause, with check codification status | C19, C20, E15, U13, U15, E40 | #33 |
| `review-routing-split` | Routing Mode Wait Split: is single-reviewer routing the T1 queue? | R2, U1a, U1b, E3, C26, C15, U14 | #41 |
| `co-change-sentinel` | Forgotten Companion Sentinel: history-derived co-change completeness check before human review | E15, U13, E7, E8, E11, U15 | #42 |
| `wip-knee-backtest` | WIP Knee Backtest: empirical CONWIP cap from merged-PR history, with value-throughput knee and starts-to-hold count | R20, R21, E40, U15 | #43 |
| `finished-goods-release-gauge` | Finished-Goods Release Gauge: Merged-but-Unshipped Inventory Age and Customer-Visible Throughput Realization | C19, U15, R13, E50, E51 | #44 |
| `gate-rubber-stamp-audit` | Gate Rubber-Stamp Audit: Does Each Risk Tier's Approval Do Any Review Work? | R1, R3, R7, U6, U1, U15, E14, E11 | #45 |
| `check-codification-lag` | Check Codification Lag — Time from Repeated Correction to Executable Check, Overlaid on the CRT as boxes diagram JSON | C20, C21, E10, E11, U13, E15 | #46 |
| `approval-dwell-clock` | Approval Dwell Clock: the hidden third queue between approval and merge, with stale approved-idle board | U1a, U1b, R2, U14, E2, E3, U15 | #54 |
| `intent-diff-gap` | Intent-Diff Gap: Declared-Scope vs Diff Pre-Review Gate with Held-Back Round Receipt | E15, U13, E7, E8 | #55 |
| `buffer-fever-chart` | Constraint Buffer Fever Chart: Start-Release Penetration per Item and Customer-Outcome Realization | R20, R21, E40, U2, U5 | #56 |
| `throughput-spend-ledger` | Throughput-Spend Ledger: cleared customer requests per unit of AI and CI spend, with failure-demand spend carved out | C19, U15, R13, E50, E51 | #57 |
| `tier-escape-ledger` | Tier Escape Ledger: per-risk-tier escape rate from merged history, with a pre-committed ceiling verdict for automated low-tier gates | R1, R3, R7, U6, E14, E11, U15, C19 | #58 |
| `check-weakening-sentinel` | Check-Weakening Sentinel: green-by-weakening merges and their realized value | C21, C20, E10, E11, U15 | #59 |
| `nudge-ceiling-replay` | Nudge Ceiling Replay: stale-blocker nudge ceiling and customer-linked wait | U1a, U1b, E2, E3, R2, U14, U15, C19 | #67 |
| `kit-gate-hold-ledger` | Pre-Review Gate Two-Sided Ledger: Bounces Prevented vs Clean Work Held | E15, U13, E7, E8, U1, U15 | #68 |
| `rope-pull-test` | Rope Pull Test: are new starts pulled by finished work or pushed? | R20, R21, E40, U2, U5 | #69 |
| `changelog-claim-reconciler` | Changelog Claim Reconciler: release-note claims vs merged value | C19, U15, R13, E50, E51 | #70 |
| `tier-split-evasion` | Tier-Split Evasion Detector: linked sub-threshold changes crossing risk tiers | R1, R3, R7, U6, E14, E11 | #71 |
| `rule-recurrence-ledger` | Rule Recurrence Ledger: correction-check recurrence after introduction | C20, C21, E10, E11 | #72 |
| `blocked-behind-chain` | Blocked-Behind Chain: how much review T1 is dependency wait, not reviewer queue | U1a, U1b, R2, U14 | #80 |
| `kit-rebuild-tax` | Kit Rebuild Tax: reviewer capacity spent rebuilding intent the author did not hand over | E15, U13, E7, E8 | #81 |
| `freeze-effect-ledger` | Freeze Effect Ledger: did the 25% WIP freeze lower lead time and keep customer-linked throughput, or did the work just move? | R20, R21, E40, U2, U5 | #82 |
| `defect-origin-chain` | Defect Origin Chain: which merged changes spawn the repair work that consumes review and CI capacity | C19, U15, R13, E50, E51 | #83 |
| `tested-tree-binding` | Tested-Tree Binding Receipt: does the tree that passed the gate and the tree that merged the same bytes? | R1, R3, R7, U6, E14, E11 | #84 |
| `comment-witness-audit` | Unwitnessed Workaround Ledger | C20, E10, E11, U15 | #85 |

| `little-law-trust-receipt` | Little's Law Trust Receipt: are the review-wait numbers true enough to act on? | U1a, U1b, R2, U14, E2, E3 | #92 |
| `self-rework-yield` | Self-Rework Yield: reviewer-visible rework inside the reviewed window | E15, U13, E7, E8, U1 | #93 |
| `freeze-thaw-drift` | Freeze Thaw Drift: choose WIP to freeze by the batch each branch will carry when thawed | R20, R21, E40, U2, U5 | #94 |
| `release-train-displacement` | Release Train Displacement Meter: how much value-item wait is spent behind failure-demand merges | C19, U15, R13, E50, E51 | #95 |
| `gate-policy-relaxation` | Gate Policy Relaxation Window: did a loosened risk-tier gate leak repairs, and did it carry customer value? | R1, R3, R7, U6, E14, E11 | #96 |
| `check-message-guidance` | Check Message Guidance Audit: does each codified check tell the next agent where to go, and how often it fired on agent-added code | C20, E10, E11, C21 | #97 |

Each linked spec file contains its validated mechanism, customer-value link, input contract, CLI/output behavior, UI requirements, acceptance criteria, and deduplication/limits where supplied. Specs derive signals from existing machine-readable artifacts and emit team/flow measures without individual rankings.
