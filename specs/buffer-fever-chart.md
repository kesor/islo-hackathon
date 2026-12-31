# Buffer Fever Chart: which DBR streams are eating the review-constraint buffer faster than customer-facing work lands

## CRT nodes
R20, R21, E40, U2, U5

## TOC mechanism
Goldratt CCPM fever chart per stream: x = kept PRs / planned PRs; y = elapsed days since kit-ready / buffer_days; zone from gap. Rank red streams first and pull the constraint to them before releasing new starts onto the same queue.

## Customer value link
Count kept PRs carrying `customer_request_id` and streams carrying `outcome_id`; list unlinked streams to separate shipped customer value from unlinked inventory.

## Inputs and fixtures
`fixtures/sample.json`: four streams (three red, one green) with PR merge timestamps, reworked flags, and customer-request links. Reject fields named author, assignee, reviewer(s), owner, committer, or user.

## CLI contract
`node src/cli.mjs --input <streams.json> [--as-of <ISO>] [--format json|text|html] [--out <file>]`; exit 1 with a message on invalid input.

## HTML UI
Self-contained HTML from `--format html`: inline SVG fever chart with progress diagonal and red boundary, colored points per stream, and table sorted by gap. No scripts or external assets.

## Acceptance tests
- Zone boundaries match `classifyZone`; exclude reworked and post-`as_of` merges; consumption is zero before kit-ready and progress capped at 1.
- Reject individual-attribution fields; invalid `buffer_days`, timestamps, or missing `as_of` fail loudly.
- Fixture ranks red streams first, recommends constraint pull, and lists unlinked streams; `node --test test/fever.test.mjs` passes 9/9.
