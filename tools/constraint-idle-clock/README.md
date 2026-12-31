# Constraint Idle Clock

Replay existing PR event history to identify periods when the review constraint has no open requests while work is queued upstream. An hour of starved constraint capacity is lost capacity: a team can use the ready-work portion as a prompt to test a release rope or pull rule. Customer-linked starvation highlights capacity that could have served a known request; it is not a revenue estimate or proof of recoverable time.

This addresses U1a (waiting for first review action), U1b (review iterations), R2 (unowned end-to-end queues), U14 (mistaking queue conditions for individual performance), and E2 (review constraint load). It measures team states, never people. The event history must already be extracted from PR artifacts; no manual forms or identity fields are needed.

## Run

Node.js 18 or later, no dependencies:

```sh
node tools/constraint-idle-clock/cli.mjs --demo
node tools/constraint-idle-clock/src/cli.mjs --events events.jsonl --from 2026-01-01 --to 2026-02-01 --format json --out report.json
node tools/constraint-idle-clock/cli.mjs --events events.jsonl --format html --out report.html
node --test tools/constraint-idle-clock/test.mjs
```

`--json` selects JSON, `--help` lists options. Output defaults to JSON on stdout. Dates are UTC and `--to` is exclusive. The standalone `index.html` also opens directly in a browser: choose a local JSONL file for an interactive weekly chart. Exported HTML embeds the report and still accepts another file; no network is needed.

## Input and method

Each nonblank line is a JSON object with `pr_id` (string or number), `event`, `at` (ISO timestamp with timezone), and optional `customer_request` (nonempty Request trailer string, or boolean). Only these fields are read; identity fields are ignored. Events are `ready_for_review`, `review_requested`, `first_human_action`, `approved`, `merged`, and `reopened_for_rework`. The exporter should populate `customer_request` from the PR's Request trailer. A link becomes known when observed and persists for that PR; no future event is used to label earlier time.

Events are sorted by timestamp, retaining file order at ties, and all simultaneous events are applied before measuring the next interval. A request makes the constraint busy until approval, merge, or reopening; first human action leaves it open. Ready work without a request is `author_hold`; reopened work is `not_ready` until ready or requested. If both are queued during a starved interval, `author_hold` wins, so hours are never double counted. A starved interval is linked if any queued PR is linked; otherwise it is untraced. These are capacity hours, not PR-hours. Ready/hold and not-ready are event-derived proxies, not claims about responsibility.

The default observation window runs from the first event to the last; supplied bounds replace the corresponding endpoints. Earlier events establish state at the start, and explicit bounds can extend beyond observed history. `constraint_hours` is elapsed window time, including nights and weekends; `idle_share` divides starved hours by that total. Time with no open request and no upstream work is `unoccupied`, not starvation. `pacing_recoverable_hours` equals author-hold hours, an upper-bound proxy rather than a prediction; its share is null when there is no starvation. Empty or zero-duration windows have a null idle share. The replay assumes the supplied events cover the relevant history and cannot infer missing events, working calendars, or whether review is actually the bottleneck.
