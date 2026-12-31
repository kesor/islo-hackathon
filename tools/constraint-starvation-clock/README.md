# Constraint Starvation Clock

A drum-buffer-rope subordination check for a shared review queue. R20/R21 unpaced releases can feed E40 overproduction and U2/U5 growing batches while the review constraint has no ready work. Starvation alongside blocked upstream changes suggests improving the buffer and release policy before starting more work. The merged PR count is a release-throughput proxy, not proof of customer value; compare it with actual customer outcomes and releases.

## Run

Requires Node.js 18 or later, no packages. From the repository root:

```sh
node tools/constraint-starvation-clock/cli.mjs --demo
node tools/constraint-starvation-clock/cli.mjs --events export.ndjson --window-start 2026-01-01T00:00:00Z --window-end 2026-01-02T00:00:00Z --json
node --test tools/constraint-starvation-clock/test.mjs
```

Use `--help` for options. Open `index.html` directly in a browser and select an export for the offline visualization. The browser and CLI use the same engine; when editing `engine.js`, update its embedded copy in the HTML.

## Input contract

Normalize existing machine-readable host events into NDJSON, one object per line: `{"pr":1,"at":"2026-01-01T01:00:00Z","event":"ci_red","state":true}`. PR is a positive integer, timestamps are ISO 8601 with a timezone, and rows must be globally chronological (ties retain file order). Blank lines are ignored. Extra fields are ignored and never emitted. Invalid input exits 2 with a line number when applicable.

Events are `opened`, `reopened`, `closed`, `merged`, `review_requested`, `review_completed`, `ci_red`, `author_rework`, and `kit_missing`. The last three require a boolean `state`; true sets and false clears that blocker independently. `review_requested` marks a PR waiting for human review and `review_completed` clears it (also use it when a request is withdrawn). Close or merge removes a PR from the queue; reopening resets its queue and blocker states. Events for PRs not yet opened have no effect on the open queue. Include the history needed to establish state at the window start; this tool cannot infer missing history. This is a normalized export contract, not a direct parser for arbitrary host APIs.

The window is `[start, end)`, defaulting to the first and last event timestamps. Explicit bounds may extend beyond the event history; state is assumed unchanged there. Events before the start establish state, and events at the end are excluded. An empty or zero-length window is invalid. Merges count open PR `merged` events within the window.

## Interpretation

Time is partitioned across the whole queue, not summed per PR. The constraint is busy whenever at least one open PR is review-requested; otherwise it is idle. Idle time with any open blocked PR is starved. `starvation_ratio` is starved / idle hours, or zero when there are no idle hours. The blocker breakdown partitions **idle** hours: if multiple categories overlap, assign the interval once using priority `ci_red`, `author_rework`, `kit_missing`; `none` is idle time without blockers. The timeline marks busy blue, starved amber and other idle time grey. This priority is an attribution convention, not a causal diagnosis.

A review request is a proxy for available review work, not evidence of actual reviewer capacity, working hours, or whether the PR is truly ready. Coverage and normalization quality determine the result; no individual metrics are produced.
