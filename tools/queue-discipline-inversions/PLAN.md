# Implementation Claim & Plan: `queue-discipline-inversions`

- **Issue:** #175 (https://github.com/kesor/islo-hackathon/issues/175)
- **Title:** [micro-tool] queue-discipline-inversions: Queue Discipline Inversions: does the review constraint serve waiting PRs in arrival order, and how much head-of-line wait comes from unjustified service?
- **Branch Mutex:** `tool/queue-discipline-inversions`
- **Claimed At:** 2026-12-31T21:52:17Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# [micro-tool] queue-discipline-inversions: Queue Discipline Inversions: does the review constraint serve waiting PRs in arrival order, and how much head-of-line wait comes from unjustified service?

# Queue Discipline Inversions

**Slug:** `queue-discipline-inversions`  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## Question
Does the review constraint serve waiting PRs in arrival order, and how much head-of-line wait comes from unjustified service?

## TOC mechanism and customer value
Goldratt constraint subordination at the review queue: when the constraint serves a younger PR ahead of an older waiting one without a priority reason, the older PR's wait is avoidable head-of-line delay. Count unjustified inversions per area and convert them into hours of avoidable wait. Priority classes separate expedite and failure-demand service from value service, showing whether customer-linked value waits behind unjustified service.

## Input, privacy, and fixture
`prs.json`: `{prs:[{id, area, opened_at, first_touch_at|null, priority: "expedite"|"failure"|"value"}]}`. `first_touch_at` is the first non-author human action; null means still waiting, counted but not judged. Do not include author, assignee, or reviewer fields in input or output.

Fixture: `tools/queue-discipline-inversions/fixtures/sample.json` (payments: 3 pairs, 3 inversions, 1 justified, 2 unjustified, 31h; web: FIFO with one open PR).

## CLI
`node tools/queue-discipline-inversions/src/cli.mjs <prs.json> [--min-pairs N] [--breach-rate R] [--json]`

Defaults: `--min-pairs 5`, `--breach-rate 0.2`. Text output is one line per area. JSON shape: `{areas:[{area, prs, open_waiting, comparable_pairs, inversions, justified_inversions, unjustified_inversions, unjustified_rate, head_of_line_wait_hours, verdict}], rule:{minPairs, breachRate}}`. Exit 0 means report produced; 2 means usage error. Node.js standard library only.

## HTML UI (specified, not built)
One self-contained HTML file with file picker or drag-drop and no network. Views: per-area verdict table, justified vs unjustified inversion bars, and sorted head-of-line hours. Areas only, no person names, color-blind-safe with text labels.

## Acceptance criteria
- Payments: comparable_pairs=3, inversions=3, justified=1, unjustified=2, head_of_line_wait_hours=31.
- Web: inversions=0, open_waiting=1, verdict `order-holds`.
- A PR opened after an older PR's first touch is never paired with it; a PR with null `first_touch_at` is never a pair member.
- Rate above `breachRate` with at least `minPairs` yields `discipline-breach`; below minimum yields `insufficient-data`.
- Head-of-line hours sum only unjustified inversions.
- Output has no author, login, assignee, or reviewer keys.
- `node --check` passes on `src/discipline.mjs`.

