# Check Message Guidance Audit

A rule's failure message is often the only guidance an agent sees when a check fires. C20 (agents propagate existing workarounds) can turn unclear messages into repeated corrections and review load (E10/E11), rather than codified learning (C21). Prioritize rewriting messages that fire frequently, particularly on changes linked to customer requests: avoiding that failure demand can free constraint capacity and reduce delays to customer value. Counts are signals, not proof of rework or delivered value, and do not score people.

## Run

Requires Node 18+; no packages or network. From the repository root:

```sh
node tools/check-message-guidance/cli.mjs --demo
node tools/check-message-guidance/cli.mjs --checks checks.json --diff window.diff --links links.json --out-json report.json --out-overlay diagram-checks.json
node tools/check-message-guidance/cli.mjs --demo --json
node --test tools/check-message-guidance/test.mjs
```

The default output is a Markdown table. `--json` prints the complete report instead; `--out-json` and `--out-overlay` write deterministic JSON files. `--links` and output paths are optional; `--help` prints usage. Invalid inputs exit 2 before report generation. Open `index.html` directly and choose or drop the report JSON; the offline, keyboard-accessible viewer sorts by fires and exports a diagram overlay.

## Inputs and interpretation

`checks.json` is an array of objects with unique string `id`, JavaScript regular-expression `pattern` (without delimiters), `message` and `codifiedAt` strings. A missing or blank message is MISSING. ACTIONABLE requires both a nonempty backtick, single-quoted or double-quoted replacement and a causal phrase (`because`, `since`, `so that`, `in order to`, `to avoid`, or `to prevent`) followed by text. Other nonempty messages are BARE. This is a lexical heuristic, not a judgment that the proposed fix is correct.

`window.diff` is a unified diff, optionally from `git log -p` or `git format-patch --stdout`. Only added lines inside hunks count, once per rule per line. Headers, removals, and author metadata do not count or appear in output. To link fires, supply `links.json` as an object mapping full commit SHAs (or the exact SHA printed in the diff) to nonempty customer-request IDs. Diffs with no recognized `commit SHA` or `From SHA` header and commits absent from the map count as unlinked. The input window must already contain the agent-added changes of interest; the tool does not infer authorship. `codifiedAt` is retained as context, not used to filter matches, because ordinary diffs do not reliably contain commit timestamps. Counts are matches, not observed CI executions.

A zero-fire rule is DORMANT regardless of class. Otherwise an ACTIONABLE rule is KEEP, and BARE or MISSING is REWRITE_MESSAGE. The report aggregates counts by rule and class. Overlay cards carry the verdict in `status` and unique numeric IDs. Fixtures include example inputs and expected outputs.
