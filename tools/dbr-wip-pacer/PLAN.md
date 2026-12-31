# Implementation Claim & Plan: `dbr-wip-pacer`

- **Issue:** #34 (https://github.com/kesor/islo-hackathon/issues/34)
- **Title:** [micro-tool] dbr-wip-pacer: Drum-Buffer-Rope WIP pacer: freeze candidates and start release from the constraint buffer
- **Branch Mutex:** `tool/dbr-wip-pacer`
- **Claimed At:** 2026-12-31T12:06:45Z
- **Claimed By Run:** `01a2cbfe-818d-7601-94f9-6f73192164b9`

## Specification

# Drum-Buffer-Rope WIP pacer: freeze candidates and start release from the constraint buffer

- **Slug:** `dbr-wip-pacer`
- **CRT nodes:** R20, R21, E40, U15, C19

## TOC mechanism and customer value

Drum is the constraint stage (review). Buffer is `ceil(constraintCapacityPerWeek / 7 * bufferDays)` items in front of it. Release new starts only while queued-before-constraint is below buffer and active WIP is below cap. Cap defaults to buffer plus one constraint-week unless overridden. When WIP exceeds cap, freeze the bottom 25% of active work upstream of the constraint, ranked by keep-priority (furthest along, outcome-linked, oldest). Never freeze work at or past the constraint.

Report outcome-linked share of WIP, delivered-with-outcome throughput per week over a trailing window, and Little's Law lead time; count unlinked WIP separately.

## Inputs and fixture

Fixture `fixtures/work-items.json`: 18 active and five delivered items (one outside a 28-day window), constraint `review`, capacity 10/week, bufferDays 3. Expected: WIP 18, cap 15, buffer 5, queued-before 12, starts 0, freeze 5, lead time 126 days. Ignore extra fields such as author and never emit them.

## CLI contract

`node tools/dbr-wip-pacer/cli.mjs <work-items.json> [--json]`. Exit 0 success, 1 invalid config/date/JSON, 2 missing file argument.

## HTML UI

`ui/index.html`, self-contained and loading `../lib/pacer.js` via classic script (works from `file://`). Paste or load work-items JSON; render metric tiles, decision banner, and ranked table with FREEZE and STALE flags. No network or dependencies. Browser check is not yet verified.

## Acceptance tests

- `node --test tools/dbr-wip-pacer/test/` passes (10 tests).
- Freeze candidates are `[PR-113,PR-111,PR-110,PR-115,PR-102]`, excluding review-stage items; stale ids at five days are `[PR-118,PR-102,PR-115]`.
- Throughput counts only `deliveredAt` within 28 days (4 of 5); lead time is 126 days.
- Output contains no author; starts allowed equals `min(buffer - queued-before, cap - WIP)` when positive.
- Zero throughput yields null lead time; unknown stage is reported under skipped.
- Invalid constraint, capacity, or `asOf` is rejected clearly.
- UI renders the sample from disk (manual check, not yet run).

