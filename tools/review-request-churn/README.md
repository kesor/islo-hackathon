# Review Request Churn Ledger

Review routing can consume the queue time before the first human action (U1a). Abandoned requests expose routing and ownership policy (R2, E2, E3), rather than individual performance (U14). The ledger stops at first action, leaving iteration after that action (U1b) outside its scope. Customer-linked churn estimates direct customer lead time; failure-kind churn highlights delayed repairs. Use the area totals to improve the constraint's routing policy, not to rank people.

## Run

Requires Node.js 18 or newer, no dependencies.

```sh
node tools/review-request-churn/cli.mjs --demo
node tools/review-request-churn/cli.mjs --events timeline.json --tracker tracker.json --format json > report.json
node --test tools/review-request-churn/test.mjs
```

Open `index.html` locally and choose or drop the JSON report. Table headers sort the area table; PR summaries expand with keyboard or mouse. `--format html` emits the viewer with its report embedded. `--json` is shorthand for `--format json`. `--window-days N` selects PRs opened in the N days ending at the latest timestamp in the input (deterministic, not the current clock). `--salt STRING` controls the in-memory identity hashes; without it a random per-run salt is used. Identity hashes and raw identities are never included in reports.

## Input

The events file is a single PR object or an array of them. Each PR has a positive integer `pr_number`, ISO 8601 timestamps `opened_at` and `ready_at` (null if initially draft), an `author_area`, optional `author` and `paths`, and an `events` array. Events have `type`, `at`, optional `requested_area`, and optionally `actor`, `reviewer`, or `login`; `is_author` and `is_bot` flags identify actions to ignore. Match the author by supplying `author` and the event actor. Unmarked actions without identities are assumed to be non-author humans. Types are `review_requested`, `review_request_removed`, `reviewed`, `commented`, `ready_for_review`, and `convert_to_draft`. Events are ordered by timestamp, retaining input order at ties.

Optional `--codeowners FILE` accepts lines of `glob area`, with `*` and `?` wildcards, comments beginning with `#`, and last matching rule winning. It only fills missing request areas using optional PR `paths`; unmatched requests belong to `Unknown`. Areas are team/owner-area labels, not reviewer logins. The optional tracker is a JSON object keyed by PR number, with `customer_linked` boolean and `kind` of `value` or `failure`; either classification may be omitted and remains unknown. Schema errors exit 2 and print only the field name.

## Calculation and limits

A request starts a wait. A removal or replacement before an eligible human action abandons the current request and adds one hop and its ready-time wait to churn. Each segment belongs to its requested area. Time while draft or with no outstanding request is excluded; draft transitions themselves add no hop. The first non-author, non-bot review or comment while ready and a request is outstanding ends T1. PRs with no such action are censored and excluded; this is not a complete inventory of open work. Overlapping requests are treated as sequential replacements, so input should represent a single effective routing lane per PR. Missing or inaccurate actor, draft, request, or tracker data can affect results.

Area T1 and churn sum segment durations, so they reconcile to the headline. Area median hops and p90 churn use each PR's contributions to that area (nearest-rank p90). Customer-linked churn is null when no PR in the area has a known customer classification; unknown count reports PRs lacking one. Customer-linked churn share is null when any PR in the area has an unknown customer classification. Value/failure hours reflect only known kinds, not an estimate of unknown work. Shares are ratios from unrounded durations, with hours displayed to nine decimal places.
