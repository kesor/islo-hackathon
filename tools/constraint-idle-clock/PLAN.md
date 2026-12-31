# Implementation Claim & Plan: `constraint-idle-clock`

- **Issue:** #268 (https://github.com/kesor/islo-hackathon/issues/268)
- **Title:** [micro-tool] constraint-idle-clock: Constraint Idle Clock: review-constraint hours lost idle while work waited upstream
- **Branch Mutex:** `tool/constraint-idle-clock`
- **Claimed At:** 2026-12-31T22:54:35Z
- **Claimed By Run:** `01a2ce4f-c6b9-7001-8df6-cb9eb2d09e6a`

## Specification

# Constraint Idle Clock: review-constraint hours lost idle while work waited upstream

- **Slug:** `constraint-idle-clock`
- **CRT nodes:** U1a, U1b, R2, U14, E2

## TOC mechanism and customer value

Goldratt: an hour the constraint is idle is lost forever. Replay merged-history PR events on a shared timeline. Count team-level hours with zero open review requests while at least one PR is queued upstream. Split starved hours by cause (`author_hold` vs `not_ready`) and report the share a rope or pacing rule could have fed. The output points to where to release or pull work, never at people. Report starved hours holding customer-linked PRs (Request trailer present) separately as lost customer-value capacity; untraced starved hours are a separate bucket.

## Inputs and fixtures

- `events.jsonl`: one `{pr_id, event, at, customer_request?}` record per line. Events: `ready_for_review`, `review_requested`, `first_human_action`, `approved`, `merged`, `reopened_for_rework`.
- Derive the timeline only from event timestamps. Read and emit no author or reviewer identity.
- Fixtures: `fixtures/steady.jsonl` (idle_hours 0), `fixtures/author-hold.jsonl` (all starvation attributed to author_hold), `fixtures/untraced-mix.jsonl` (linked + untraced equals total starved), `fixtures/empty.jsonl` (valid report with nulls).
- Dependencies: Node.js standard library only.

## CLI

`node tools/constraint-idle-clock/src/cli.mjs --events <file.jsonl> [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--format json|html] [--out <path>]`

Exit 0 when report written; 2 for bad args or unreadable input. JSON keys: `window`, `constraint_hours`, `idle_hours`, `idle_share`, `starved_hours_by_cause`, `starved_hours_linked`, `starved_hours_untraced`, `pacing_recoverable_hours`, `method_notes`.

## HTML

Single self-contained HTML file with inline CSS/JS, file input, weekly stacked bar of busy / author_hold / not_ready hours, and headline idle_share tile. No external scripts or fonts; works over `file://`; colorblind-safe with text labels; no per-person labels.

## Acceptance tests

- steady fixture yields idle_hours 0 and idle_share 0.
- author-hold fixture attributes 100% of starved hours to author_hold.
- Linked + untraced equals total starved for untraced-mix fixture.
- Empty fixture exits 0 with null shares.
- JSON has no author or reviewer identity fields.
- Same input yields byte-identical JSON.
- Malformed JSON line exits 2 and reports line number on stderr.
- `node --test tools/constraint-idle-clock/test` passes offline.

