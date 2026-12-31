# Start-While-Queued Ledger

**Slug:** `start-while-queued-ledger`  
**CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism

Drum-Buffer-Rope stop-starting rule: a branch start is a violation when at least maxQueued PRs have waited at least ageHours with no first non-author touch. Reports the share of violating starts and whether they merged or remain open.

## Customer value link

Violating starts that never merge are inventory, not Throughput. The ledger separates violating starts that reached merge from those still open so start pressure can be traced to shipped value.

## Inputs and fixtures

NDJSON events {kind, ts, pr}; kinds: branch_created, pr_ready, pr_first_touch, pr_merged. Other fields ignored. fixtures/sample.jsonl with expected totals: 5 starts, 2 violating (0.4), 1 merged, 1 open, median queued 3.

## CLI contract

node tools/start-while-queued-ledger/cli.js <events.jsonl|-> [--max-queued N=3] [--age-hours H=24] [--json]. Exit 2 on usage error; malformed lines reported to stderr and skipped.

## HTML UI

Standalone index.html loading src/start-while-queued-ledger.js as a classic script. File upload or paste, two numeric thresholds, KPI row, weekly table with share bars. Renders via textContent only.

## Acceptance tests

- parseEvents keeps only kind, ts, pr and reports malformed lines with line numbers
- fixture totals: starts 5, violations 2, share 0.4, merged 1, open 1, median queued 3
- weekly buckets split on ISO Monday UTC boundaries
- maxQueued 4 yields 0 violations; ageHours 0 yields at least 2
- output has no author, assignee, reviewer or login fields
- invalid maxQueued or ageHours throws
