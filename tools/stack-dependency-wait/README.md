# Stack Dependency Wait Ledger

This zero-dependency tool attributes review-cycle time to upstream sequencing, reviewer queue (T1), and review/rework (T2). It uses normalized machine-readable MR records and does not rank people or request manual filing.

## Run

```sh
node tools/stack-dependency-wait/cli.mjs --demo
node tools/stack-dependency-wait/cli.mjs --demo --json
node tools/stack-dependency-wait/bin/stack-dependency-wait.mjs --input mrs.json --format json --until 2026-01-10T00:00:00Z
node tools/stack-dependency-wait/cli.mjs --input mrs.json --format md --html report.html
node --test tools/stack-dependency-wait/test.mjs
```

Open `index.html` or `ui/index.html` directly in a browser and choose or drop a local JSON file. Nothing is uploaded. Stack column headers sort the table; the file picker and sorting buttons work with a keyboard. `--html` exports a self-contained report with the same interactive view.

## Input and calculation

Input is an array with integer `iid`, UTC ISO timestamp `ready_at`, nullable `first_review_request_at`, `first_non_author_action_at`, `approved_at`, and `merged_at`, string `base_ref`, `head_ref`, `owner_area`, `body`, nonnegative `lines_changed`, and nullable string `linked_ticket`. Extra fields such as identities are ignored. A matching upstream `head_ref` or `Depends on !N` / `Depends on #N` identifies a dependency. Conflicting, missing, ambiguous, cyclic, or invalid references and impossible event orderings fail with an error, without a partial report. A first action before dependency release is rejected because the specified sequential intervals cannot represent overlapping review and hold.

For each selected MR, hold runs from ready until its upstream merge, or the as-of time if that upstream remains open; a previously merged upstream gives zero hold. T1 starts at release (or ready for independent work) and ends at first non-author action; T2 ends at approval. Incomplete intervals run to as-of. The total includes incomplete work; `approved` and `upstream_open` flag its status. An open upstream has unknown ready-to-release duration and is excluded from the linked-work median. Percentiles use linear interpolation over all selected MR hold durations, including zeroes. Customer-linked hold share is linked held hours divided by all held hours; the median uses all linked MRs with a known release, including zero holds.

`--since` and `--until` select MRs by `ready_at`, inclusive; dependencies are resolved against the entire input, so a root can lie outside the selected window. `--until` is also the as-of instant and events after it are ignored. Without it the current time is used, so supply `--until` for reproducible bytes; the demo uses a fixed instant. Times must be UTC with `Z`. Stack depth counts the root as one, and stack members list selected MRs. Exit codes: 0 success, 1 input/data error, 2 command usage error. The 12-record sample is valid; `cycle-mrs.json` separately exercises the required no-partial-report error.

## Why this helps

U1a queue starvation and U1b rework have different remedies. Separating upstream hold exposes sequencing constraints (E2) before delays are blamed on people (U14), and gives the end-to-end queue an observable owner (R2). Customer-linked held hours and release delay connect these queues to customer outcomes: teams can prioritize release of value-bearing stacks rather than merely increasing PR output. The ledger measures time, not causation or individual performance; investigate the underlying work before changing policy.
