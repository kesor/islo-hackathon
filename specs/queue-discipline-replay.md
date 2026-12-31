# Queue Discipline Replay: how review waits would have moved under FIFO, smallest-first and customer-first ordering of the same arrivals

## CRT nodes
U1a, U1b, E2, E3, R2, U14

## TOC mechanism
Treat the review reviewer pool as the constraint and replay identical merged-history arrivals and reviewer service hours through one non-preemptive server under FIFO, smallest-first, and customer-first service. Queue order is the lever; no individual performance is measured. A calibration gate compares FIFO replay with observed median T1 and marks deltas untrusted when the model cannot reproduce reality.

## Customer value link
Machine-tagged customer-linked review requests (PR trailer or label) get a separate median wait under each discipline, showing whether queue ordering moves customer-facing change through review faster.

## Inputs and fixtures
`fixtures/review-requests.json`: eight events with `id`, `requested_at`, `first_touch_at`, `lines`, `service_hours`, and `customer_linked`, exported from GitLab MR or GitHub PR timelines. Author, reviewer, and assignee fields are never read. The fixture is intentionally miscalibrated and must report `CHECK`.

## CLI contract
`node tools/queue-discipline-replay/queue-discipline-replay.mjs <events.json> [--service-hours N] [--tolerance X] [--json]`. Defaults: service hours 1, tolerance 0.25. Exit 0 on success, 2 on usage error, nonzero with a message on malformed input. Text output shows calibration, discipline table, Little check, and best discipline.

## HTML UI
Self-contained `index.html`, no network or build step. Textarea accepts a JSON event array, with default-service-hours input and Replay button. Show calibration, discipline table with inline median bar, Little check, and best discipline. Embed the same `lib.mjs` source and regenerate after edits. Output contains PR ids and aggregate waits only.

## Acceptance tests
- `node --test tools/queue-discipline-replay/tests/replay.test.mjs` passes all eight listed cases: nearest-rank quantile, exact FIFO waits, smallest-first ordering, customer-first ordering, deterministic fixture analysis, calibration detects wrong service hours, malformed input rejected, and author field not carried through.
- CLI on fixture exits 0 and prints three disciplines, calibration line, and Little check; fixture reports calibration `CHECK` and makes no validated-gain claim.
- Inline HTML script parses and has no external script or stylesheet references.
- No output field or log line contains author, reviewer, or assignee values.
