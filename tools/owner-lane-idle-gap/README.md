# Owner Lane Idle Gap

A zero-dependency, lane-level view of review demand and observed inactivity. CRT U1a separates waiting for a first touch from U1b's review iterations; R2 and C11 describe the unowned queue; U14 warns against blaming people. A lane with waiting customer-linked work and no observed action suggests a routing policy worth investigating. Re-route demand, widen the pool, or hold starts to protect the constraint and customer throughput rather than maximizing PR output. This is not a per-person productivity measure.

## Run

Node.js 18 or newer:

```sh
node tools/owner-lane-idle-gap/cli.mjs --demo
node --test tools/owner-lane-idle-gap/test.mjs
node tools/owner-lane-idle-gap/src/cli.mjs --prs export.json --codeowners CODEOWNERS --from 2026-01-01T00:00:00Z --to 2026-01-03T00:00:00Z --activity activity.json --format json --out report.json
```

`--activity`, `--bot-logins` (comma separated), `--format` (`json`, `md`, `html`), and `--out` are optional; output defaults to JSON on stdout. `--json` selects JSON; `--help` shows usage. Open `index.html` directly and pick or drop report JSON. HTML output embeds the report and can also be opened directly. Exit 2 indicates invalid input (with a field path); exit 3 means no qualifying PR intersects the window, and no output file is written.

## Data contract

PR input is a JSON array. Each object has `id`, `opened_at`, `draft_intervals` (`[{"start":"ISO","end":"ISO"}]`, null end means still draft), `changed_paths`, `review_requests` (`[{"team_or_lane":"@org/team","at":"ISO"}]`), nullable `first_human_touch_at`, `approved_at`, `merged_at`, and `linked_issue_refs` (strings; issue or changelog references). Timestamps must include a timezone. `start_at`/`end_at` are also accepted. Requests are matched to a last-matching CODEOWNERS owner for each changed path; each PR counts once per matching requested lane. Owners must be teams (`@org/team`) or anonymous lane names, never individual handles or email addresses. The parser supports `*`, `**`, `?`, anchored and directory patterns; negation, character classes and escaped patterns are rejected. Multiple teams in the winning rule each receive the PR. Unmatched paths and lanes without a matching request are excluded.

`first_human_touch_at` must already exclude author and bot actions. If optional `review_events` is supplied instead, each event has `at`, `login` and optional `type`; supply bot logins with `--bot-logins` (the `[bot]` suffix and `type: "Bot"` are also recognized). The exporter must exclude author actions. Event identities are used only for filtering and never emitted. Optional activity is a JSON array of strictly `{lane, at, action}` records, already aggregated without identities; actions containing `bot` are ignored. A touch ends the first-touch queue; merge also removes an untouched item. Draft intervals pause queue occupancy and are subtracted from T1. Windows are half-open `[from,to)`.

## Interpretation

Average queue depth is the time integral of non-draft queued items divided by window duration. Arrivals are requests during the window, including items still queued; first touches are completions in the window, including requests before it. Little's Law estimate is `L / (first touches / window hours)`; it is null with no completions. The finite-window estimate can differ from observed mean T1, especially with carry-in, unfinished work or changing rates. Mean T1 includes only touches in the window, measured from request, excluding drafts.

`idle_approver_hours` is elapsed time since the latest observed human lane action in the window (or the entire window if none). `idle_gap_hours` is the portion of that interval with at least one non-draft queued PR. **This is an inactivity proxy, not measured available capacity**: incomplete activity, working hours, leave, other duties and coverage can change the interpretation. Provide complete lane activity for a useful signal. The linked share is the fraction of queue item-hours with at least one issue or changelog reference; links do not prove customer value. Rank uses idle gap multiplied by linked share, then gap and lane name as tie-breakers. No classification of failure demand can be inferred from references alone; unlinked work may still be valuable. Hints require a 24-hour gap and use average depth thresholds of 2 and 4; validate local context before acting.
