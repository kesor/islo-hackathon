# Review Round Delta

Review queues are a constraint: missing intent or verification (E15) drives review returns (U13), while each return forces context rebuilding (E7, E8). This tool estimates repeated review surface so teams can improve full kits and keep review heads stable, freeing capacity for customer-linked work. It measures PRs and shared areas, never individuals; no additional forms or network access are needed.

## Run

Requires Node.js and Git. No packages are required.

```sh
node tools/review-round-delta/cli.mjs --demo
node tools/review-round-delta/cli.mjs --repo /path/to/repo --events review_events.json --format json --out report.json
node tools/review-round-delta/src/cli.mjs --repo /path/to/repo --events review_events.json --format html --out report.html
node --test tools/review-round-delta/test.mjs
```

`--help`, `--json` (alias for JSON), and `--format json|html` are supported. Without `--out`, output goes to stdout. Invalid input, missing commits and Git errors exit 2, with PR and round for bad round SHAs. Open `ui/index.html` or `index.html` directly and select or drop a JSON report; HTML output embeds the report. Nothing is uploaded.

Events are a JSON object with `prs` (or `PRs`), an array of `{pr_id, base_sha, customer_request_id, rounds}`. `customer_request_id` may be null. Each ordered round has an integer `round`, ISO `review_requested_at`, commit `head_sha`, `change_requested_at` (or null), and string `reviewer_area`. Events should represent heads actually reviewed, extracted from existing review records; extra fields including identities are ignored. Timestamps must be ordered. An optional `--codeowners` JSON object maps literal path prefixes to area labels, e.g. `{"src/payments/":"Payments"}`; longest prefix wins, otherwise the round's area is used. This is an area map, not a GitHub CODEOWNERS file or a list of people.

## Interpretation

For each round Git computes added lines in the base-to-head diff, excluding deletions. A line is resurfaced if the same path and whitespace-normalized content occurs anywhere in an earlier reviewed head of the PR; all other added lines are fresh. Normalization trims and collapses whitespace. Duplicate occurrences count separately; renames are different paths. Binary diffs fail rather than silently producing a misleading count. Rebuild cost is resurfaced line count, a proxy for repeated surface, not measured reading time or proof of actual reading. Repeated common or blank lines can overestimate rebuilding, and fresh lines in re-review can include legitimate fixes or scope. The method does not infer why a change occurred.

Initial lines are added lines in round one. Rework lines are all added lines in later rounds (fresh and resurfaced); yield is initial / (initial + rework), with an empty denominator defined as 1. Rolled yield uses sums across PRs, not an average of PR yields. Area totals count all rounds; multi-area rounds include area breakdowns. Linked/unlinked aggregates use presence of a customer request ID. Mean observed hours run from first review request to the last round's change request, or its request if no change request is recorded. This is an incomplete review-window proxy, not customer delivery lead time; compare it and resurfaced share with a separately sourced customer lead time, not as proof of causality.

`fixtures/create-repo.mjs PATH` builds a deterministic tiny Git history and events file; `fixtures/golden.json` is its expected output, including a no-bounce PR. The fixture's second head reindents a previously reviewed line and the third introduces a fix.

Unlike **approval-carry-over-ledger**, this tool does not decide whether an approval remains valid. Unlike **review-reading-budget**, it compares repeated and fresh surface between review rounds rather than estimating overall review reading capacity.
