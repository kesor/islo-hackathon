# Request Lead-Time Shadow

Customer requests connect work to outcomes (C19); measuring released requests exposes the gap between local PR output and customer throughput (U15, R13, E50, E51). This tool highlights where failure demand overlaps value work at the same review station, helping teams investigate upstream causes instead of simply starting more work. It measures request clocks, never people. Shadow is concurrency, not proof that the failure caused the delay.

## Run

Requires Node.js, no dependencies or network:

```sh
node tools/request-lead-time-shadow/cli.mjs --demo
node tools/request-lead-time-shadow/cli.mjs --input tools/request-lead-time-shadow/fixtures/export-small.json --json
node tools/request-lead-time-shadow/bin/rlts.mjs --git /path/to/repo --since 2026-01-01 --format json --release v1
node --test tools/request-lead-time-shadow/test.mjs
```

Open `index.html` or `ui/index.html` directly in a browser, then choose or drop a normalized export or CLI JSON report. The views and keyboard-accessible table work offline. No data leaves the device.

Exports contain `requests`, `changes`, and `releases` arrays as illustrated in the fixture. Change intervals are opened to first touch, with merge at or after first touch. Release membership is explicit and should include all changes shipped in the release. A request is assigned to the earliest selected release containing one of its value changes. `--release` selects a release and its contents; it can therefore show a later clock than the first release in the complete export. Missing or unknown request IDs count as untraced changes, including failure changes. Personal fields are ignored. IDs should themselves be non-personal.

## Interpretation

Pre-start is request opening to its first shipped value change opening. Shadow is the union of intersections between that request's value queue intervals and failure queue intervals at the same station, clipped to the request clock. A change with `kind` other than `value`, or a `fixes_sha`, is failure demand. Sources list station and kind; simultaneous streams share time and must not be summed as independent hours. Remaining time (`value_touch_hours`) is the rest of the clock, including work, non-shadow queueing, gaps, and post-merge release wait; it is not measured active effort. The three parts reconcile to lead time. Shadow share uses the full request lead time as denominator. Release bars show independently calculated component medians, whose sum can differ from median lead time. These measures describe exposure, not causation or reviewer utilization.

Git mode reads local commit messages for `Request:`, `Fixes:` and `This reverts commit` and derives release membership from tag ancestry. Git does not contain request-open, review queue, first-touch, or station data: commit time is used as a request-open proxy, all commits use the `review` station and zero-length queues, so shadow is necessarily zero. Tags use their target commit time as a release-time proxy. Use an export with actual timeline and release events for meaningful shadow analysis. Commits without a request trailer remain untraced. The `--since` boundary limits observed history and can omit earlier links.

Exit codes: 0 success, 2 invalid input or usage, 3 no traceable released requests. Results are deterministic for identical input.
