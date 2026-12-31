# Validated Micro-Tool Specification Backlog

## Batch 2026-12-31 23:23 UTC

Six validated specifications are submitted for review in this batch. The ready buffer had 12 open `flow-tool-ready` issues at publication start, matching the approximate target, so no additional ready issues were created. Full specs are linked below.

| Slug | Title | CRT | Repository specification |
|---|---|---|---|
| `queue-discipline-replay` | Queue Discipline Replay: how review waits would have moved under FIFO, smallest-first and customer-first ordering of the same arrivals | U1a, U1b, E2, E3, R2, U14 | [spec](./queue-discipline-replay.md) |
| `full-kit-hold-replay` | Full-Kit Hold Replay: what a pre-review kit gate would have held from the review constraint, and what it would have delayed | E15 → U13, E7, E8 | [spec](./full-kit-hold-replay.md) |
| `buffer-fever-chart` | Buffer Fever Chart: which DBR streams are eating the review-constraint buffer faster than customer-facing work lands | R20, R21, E40, U2, U5 | [spec](./buffer-fever-chart.md) |
| `value-per-request-yield` | Request Yield Ledger: merged PRs spent per closed customer request, with the failure-demand share of those PRs | C19, U15, R13, E50, E51 | [spec](./value-per-request-yield.md) |
| `sample-seal-verifier` | Sample Seal Verifier: was the low-tier audit sample drawn by a pre-committed rule, and did it cover the escapes it claims to control? | R1, R3, R7, U6, E11 | [spec](./sample-seal-verifier.md) |
| `uncodified-correction-backlog` | Uncodified Correction Backlog: reviewer minutes spent re-making corrections that no check blocks yet | C20, E10, E11, U13 | [spec](./uncodified-correction-backlog.md) |

No new ready issues were created because 12 were already open at publication start. The PR remains unmerged pending review.
