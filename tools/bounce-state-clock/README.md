# Bounce State Clock

Review ping-pong is a shared queue, not a score for the people involved. This tool identifies whether author fix work or reviewer re-review holds more of the observed loop time. It reads existing timeline exports; it never requires a manual form or emits logins, individual breakdowns, PR identifiers, or customer keys.

## Run

Requires Node.js 18 or later, no dependencies.

```sh
node tools/bounce-state-clock/cli.mjs --demo
node tools/bounce-state-clock/cli.mjs --demo --json
node tools/bounce-state-clock/bin/bounce-state-clock.mjs --input timelines.json --window-start 2026-01-01T00:00:00Z --window-end 2026-02-01T00:00:00Z --format json --bot dependabot --html report.html
node --test tools/bounce-state-clock/test.mjs
```

Open `index.html` or `ui/index.html` directly for the embedded example. A generated report HTML embeds the selected report; alternatively load aggregate CLI JSON in the page. Keys 1/2/3 toggle first-touch, author, and reviewer bars; j/k select weeks; f selects customer-linked bars. No network or build is needed.

## Input contract

Input is a JSON array of PR objects. Times must be ISO timestamps with a timezone; the window is half-open `[start, end)`. Each object requires `id`, `opened_at`, `draft_intervals` and `events`; `customer_key` is optional. Draft intervals are `{ "start": ISO, "end": ISO|null }`; null means still draft. Overlaps are unioned. Events have `at`, `type`, optional `side` (`author`, `reviewer`, `system`), optional `login`, `bot`, `head_sha`, `tree_sha`, and `new_scope` boolean. Supported types: `review_requested`, `rerequested`, `changes_requested`, `approved`, `commented`, `commit`, `push`, `closed`, `merged`. Unknown types are errors. Export or adapt source timelines to these names; a missing side on a verdict is treated as reviewer. Pass `--bot LOGIN` repeatedly for known bot logins; `bot: true` is also excluded. Ensure the export includes complete history before the window, including initial head/tree SHA where known.

```json
[{"id": 1, "opened_at": "2026-01-01T00:00:00Z", "draft_intervals": [], "customer_key": "ACME-42", "events": [
  {"at":"2026-01-02T00:00:00Z", "type":"changes_requested", "side":"reviewer"},
  {"at":"2026-01-03T00:00:00Z", "type":"push", "side":"author", "head_sha":"abc"},
  {"at":"2026-01-04T00:00:00Z", "type":"approved", "side":"reviewer"}
]}]
```

If `customer_key` is absent, the adapter recognizes an uppercase ticket token such as `ABC-42` in `branch`, `title`, or an event's `reference`. Customer output is only an aggregate of linked PRs and dwell. It is an association, not proof of a customer outcome. Fix-up pushes are changes from author-wait to reviewer-wait unless `new_scope` is true; absent scope metadata therefore means *assumed* fix-up, not proven failure demand. A matching tree SHA, or matching head SHA when tree is unavailable, is not a new push. Supply tree SHAs to detect force-pushes that preserve content.

## Interpretation

The clock starts in first touch. A human changes-requested verdict starts a loop and counts a bounce round; a changed push or re-request moves author wait to reviewer wait. Approval ends the loop and enters excluded approved idle; closure/merge also ends it. A comment is first touch but not a verdict. Draft intervals pause every state, and bot events do not move the clock. Dwell and side shares are clipped to the window; side shares exclude first touch, draft, and approved idle. Open loops at window end are censored and excluded from the mean closed-loop cycle days. Closed-loop cycle days include the complete observable history before the window (excluding drafts), for loops closed within it. A PR with no observable active dwell or loop closure in the window is not counted.

Little's Law rows are an **exposure accounting identity**, not a forecast or a claim of steady state: WIP is state-days divided by window days; visit rate is observed state visits divided by window days; exposure per visit is state-days divided by observed visits. Partial and censored visits contribute their observed exposure. This definition makes WIP = visit rate × exposure per visit exact, while the separately reported closed-loop cycle average excludes open loops. Windows with no duration exit 3; malformed input and options exit 2.

## Constraint and customer value

U1a is first-touch wait; U1b, E2/E3 and U13 are the repeated author/reviewer handoffs and rework after touch. R2's unowned queue becomes visible by side, while aggregate-only reporting avoids U14's misattribution to individuals. If author wait dominates, improve change-request clarity and fix capacity; if reviewer wait dominates, reserve re-review capacity and manage the shared queue. Reduce failure demand and elapsed customer-linked work so the constraint can process validated customer value, rather than merely increase PR starts. Compare windows and actual outcomes before treating the dominant side as a causal diagnosis.
