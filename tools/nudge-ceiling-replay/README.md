# Nudge Ceiling Replay

Replay queue history to bound the review wait that falls after a reminder threshold. `pool(H)` sums `max(0, T1 − H)` across PRs, where T1 runs from review request to the first non-author human action. It is an upper bound, not predicted time saved: a reminder cannot necessarily eliminate all remaining wait. Ladder shares are percentages using total T1 as denominator; customer-linked and other hours partition the pool. The zero threshold shows total T1. Open PRs without an action are right-censored at export time and contribute their observed age; this is a lower bound on their eventual wait. Completed actions on open PRs count normally. Merged PRs without an action are invalid.

## Use

Requires Node.js, no packages. From the repository root:

```sh
node tools/nudge-ceiling-replay/cli.mjs --demo
node tools/nudge-ceiling-replay/cli.mjs --in prs.jsonl --capacity capacity.json --as-of 2026-01-15T00:00:00Z --out report.json --html report.html
node tools/nudge-ceiling-replay/cli.mjs --in prs.jsonl --json
node --test tools/nudge-ceiling-replay/test.mjs
```

`src/cli.mjs` is an equivalent entry point. `--help` lists options. By default the current time is the export time, so censored results change as time passes. Supply the same `--as-of` timestamp for byte-identical replays; demo uses a fixed export time. Outputs are sorted by repository and queue. Exit codes are 0 for success, 1 for bad input or file errors, and 2 for usage errors. Standard output is Markdown unless `--json` is supplied; `--out` writes JSON and `--html` writes a standalone HTML report.

Open `index.html` directly, select or drag in JSONL, optionally select capacity JSON, and press Replay. It runs locally without network access. The report includes a visible data table for keyboard and screen-reader use; HTML exported by the CLI also contains the interactive importer.

## Input

JSONL has one PR per line. Required fields are `pr_id`, `repo`, `size_lines`, `opened_at`, `review_requested_at`, `first_non_author_action_at`, `approved_at`, `merged_at`, and `customer_link`; `queue` is optional and defaults to `default`. Use timezone-qualified ISO 8601 timestamps and explicit nulls for missing action, approval, merge, or customer link. A nonempty customer link represents a machine-derived issue or changelog reference to a customer request. Links are treated as supplied, not validated. No personal identifiers are needed or emitted. Other input fields are ignored.

Optional capacity JSON supplies aggregate observed review work and available review budget in the same representative week:

```json
{"queues":[{"repo":"example/repo","queue":"platform","reviewer_count":2,"hours_per_reviewer_week":10,"review_hours_per_week":12}]}
```

`rho = review_hours_per_week / (reviewer_count × hours_per_reviewer_week)`; use actual aggregate review effort, not queue wait. It is a utilization proxy, not a Kingman-model forecast. Capacity is unknown when omitted. Verdict priority is: `CAPACITY_BOUND` at rho ≥ 0.85; otherwise `NO_CUSTOMER_LINK` when the customer pool at 24 hours is zero; otherwise `NUDGE_WORTH_IT` when known rho < 0.85 and that pool is at least 20% of customer-linked T1; otherwise `MARGINAL`. The no-link verdict also covers linked work with no wait beyond 24 hours. Missing capacity cannot establish `NUDGE_WORTH_IT`.

## Theory of Constraints

The ladder exposes U1a queue starvation and E2/E3 review delay, helping an owner address R2 without attributing waits to people (U14). It does not decompose U1b iteration or predict actual nudge effectiveness. Customer-linked hours show how much potentially reachable wait sits on customer demand (C19, U15), rather than equating PR volume with customer throughput. High utilization signals that a reminder alone may simply reshuffle an overloaded constraint. Data quality and explicit customer references limit the conclusion; unlinked work is not necessarily valueless.
