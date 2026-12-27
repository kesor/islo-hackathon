# Micro-Tool Spec Backlog

- **Line Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **Specs Indexed:** 6

| Slug | Title | CRT Coverage | Spec |
| --- | --- | --- | --- |
| `dbr-release-rope` | DBR Release Rope: Constraint-Paced WIP Freeze & Start-Permit Board | `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]` | [specs/dbr-release-rope.md](dbr-release-rope.md) |
| `exemplar-quarantine` | Exemplar Quarantine Radar — Quarantine the Workaround Before the Agent Copies It (CRT C20 → E10 → E11) | `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]` | [specs/exemplar-quarantine.md](exemplar-quarantine.md) |
| `full-kit-gate` | Full-Kit Gate: Pre-Review Packet Verifier with Evidence Freshness Binding, Test-Delta Coupling and a Rolled Throughput Yield Receipt | `E15`, `U13`, `E7`, `E8`, `U1b`, `E40`, `C19` | [specs/full-kit-gate.md](full-kit-gate.md) |
| `gate-stratifier` | Gate Stratifier — Deterministic Blast-Radius Tiering with a Pre-Committed Seeded Acceptance Sampler (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence) | `R1`, `R3`, `R6`, `R7`, `U6`, `U1`, `E15`, `U13`, `E14`, `E11` | [specs/gate-stratifier.md](gate-stratifier.md) |
| `review-wait-ledger` | Review Wait Ledger — T1/T2 Turn Clock and Public Stale-Queue Broadcast | `R2 (Unowned queue — nobody owns end-to-end wait)`, `C11 (Local station view; wait misattributed to people)`, `C26/C15 (Hidden DM review routing)`, `U1a (T1: review request → first non-author human action — queue starvation & routing)`, `U1b (T2: first human action → approval — iteration rounds & reviewer rebuild cost)`, `E2/E3 (Review capacity constraint overloaded by unpaced arrivals)`, `U14 (Queue delay misattributed to individuals)`, `U1 (Nobody owns end-to-end queue wait time)`, `U13 (Failure demand: rework rounds inside review)`, `U2/U5 (Batch-size spiral driven by long review waits)`, `U15/E40/E51 (PR volume without customer-value throughput)` | [specs/review-wait-ledger.md](review-wait-ledger.md) |
| `value-demand-ledger` | Value Demand Ledger — Cleared Customer Value vs. Failure-Demand Chargebacks | `C19`, `U15`, `R13`, `E50`, `E51`, `R20`, `E40`, `U1`, `U13` | [specs/value-demand-ledger.md](value-demand-ledger.md) |
