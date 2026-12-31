# Merge Wave Pacer

Ready-for-review arrivals can arrive in bursts even when average throughput looks healthy. R20/R21 unpaced starts amplify E40 review inventory and the U2/U5 batch-size spiral. This tool makes those queues visible and suggests a start-permit ceiling based on calmer windows, so the review constraint can protect flow toward customer outcomes. It does not choose freeze candidates, score people, or measure realized customer value; title/branch matches are only proxies for linked customer work and failure demand.

## Run

Node.js 18+; no dependencies. From the repository root:

```sh
node tools/merge-wave-pacer/cli.mjs --demo
node tools/merge-wave-pacer/cli.mjs --events tools/merge-wave-pacer/fixtures/wave-repo.json --json
node tools/merge-wave-pacer/bin/merge-wave-pacer.mjs --events events.json --window days --wave-threshold 2 --customer-pattern 'customer|ticket-[0-9]+' --failure-pattern 'fix|revert|hotfix|rework' --format html --out report.html
node tools/merge-wave-pacer/cli.mjs --git . --json
node --test tools/merge-wave-pacer/test.mjs
```

`--help` lists options. Output defaults to text and weekly windows; `--json` aliases `--format json`. A wave with an emitted rope ceiling exits **2**, including the demo; other reports exit 0 and errors exit 1. The offline UI is `index.html` (also `ui/index.html`): open it directly and choose or drop the same JSON array. No data is sent over the network. The UI uses defaults; use the CLI for custom settings and git fallback.

Each event has `id`, `branch`, `title`, `opened_at`, `ready_at`, `merged_at` (ISO timestamps), nonnegative integer `lines_changed`, and `author_hash` (string). Rows are validated before duplicate `(id, author_hash)` pairs are removed. The hash is never output or aggregated. Errors list zero-based row indices. Timestamps must be ordered opened ≤ ready ≤ merged. All windows use UTC: days begin at midnight, weeks on Monday. Empty windows between the first arrival and last merge are included. Git fallback reads merge commits and their first-parent diffs, treats commit time as opened and ready time, and flags `degraded_inputs`; it cannot recover actual review arrivals or PR metadata.

## Calculation

At least four events across four windows are needed. Arrival dispersion is population variance divided by mean. A wave is a window with arrivals at or above the nearest-rank 90th percentile and strictly above the median, or merged lines strictly greater than the threshold times the median of up to four preceding windows. A zero or unavailable preceding median does not trigger a line wave. These rules avoid labeling a uniform series or a zero baseline as a burst. Wave line share is wave merged lines divided by all merged lines. Customer shares are customer-matching lines divided by all merged lines in wave and smooth windows respectively; undefined ratios are `null`. Case-insensitive regexes match title and branch independently for customer and failure demand, so categories can overlap. A wave is `rework-wave` when failure-matching lines exceed half its merged lines; otherwise it is `wave`. For `wave`, the ceiling is the median of smooth-window arrivals rounded to the nearest integer (half up); it is null for other verdicts or when no smooth window exists. The ceiling is an indicative per-window start permit, not a count of lines.
