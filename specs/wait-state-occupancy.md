# Wait State Occupancy Ledger: where each merge request's lifetime hours sit, by queue state, aggregated without people

- **Slug:** `wait-state-occupancy`
- **CRT:** U1a, U1b, E2, E3, R2, U14, U2

## TOC mechanism

Partitions every merge request's lifetime into mutually exclusive, time-weighted states: `DRAFT`, `UNASSIGNED_QUEUE`, `FIRST_TOUCH_WAIT`, `AUTHOR_FIX`, `RE_REVIEW_WAIT`, `CI_BLOCKED`, and `APPROVED_UNMERGED`. Shows which state holds the constraint's flow time so review capacity and release pacing target the dominant state. State hours sum to lifetime hours for every PR. Per-state mean, median, and p90 expose heavy tails. Optional kind (`customer-linked` or `failure-demand`) splits occupancy by demand type.

## Inputs and privacy

Input is a JSON array of PR event records exported from gh/glab: `{pr_id, opened_at, is_draft_at_open, events:[{at,type,actor_is_bot,actor_role:'author'|'other',ci_state?}], lines_changed, codeowner_area, kind?}`. Only bot and author-or-other flags are used; no login is read. Output has no login field; per-PR rows use `pr_id` only.

Fixtures: `fixtures/sample-events.json` (12 PRs: draft then ready, reassignment, changes-requested loop, CI red before first touch, bot-only review, approve then next-day merge, still-open PR) and `fixtures/expected-occupancy.json` (hand-computed per-state hours per PR).

## CLI

`node tools/wait-state-occupancy/bin/wait-state-occupancy.mjs --events <path> [--since <ISO>] [--until <ISO>] [--by area|size|kind] [--format text|json] [--html <path>]`

`--events` is required; `--until` defaults to latest event time for open PRs; default aggregation is area and default format is text. Text reports state, total hours, lifetime share, median and p90 hours per PR, and dominant-state flag per group. JSON shape: `{by,states:[{state,total_hours,share,median,p90}],groups:[...],pr_count,lifetime_hours}`. Exit 0 success, 1 invalid input/schema or out-of-order events, 2 usage error. Node.js >=18 standard library only; `node --test`.

## HTML

`tools/wait-state-occupancy/ui/report.html`: single self-contained HTML with JSON embedded as a script tag, no external scripts/fonts/network. Stacked state-share bar, group table, and per-PR strip sorted by lifetime descending. Radio buttons select aggregation; legend clicks highlight state; rows are keyboard-focusable; tooltips contain no actor data. Color plus labels and pattern fills; light/dark via `prefers-color-scheme`. Palette is a dataviz-skill placeholder.

## Acceptance

- Per-PR state hours equal lifetime hours within 1e-9.
- Bot `review_submitted` does not end first-touch wait; draft time is only DRAFT.
- Removal of review request with no later request returns PR to unassigned queue.
- CI-blocked applies only while CI is red and before non-bot human touch.
- Open PRs run through `--until` and are marked open.
- Text/JSON exclude seeded fixture logins; identical input is byte-identical.
- Out-of-order/unknown events exit 1 and name `pr_id`; empty events produce zero totals and exit 0.
- HTML has no http(s) references or external script tags.

Tests: `tools/wait-state-occupancy/test/*.test.mjs` via `node --test`.
