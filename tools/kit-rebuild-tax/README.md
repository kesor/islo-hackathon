# Kit Rebuild Tax

Review is the constraint. Missing intent, blast radius, and verification (E15) force reviewers to reconstruct context (E7/E8) and can lead to rework rounds (U13). This tool estimates recorded reconstruction effort and compares first-round approval yield with kit coverage, alongside customer-linked merges. It measures queues, not people. A customer-linked merge is a proxy for traceability, not proof of a customer outcome or revenue; correlation between kits and yield is not causal evidence.

## Run

Requires Node.js, no dependencies. From the repository root:

```sh
node tools/kit-rebuild-tax/cli.mjs --demo
node tools/kit-rebuild-tax/cli.mjs --events events.jsonl --json
node tools/kit-rebuild-tax/src/kit-rebuild-tax.mjs --events events.jsonl --blast blast.json --window-days 30 --json
node --test tools/kit-rebuild-tax/test.mjs
```

Open `index.html` or `ui/index.html` directly in a browser. The dashboard includes a synthetic sample and accepts a JSON report produced by `--json`. Nothing is sent to a network. Exit codes: 0 measured, 1 invalid input, 2 insufficient sample. Any queue or the overall population with fewer than 15 requested PRs makes the report insufficient. Kitted versus unkitted yield gap is withheld unless each cohort has 15 approved PRs; individual yields remain descriptive.

## Event format and definitions

Provide one JSON object per line, generated from existing PR artifacts. Each event requires `pr` (string or number), `queue` (string), `type`, and an ISO timestamp in `timestamp`. Supported types: `opened`, `review_requested`, `body_edited`, `comment`, `approved`, `merged`. `opened` supplies `author`, `body`, optional `paths` array and optional `customer_link` (any nonempty machine-readable reference). `body_edited` supplies the new `body`. `review_requested` and `approved` may supply `reviewer`. `comment` supplies `author`, optional nonnegative `minutes` of recorded review effort, optional `context_seek` reason (`intent`, `blast radius`, `verification`, or other), and optional boolean `change_requested`. Reasons outside the three named categories are grouped as `other`.

For example:

```json
{"pr":1,"queue":"platform","type":"opened","timestamp":"2026-01-01T00:00:00Z","author":"user-a","body":"# Intent\nFix login\n# Blast radius\nAuth service\n# Verification\nTests passed","paths":["src/auth.js"],"customer_link":"REQ-42"}
{"pr":1,"queue":"platform","type":"review_requested","timestamp":"2026-01-01T01:00:00Z","reviewer":"user-b"}
{"pr":1,"queue":"platform","type":"comment","timestamp":"2026-01-01T01:05:00Z","author":"user-b","context_seek":"verification","minutes":5,"change_requested":true}
{"pr":1,"queue":"platform","type":"approved","timestamp":"2026-01-01T02:00:00Z","reviewer":"user-b"}
```

PRs are grouped by queue and PR ID, sorted by timestamp and input order for ties. Only PRs with an open and review request enter the population. The last body at or before the first review request is frozen: a kit has nonempty Markdown sections headed `Intent`, `Blast radius`, and `Verification`. Later edits cannot retroactively create a kit. Review comments from the author are excluded when both author identities are available. Comments after the first approval are excluded. First-round yield is the percentage of approved PRs with no `change_requested` reviewer comment before first approval; unapproved PRs do not enter the yield denominator. Kit coverage uses all requested PRs.

Rebuild minutes are the sum of explicitly recorded `minutes` on context-seeking reviewer comments, and rebuild tax is this sum divided by all recorded reviewer comment minutes through first approval. Missing minutes contribute zero; no durations are inferred, so incomplete instrumentation undercounts effort. A zero denominator produces `null`, not zero. Context-seek counts count comments, not people. Customer-linked merges count PRs with both a merge event and `customer_link` on the open event, irrespective of approval. Optional blast maps are JSON objects mapping path globs (for example `{"src/*.js":"high"}`) to tier strings; `*` matches within a path segment, `**` across segments and `?` one non-slash character. Matched tiers count PRs, and do not alter kit rules.

`--window-days N` includes PRs whose first review request is within N days of the latest event timestamp in the supplied file, making historical reports reproducible. It does not truncate later events for included PRs. Login fields are SHA-256 hashed as events load and never appear in reports. Reports contain only queue aggregates; keep queue names and the source event file free of sensitive labels. The hashes are unsalted and should not be treated as anonymization of exported event data.
