# Constraint Starvation Clock

- **Slug:** `constraint-starvation-clock`
- **CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism and customer value

Drum-buffer-rope subordination check: review constraint (drum) must never idle while work is available. Count constraint-idle hours (no review-requested PR waiting for a human) coinciding with open PRs blocked upstream (red CI, author rework, missing kit). These hours show starts released without regard to the constraint buffer, the R20/R21 failure feeding E40 overproduction and U2/U5 batch growth. Idle review capacity alongside stalled upstream work means customer-value changes wait in author-side queues instead of reaching release. Report starvation beside release throughput to tie utilization to changes that could ship.

## Inputs and CLI

- `fixtures/events.ndjson`: PR lifecycle events, 2 PRs, one day; accept NDJSON `{pr, at, event, state?}` from a git host export. Tests build small synthetic timelines inline.
- `node tools/constraint-starvation-clock/cli.mjs --events <file.ndjson> [--window-start ISO] [--window-end ISO] [--json]`
- Exit 0 on success, 2 on malformed input. Text and JSON keys: `idle_constraint_hours`, `starved_hours`, `starvation_ratio`, blocker breakdown (`ci_red`, `author_rework`, `kit_missing`, `none`). No per-author fields.

## HTML

Single self-contained `index.html`; file picker for NDJSON; timeline strip per queue (constraint idle grey, starved amber, busy blue) and stacked bar of blocker categories. No network or build step.

## Acceptance tests

- Fixture totals deterministic; compute constraint idle and starved hours by interval union, not per-PR sums.
- Idle interval with no PR blocked upstream counts as idle, not starved.
- Overlapping blocked PRs do not double-count starved hours.
- Malformed or out-of-order events exit 2 with line-numbered message.
- Output has no author or reviewer identifiers; only PR numbers and aggregates.
- Window clipping truncates intervals at bounds.
