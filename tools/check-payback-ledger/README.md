# Check Payback Ledger

Estimate whether the review time invested in checks pays back in review constraint capacity. This is a decision aid, not a measurement of actual prevented comments or customer throughput. No person-level metric is calculated.

## Run

Requires Node.js 20 or newer; no dependencies or network access.

```sh
node tools/check-payback-ledger/cli.mjs --demo
node tools/check-payback-ledger/cli.mjs --demo --json
node tools/check-payback-ledger/cli.mjs --prs prs.json --threads threads.json --checks checks.json --check-paths 'checks/**' --format json --html ledger.html
node --test tools/check-payback-ledger/test.mjs
```

The `bin/check-payback-ledger.mjs` entry point accepts the same flags. `--help` lists assumptions. Open `index.html` for the embedded demo or the exported HTML for your own data; editing the assumptions recomputes locally. The HTML contains data, so share it only with the same care as the inputs.

## Data and calculation

Inputs are JSON arrays. PRs need `iid` and ISO timestamp `merged_at`; optional `changed_files`, `check_paths_touched`, `review_thread_ids`, `lines_changed`, `review_minutes_total`, `author_hash`, and boolean `customer_linked` follow the issue schema. Threads need `thread_id`, `pr_iid`, `created_at`, `body_fingerprint`, and `matched_check_id` (or null). Registry entries need `check_id` and `introduced_pr_iid`; `rule_pattern` is informational, not an automatic match. Matches must come from the upstream artifacts. Author fields other than `author_hash` are rejected. Names, hashes, and person counts are not included in reports. Missing `customer_linked` is treated as unknown and grouped with failure demand; it does not establish that work is a defect.

Without a registry, each path matching `--check-paths` is a check, introduced by the earliest matching PR; patterns are comma- or space-separated and support `*`, `**`, and `?`. Matched thread IDs must use these path IDs. If `--prs` is omitted, local `git log --numstat` supplies commit IDs as PR proxies; it cannot supply review minutes or customer links. Threads remain required, and their PR IDs must refer to those commits. This fallback is not equivalent to merged PR history.

The window ends at the latest supplied merge, not the current clock, and includes checks introduced within the preceding horizon (default 180 days). A check costs its introducing PR's total review minutes, or 45 minutes if missing. When multiple checks share one PR, the full cost is charged to each; totals may therefore overstate investment. Each unique fingerprint matched to a check on a later merged PR counts once per check in the window, at 12 minutes by default; the earliest merge gets its customer attribution. Unmatched threads and threads before introduction do not earn credit. `paid_back` means estimated savings reach cost; its date is the first merge reaching break-even. `never_fired` means no eligible matches; otherwise a check below break-even is `open`. Actual disappearance of a correction cannot be established from these records alone; matched threads are a proxy, and neither zero observed comments nor a match proves prevention. Assumptions can be changed with CLI flags or in the HTML.

JSON is sorted by check ID with UTC timestamps and includes per-check event dates for the chart. Exit codes: 0 success, 1 invalid input or I/O, 2 no checks introduced in the window. Invalid input produces no standard output.

## Theory of Constraints

Codifying a correction can prevent agent-amplified debt (C20/C21), but reviewing the check itself consumes the scarce human-review constraint (R6). Estimated payback makes that investment visible against review rebuild time (E7/E8) and defect/rework exposure (E10/E11). Separating customer-linked from failure or unknown demand avoids treating rework sheltered by automation as customer throughput: freed capacity only creates value when directed to customer outcomes. Estimates depend on match quality and should inform, not replace, observation of the queue and outcomes.
