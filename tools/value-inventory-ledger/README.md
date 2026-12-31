# Value Inventory Ledger

This standalone tool examines merged changes at the release boundary. It separates released customer-linked work from failure demand and unlinked work, and shows the age of merged work still waiting for release. C19 (missing customer links) and U15/E50/E51 (output without customer throughput) become visible; R13's incentive to start more work is not treated as a remedy for release inventory. Use the ledger to investigate the release constraint and customer outcomes, not to score people. A released change is a proxy, not Goldratt's monetary Throughput or proof of customer adoption.

## Run

Requires Node.js 18+ and Git for Git input; no packages or network access are needed.

```sh
node tools/value-inventory-ledger/cli.mjs --demo
node tools/value-inventory-ledger/cli.mjs --demo --json > report.json
node tools/value-inventory-ledger/cli.mjs --git /path/to/repo --requests requests.json --window-end 2026-12-31T00:00:00Z --json > report.json
node tools/value-inventory-ledger/cli.mjs --input changes.json --json
node --test tools/value-inventory-ledger/test.mjs
```

Open `index.html` directly and select the JSON report to inspect its six measures and release mix. The report contains no person fields. `bin/value-inventory-ledger.mjs` is an equivalent CLI entry point. Exactly one input mode is required. Without `--window-end`, Git mode uses the current time; JSON mode uses the input's `window_end`. Supply an explicit window for repeatable Git runs.

## Input and rules

See `fixtures/input.json`: `window_end` is an ISO timestamp; `requests` is an array of IDs or objects with `id`; changes have unique `sha`, `merged_at`, `subject`, and commit `body`; releases have `name`, `released_at`, and `shas` containing all changes in that release. A separate Git request register is a JSON array or an object with a `requests` array. An omitted register is empty, so all nonempty IDs are dangling. Inputs are machine-readable artifacts, not forms.

Git mode reads commits reachable from HEAD, using committer time as merge time. Every reachable tag is a release: annotated tags use tagger time, lightweight tags use their commit time. Tag ancestry determines membership; a change is assigned once to the earliest eligible release at or after its merge time. Tags outside HEAD and releases after the window are excluded. This is a repository-history approximation: tags may not correspond to customer deployments, and commit timestamps can be rewritten. Include only release tags when preparing JSON input if the repository also uses other tags. Changes after the window are counted separately.

Commit body trailers are case-insensitive. `Demand: value`, `failure`, or `unlinked` has highest precedence; then `Rework-Of`, then subjects beginning with fix, bugfix, hotfix, revert or regression; then `Customer-Request: ID` identifies value. `Customer-Request: none` and missing links are unlinked unless an explicit value demand overrides them. Value links are resolved against the register; missing or dangling IDs are flagged. Failure and unlinked changes are never counted as value throughput.

Inventory age is the sum of elapsed days from merge to window end, split by class. Median and nearest-rank p90 measure merge-to-first-release for value changes only. No releases, broken or missing value links, and non-value inventory count exceeding value inventory count generate flags. Empty denominators and empty lead-time distributions are null. Revenue, expenses, actual customer adoption, and outcome validation are outside this tool's measurements.
