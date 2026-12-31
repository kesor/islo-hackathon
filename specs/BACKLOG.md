# Validated Micro-tool Specification Backlog

Specifications are proposals published for review and implementation through GitHub issues, not merged implementations.

| Slug | Title | CRT focus | Issue |
| --- | --- | --- | --- |
| `first-touch-clock` | First-Touch Clock: human-only review wait with bot-masking and draft-clock correction | U1a, U1b, E2, E3, R2, U14 | #100 |
| `kit-claim-resolver` | Kit Claim Resolver: Do the PR's Own Verification Claims Survive Contact With the Diff, CI Record, and Tracker? | E15, U13, E7, E8 | #101 |
| `merge-wave-pacer` | Merge Wave Pacer: Arrival Burstiness and Rope Ceiling at the Review Constraint | R20, R21, E40, U2, U5 | #102 |
| `demand-mix-control-chart` | Demand Mix Control Chart: did the failure-demand share of merged work shift after a pre-registered change, or is it noise? | C19, U15, R13, E50, E51 | #103 |
| `approval-tier-receipt` | Approval-Tier Receipt: does the approved risk tier still cover the tree that merged? | R1, R3, R7, U6, E14, E11 | #104 |
| `agent-copy-amplifier` | Agent Copy Amplifier: how far a workaround spreads through agent-authored commits, and the review failure demand it creates | C20, E10, E11, U13 | #105 |
| `bounce-state-clock` | Bounce State Clock: which side of the review ping-pong holds the PR (author fix queue vs reviewer re-review queue), aggregated without naming people | U1a, U1b, E2, E3, U13, R2, U14 | #113 |
| `kit-slot-bounce-pareto` | Kit Slot Bounce Pareto | E15, U13, E7, E8 | #114 |
| `batch-spiral-monitor` | Batch Spiral Monitor: is batch size rising with review wait across merged-PR windows, split by customer-linked versus failure-demand work? | U2, U5, U1, R20, R21, E40, E11 | #115 |
| `sunset-clock` | Sunset Clock: does feature work reach customers before its sunset deadline? | C19, U15, R13, E50, E51 | #116 |
| `post-approval-hunk-authority` | Post-Approval Hunk Authority: which merged lines no reviewer saw, and how they got there | R1, R3, R7, U6, E14, E11 | #117 |
| `mechanical-comment-share` | Mechanical Comment Share: how much review attention goes to points a configured check already covers | C20, C21, E10, U10, U1 | #118 |

Each linked spec contains its mechanism, customer-value link, inputs, CLI/output contract, UI requirements, acceptance criteria, and known boundaries. Specs derive signals from machine-readable artifacts and report flow outcomes without individual rankings.
