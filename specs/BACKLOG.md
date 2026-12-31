# Validated Micro-Tool Specification Backlog

## Batch 2026-12-31 22:30 UTC

| Slug | Title | CRT | Specification |
| --- | --- | --- | --- |
| `wip-cliff-probe` | WIP Cliff Probe: the review-queue WIP level where lead time breaks, split into queue wait (T1) and review rework (T2) | U1a, U1b, E2, E3, R2, U14 | [wip-cliff-probe.md](wip-cliff-probe.md) |
| `review-round-delta` | Review Round Delta: how much of each re-review is code the reviewer already read versus new surface | E15→U13 (review failure demand), E7, E8, U13, GUIDE §7 rolled throughput yield | [review-round-delta.md](review-round-delta.md) |
| `rope-release-replay` | Rope Release Replay: would pacing new starts to the review constraint's completion rate have shortened merged-history review waits, and how much work would it have held back? | R20, R21, E40, U2, U5 | [rope-release-replay.md](rope-release-replay.md) |
| `surviving-throughput-net` | Surviving Throughput Net: release-bucket value that survives its own rework, beside gross output | C19, U15, R13, E50, E51 | [surviving-throughput-net.md](surviving-throughput-net.md) |
| `gate-lane-leakage` | Gate Lane Leakage: how much change takes the fast lane when its blast radius needed the full gate, and how much failure demand that leak returns | R1, R3, R7, U6, E14, E11 | [gate-lane-leakage.md](gate-lane-leakage.md) |
| `variant-escape-census` | Variant Escape Census: after a correction is codified, how often does the same mistake return in a shape the check does not match? | C20, C21, E10, E11, E8, E7, U15 | [variant-escape-census.md](variant-escape-census.md) |
