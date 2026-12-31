# Ball-Court Ledger

A zero-dependency Node 18+ ledger for shared review queues. It partitions review intervals into reviewer and author courts, not people. Input must be exported from existing event records; no manual filing or network access is required.

```sh
node tools/ball-court-ledger/cli.mjs --demo
node tools/ball-court-ledger/cli.mjs --demo --json > report.json
node tools/ball-court-ledger/bin/ball-court.mjs --events events.jsonl --now 2025-01-10T00:00:00Z --stale-hours 48 --window-start 2025-01-01T00:00:00Z --format json --out report.json
node --test tools/ball-court-ledger/test.mjs
```

Open `index.html` or `ui/index.html` directly and choose or drop a JSON report. `--format text` prints the stale board; `--format html` embeds the report in an offline HTML file. `--help` lists options. Input is read only; output is written to stdout unless `--out` is specified. Invalid input returns 2, unexpected failures 1.

## Input and interpretation

Each nonblank JSONL line has `pr` (positive integer or string), `repo`, `pool`, `event`, `at` (UTC ISO timestamp), and `actor_role` (`author`, `reviewer`, or `bot`). The parser rejects unknown fields and `actor` or `login` keys, including nested keys. PR IDs, repo and pool labels must themselves be non-personal identifiers. Events are sorted per repository and PR, with input order breaking timestamp ties; each PR must start with `opened` and retain its pool. Bot events follow the same state rules; filter them upstream if they do not represent real review decisions.

`opened` and `review_requested` put the ball in reviewer court; `changes_requested` moves it to author court and counts a round; `commit_pushed` returns author court to reviewers. `approved`, `merged`, and `closed` end the measured interval, so approval-to-merge is excluded. Repeated same-court events do not reset the clock. A later merge or close following approval is ignored. Events after the cutoff are ignored. Durations are clipped to the requested window, ending no later than `--now` (default current time). The default window starts with the earliest available event. PRs with overlapping intervals are counted, including zero-duration openings at the boundary.

Totals and pool/repo shares include all measured intervals within the window, including completed PRs. `open_hours` is the window-clipped accumulated court time of PRs still in a court at the cutoff. Group `median_court_hours` is the median total court time per included PR. The top court identifies the pool and court holding the greatest open hours, and its share is that court's fraction of the pool's open hours. Ties are deterministic. Rounds count changes-requested transitions through the cutoff. Staleness uses the full uninterrupted current reviewer-court interval at the cutoff, even when it began before the window. This is a snapshot of known events, not a reconstruction of unlogged activity.

## Theory of Constraints and customer value

Reviewer court exposes queue delay (U1a, E2, E3); author court exposes the rework buffer (U1b). The shared board makes the end-to-end queue visible (R2) without attributing delay to individuals (U14). Long waits can encourage batching (U2, U5), increasing load on the review constraint. Protecting the reviewer queue and reducing rework can shorten the path from completed work to customer value.

Court hours are a delay proxy, not released-value days or revenue. The specified event schema has no release event, release timestamp, or customer-value linkage, so a merge-to-release interval or released-value delay cannot be calculated honestly. Approval ends the clock before merge; no unobserved release dates are invented.
