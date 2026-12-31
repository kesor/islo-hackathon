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
| `approval-dwell-clock` | Approval Dwell Clock: the hidden third queue between approval and merge, with stale approved-idle board | U1a, U1b, R2, U14, E2, E3, U15 | [#54](https://github.com/kesor/islo-hackathon/issues/54) |
| `intent-diff-gap` | Intent-Diff Gap: Declared-Scope vs Diff Pre-Review Gate with Held-Back Round Receipt | E15, U13, E7, E8 | [#55](https://github.com/kesor/islo-hackathon/issues/55) |
| `buffer-fever-chart` | Constraint Buffer Fever Chart: Start-Release Penetration per Item and Customer-Outcome Realization | R20, R21, E40, U2, U5 | [#56](https://github.com/kesor/islo-hackathon/issues/56) |
| `throughput-spend-ledger` | Throughput-Spend Ledger: cleared customer requests per unit of AI and CI spend, with failure-demand spend carved out | C19, U15, R13, E50, E51 | [#57](https://github.com/kesor/islo-hackathon/issues/57) |
| `tier-escape-ledger` | Tier Escape Ledger: per-risk-tier escape rate from merged history, with a pre-committed ceiling verdict for automated low-tier gates (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence) | R1, R3, R7, U6, E14, E11, U15, C19 | [#58](https://github.com/kesor/islo-hackathon/issues/58) |
| `check-weakening-sentinel` | Check-Weakening Sentinel: green-by-weakening merges and their realized value | C21, C20, E10, E11, U15 | [#59](https://github.com/kesor/islo-hackathon/issues/59) |

Each linked spec file contains its validated mechanism, customer-value link, input contract, CLI/output behavior, UI requirements, acceptance criteria, and deduplication/limits where supplied. These specs derive signals from existing machine-readable artifacts and emit team/flow measures without individual rankings.
