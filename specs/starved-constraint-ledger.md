# Starved Constraint Ledger

**Title:** Starved Constraint Ledger: review-queue minutes split into starvation (constraint idle) versus saturation (constraint busy), team scope only  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism

Sweep PR timeline events in time order. A minute counts as review-ready-waiting when at least one non-draft PR awaits its first human review action. That minute is starved if no team-level human review action (review submitted, review comment, review requested) falls inside a trailing window (default 60 min); otherwise it is saturated. Report starved hours and saturated hours per week, and the share of each merged PR's T1 wait that falls in starved minutes. Starved time is a dispatch or visibility failure (R2 unowned queue, U14 misattribution to people): the fix is routing, not hiring. Saturated time is the only signal that justifies added review capacity.

## Customer value link

Optional request IDs are parsed from PR titles or branch names using an existing ID pattern. Starved hours are tallied separately for customer-linked PRs, so the report shows how much idle constraint time delayed customer-requested value. PRs without an ID are reported as untraced, not dropped.

## Inputs and fixtures

Machine-readable PR timeline export (JSONL): one event per line with `pr_id`, `event_type` (`ready_for_review`, `review_requested`, `review_submitted`, `review_comment`, `merged`, `closed`), UTC ISO-8601 timestamp, `team_scope` label, `is_draft` flag, optional `request_id`. No login or author field is read or emitted.

- `tools/starved-constraint-ledger/fixtures/steady.jsonl`: constraint busy throughout, expect zero starved minutes.
- `tools/starved-constraint-ledger/fixtures/idle-gap.jsonl`: 3-hour window with a waiting PR and zero review actions, expect 3 starved hours.
- `tools/starved-constraint-ledger/fixtures/draft-only.jsonl`: only draft PRs waiting, expect zero review-ready minutes.
- `tools/starved-constraint-ledger/fixtures/empty.jsonl`: no events, expect an empty report without error.
- Expected outputs: `tools/starved-constraint-ledger/fixtures/*.expected.json`.

## CLI contract

Node.js standard library only (`.mjs`), `node --test` suite.

```text
node tools/starved-constraint-ledger/src/cli.mjs --events <file.jsonl> [--window-minutes 60] [--scope <team_scope>] [--format json|html] [--out <path>]
```

- Exit 0: report written.
- Exit 1: malformed event line; report line number, write no partial output.
- Exit 2: usage error.
- JSON fields: `window_minutes`, `period_start`, `period_end`, `weekly[]{week, starved_hours, saturated_hours, idle_share}`, `pr_wait_split[]{pr_id, t1_hours, starved_hours, saturated_hours}`, `customer_linked{starved_hours, saturated_hours}`, `untraced{starved_hours, saturated_hours}`.
- Same input and flags produce byte-identical output. Output contains no login or author fields.

## HTML UI

Self-contained single HTML file, no external scripts, works over `file://`. Accepts a dropped JSONL file or JSON report. Shows one stacked horizontal band per week: starved hours in one hue and saturated hours in a neutral tone, plus a customer-linked versus untraced bar below. Provide a keyboard-accessible weekly table fallback. No individual PR author names or per-person rows. Legend and hover text explain that starved means no team review action in the window. Use two colors with a text label on every band so meaning survives grayscale.

## Acceptance tests

1. Steady fixture yields `starved_hours` 0 and `saturated_hours` equal to the waiting span.
2. Idle-gap fixture yields exactly 3.0 starved hours with the expected `pr_wait_split`.
3. Draft-only fixture yields zero review-ready minutes.
4. Empty fixture yields a valid empty report with exit 0.
5. Malformed line yields exit 1 and names its line number.
6. Recursive JSON check finds no key named `login`, `author`, or `reviewer`.
7. Repeated runs on the same input give byte-identical output.
8. Changing `window-minutes` from 60 to 120 on idle-gap moves the starved/saturated boundary and appears in output.
9. Little's Law consistency: fixture average waiting WIP times average T1 approximates merged PR rate within 10%.
10. HTML loads with no network requests and contains no PR author strings from the fixture.
