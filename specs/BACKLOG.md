# Validated Micro-tool Specification Backlog

Specs in this backlog are validated candidates for isolated tools under `tools/<slug>/`. Each tool should measure shared queues, stages, releases, or customer outcomes and must not rank individuals.

| Slug | Title | CRT nodes | Issue |
|---|---|---|---|
| wait-mass-pareto | Wait Mass Pareto: which PRs own the review-queue hours, and is the median hiding them? | U1a, U1b, E2, E3, R2, U14 | [#162](https://github.com/kesor/islo-hackathon/issues/162) |
| kit-retrofit-clock | Kit Retrofit Clock: is the full kit already attached when review is first requested, or retrofitted after the review constraint has been consumed? | E15, U13, E7, E8, E11 | [#163](https://github.com/kesor/islo-hackathon/issues/163) |
| freeze-sunk-review-curve | Freeze Sunk-Review Curve: how much review capacity each freeze fraction strands, and where the customer-linked share breaks | R20, R21, E40, U2, U5 | [#164](https://github.com/kesor/islo-hackathon/issues/164) |
| contract-rework-ratio | Contract Rework Ratio: how much of each release's customer-visible surface change is re-work of a surface changed in the last N releases, against surface that was genuinely new | C19, U15, R13, E50, E51 | [#165](https://github.com/kesor/islo-hackathon/issues/165) |
| tier-policy-shift-replay | Tier Policy Shift Replay: which merged changes move tier under a proposed risk-policy edit, and does the edit grade its own PR? | R1, R3, R6, R7, U6, E2, E14, E11 | [#166](https://github.com/kesor/islo-hackathon/issues/166) |
| workaround-stock-flow | Workaround Stock Flow: how long anti-pattern debt stays in the tree, and how fast agents add it | C20, C21, E10, E11, U13 | [#167](https://github.com/kesor/islo-hackathon/issues/167) |

See individual spec files for mechanisms, inputs, CLI contracts, privacy constraints, and acceptance criteria.
