# Outcome Witness Ledger

Shipped features remain unvalidated inventory until an outcome witness appears. The ledger connects customer-facing changelog entries to tracker issues (CRT C19) and measures time to evidence after release (U15). It exposes the inventory that unpaced starts and local output can hide (R13, E50, E51); fix and revert commits are separate failure demand, not customer-value throughput. Use the oldest and overdue inventory to prioritize validation and constrain new starts.

## Run

Requires Node.js and Git; no packages or network access. Run `node tools/outcome-witness-ledger/cli.mjs --demo` for a reproducible sample, or:

```sh
node tools/outcome-witness-ledger/bin/owl.mjs --repo /path/to/repo --tracker tracker.json --as-of 2024-05-01 --format json > report.json
node tools/outcome-witness-ledger/bin/owl.mjs --repo /path/to/repo --format md --html report.html
node --test tools/outcome-witness-ledger/test.mjs
```

Open `index.html` or `ui/index.html` directly and drop in a JSON report. `--html` writes a self-contained viewer with the report embedded. `--json` selects JSON, `--help` shows usage. Invalid or unreadable inputs exit 2. The demo builds its Git fixture in a temporary directory and removes it afterward.

## Interpretation and input conventions

Tag names must match release headings such as `## [v1]`; the release date is the tagged commit's calendar date. Use `### Features` and entries like `- Feature (#123)`. A feature's first dated release is its origin; a non-fix entry for the same issue in a later release is a delivery witness. Fix/revert headings and entry prefixes are excluded from witnesses. Commit subjects starting with `fix`, `bugfix`, or `revert` and citing `#123` count once per cited feature as failure demand. The current working tree's `CHANGELOG.md` is used; only tags at or before the as-of date are included. Commit and release history should therefore be complete and changelog headings accurate.

The optional tracker is a JSON array with `number`, `state`, `closed_at`, `labels`, and optional `sunset_at`. A closed issue labeled `verified` or `outcome-confirmed` witnesses only when its closure date is strictly after the release and no later than as-of. The earliest qualifying tracker or later changelog witness wins. A `sunset:YYYY-MM-DD` label supplies a deadline when `sunset_at` is absent; a deadline is past only after its date. No tracker means no tracker witnesses or deadlines. Missing deadlines are reported separately, never overdue. Dates and ages use UTC calendar days. The reported `unwitnessed` count includes the past-sunset subset. No individual identity is read or reported. Tracker snapshots cannot reconstruct past state changes; for historical reports use a snapshot appropriate to the as-of date.
