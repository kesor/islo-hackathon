# Failure demand ledger

Identify the largest failure-demand cause without an existing check so a team can protect review capacity before increasing starts. Review is the constraint: missing intent or verification creates repeated starts (E15 → U13), and unchecked corrections can be copied by agents (C20). Untraced landings expose missing customer outcome links (C19); separating fixes and value helps reveal inventory and overproduction (U15, E40) instead of treating all PRs as customer throughput. These are team and work-item measures, never scores for people.

## Run

Requires Node.js; no dependencies. From this directory:

```sh
node cli.mjs --demo
node cli.mjs analyze fixtures/history.json --root . --json
node --test test.mjs
node --test tests/
python3 -m http.server 8000
```

Open `http://localhost:8000/` for the browser interface. Paste or load a normalized JSON export, or load the example. Browser file status uses the export's `known_files` array; it cannot inspect your disk. The CLI resolves check paths against `--root` (default current working directory), using actual file existence, not `known_files`. A present file is evidence of a check artifact, not proof that it runs or prevents the cause. Use `--help` for CLI usage; malformed arguments exit 2.

## Input and interpretation

The versioned `failure-demand-ledger/1` JSON format is an integration boundary for automatically normalized machine-readable history, not a request to manually file extra forms. See `fixtures/history.json` for a complete example. An upstream exporter must derive the records from existing artifacts; this tool does not fetch or infer them itself.

- `items` is required. Each item has an `id`, `starts` array, optional `customer_outcome_id`, and optional `fix_of` item ID. A start has a `verdict` (`failed` or `landed`), and failure starts carry a `cause`.
- A failed start is failure demand. Every start on a post-merge fix is failure demand, including its landing, counted once. Unknown verdicts generate warnings and are not assumed failed, except on fixes. An item with one or more landed starts contributes one landing. A landed fix is a post-merge fix, not a value or untraced landing; other landings are value when an outcome ID is present, otherwise untraced. `starts_per_landing` uses all landed items including fixes. Missing denominators yield null; ratios round to three decimals.
- `causes` maps cause names to objects with optional `check` paths. Failure causes with a present check are `codified`; absent check files are `check-missing`; declarations without a check are `uncodified`; missing declarations are `undeclared` and generate warnings. Missing cause labels become `unspecified`. The largest non-codified cause is the next target; ties sort alphabetically. `codified_failure_share` divides failure starts attributed to codified causes by all failure starts.
- Unknown fix targets and verdicts generate warnings. A fix remains a fix even if its target is missing. `known_files` is an array of root-relative check paths for browser analysis. Neither the report nor the fixture contains person fields.

Example check files are fixtures, not production controls. Review input completeness and check execution separately before acting on the ranking.
