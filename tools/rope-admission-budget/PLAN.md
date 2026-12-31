# Implementation Claim & Plan: `rope-admission-budget`

- **Issue:** #329 (https://github.com/kesor/islo-hackathon/issues/329)
- **Title:** [micro-tool] rope-admission-budget: Rope Admission Budget: how many new starts the review constraint can admit this window, and which in-flight work to freeze
- **Branch Mutex:** `tool/rope-admission-budget`
- **Claimed At:** 2026-12-31T23:46:43Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Rope Admission Budget

How many new starts the review constraint can admit this window, and which in-flight work to freeze.

**CRT nodes:** R20, R21, E40, U2, U5.

**Mechanism:** Constraint is the review queue at merge gate; report the largest queue wait stage if it is elsewhere. Drum is merged items/week over trailing window (default 4 weeks). Buffer is `buffer_weeks` (default 2) × completion rate. `admission_budget=max(0,round(rate×buffer_weeks)-constraint_queue)`. Freeze least-progressed `ceil(0.25×in_flight_count)` items, age breaks ties. Release backlog up to budget with customer-outcome-linked items first, then oldest. Report starts and merges, their ratio and net in-flight change; flag items above 240 lines older than buffer.

Items with `customer_outcome_link` release first; report linked share of admitted starts. Never use author fields.

**Inputs/fixtures:** `merges.json`, `open.json`, `backlog.json`, config (`window_weeks`, `buffer_weeks`, `freeze_fraction`, `batch_line_threshold`, `as_of`). Fixtures: steady-flow, overproduction, empty-window, batch-spiral, tie-breaks. Reject author keys on ingest.

**CLI:** `node tools/rope-admission-budget/cli.mjs --merges <file> --open <file> --backlog <file> [--as-of <date>] [--window-weeks 4] [--buffer-weeks 2] [--freeze-fraction 0.25] [--json|--text]`. Node 20+, standard library only. Exit 0 ok, 2 invalid input/author field, 3 no merges in window.

**HTML:** `tools/rope-admission-budget/index.html`, self-contained, works over `file://`, shares pure logic module with CLI. Panels: budget tiles, drum bar, freeze IDs, release order, starts vs merges, batch spiral table.

**Acceptance:** `node --test tools/rope-admission-budget/test/` with no external dependencies. Steady flow gives budget 2, rate 5/week. A 20-item fixture freezes 5 least-progressed stably. Overproduction ratio ≥2.5 and warns on in-flight growth. Empty window exits 3 with budget 0. Author input exits 2 without per-item output. JSON excludes author values. UI and CLI agree on budget/freeze IDs. Existing protected files unchanged; imports restricted to built-ins/tool files.

