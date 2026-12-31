# Blocked-Behind Chain

Separate review request to first human action (T1, U1a) into dependency wait and remaining reviewer queue time. U1b concerns the later iteration to approval, which this tool does not measure. Exposing the root and its dependents makes end-to-end waiting visible (R2), rather than attributing delay to individuals (U14). In Theory of Constraints terms, the root is the drum: helping it settle can release its downstream work. Customer-linked blocked hours and days show where stacking delays potential customer value; they are summed PR waiting time, not elapsed calendar time, revenue, or proof of causation.

## Run

Requires Node.js 20 or later; no dependencies or network access.

```sh
node tools/blocked-behind-chain/cli.mjs --demo
node tools/blocked-behind-chain/cli.mjs --input prs.json --json
node tools/blocked-behind-chain/src/cli.mjs --input prs.json --html report.html
node --test tools/blocked-behind-chain/test.mjs
node --test tools/blocked-behind-chain/test/
```

Open `index.html` directly in a browser to explore the demo or load an existing JSON export. `--html` writes a self-contained report with the input embedded; it can also load another export locally. JSON should be generated from existing GitHub/GitLab timeline data and parsed Depends-On trailers by an upstream ingestion process; this tool does not fetch data or require manual filing.

## Input and interpretation

See `fixtures/prs.json`: an object with `as_of` and `prs`. Each PR has a unique positive integer `number`, `depends_on` (a number, array of numbers, or null), `customer_ref` (string or null), `review_request_at`, and nullable `first_human_action_at`, `approved_at`, `merged_at`, and `closed_at`. Timestamps must include a timezone; events must be at or before `as_of`, and PR events cannot precede the review request. Unknown dependencies, cycles, malformed input and invalid chronology exit 2. Upstream inputs should exclude identities; analysis deliberately outputs only PR identifiers, customer references and measurements.

For each PR, T1 ends at first human action, or at `as_of` when absent (`open-waiting`). A dependency is settled at merge, otherwise closure; unresolved upstream PRs block through the observation end. The release is the latest settlement across all direct and transitive ancestors. The blocked segment is clipped to the PR's T1 interval; the remainder is queue time. This is a sequencing assumption: review may in practice occur before upstream settlement. An upstream closure is treated as settlement regardless of whether its change shipped. Open waits appear in rows and customer totals but are excluded from completed T1 averages. Multiple roots are all listed; a PR is displayed once under its lowest numbered root, and each root counts all distinct transitive dependents. Customer totals sum each linked PR once, including open waits. Customer references should be non-personal identifiers.
