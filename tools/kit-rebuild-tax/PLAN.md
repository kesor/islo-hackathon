# Implementation Claim & Plan: `kit-rebuild-tax`

- **Issue:** #81 (https://github.com/kesor/islo-hackathon/issues/81)
- **Title:** [micro-tool] kit-rebuild-tax: Kit Rebuild Tax: reviewer capacity spent rebuilding intent the author did not hand over
- **Branch Mutex:** `tool/kit-rebuild-tax`
- **Claimed At:** 2026-12-31T12:52:24Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Kit Rebuild Tax: reviewer capacity spent rebuilding intent the author did not hand over

- **Slug:** `kit-rebuild-tax`
- **CRT nodes:** E15, U13, E7, E8
- **ToC mechanism:** Review is the constraint. Unkitted PRs consume constraint minutes twice (rebuild, then bounce). Expose minutes lost to rebuild and round-one yield so the kit gate is subordinated to the review constraint rather than tuned locally.
- **Customer value:** Round-one approval yield is the share of change reaching customers without a rework loop. Rebuild tax is failure demand in constraint minutes, reported beside merged customer-linked PRs.
- **Inputs:** PR event log JSONL (`opened`, `review_requested`, `body_edited`, `comment`, `approved`, `merged`, with timestamps); optional blast-radius map JSON from path globs to tier. Hash author/reviewer logins at load; no per-person output.
- **Fixtures:** `fixtures/events.jsonl` (synthetic, 40 PRs, 2 queues); `fixtures/expected-report.json`.
- **CLI:** `node tools/kit-rebuild-tax/src/kit-rebuild-tax.mjs --events <file> [--blast <file>] [--window-days N] [--json]`. Exit 0 report, 1 bad input, 2 insufficient sample. Stdout queue-level table or JSON with `round_one_yield`, `rebuild_tax`, `kit_coverage`, `yield_gap`, `verdict`.
- **UI:** `tools/kit-rebuild-tax/ui/index.html`, one file/no build/no network; loads JSON via file input or embedded fixture. Stat tiles (round-one yield, rebuild tax %, kit coverage), kitted vs unkitted yield bars, context-seek reason counts, verdict banner. Renders only hashed ids and counts.

## Acceptance tests

1. Fixture report matches `fixtures/expected-report.json` byte for byte.
2. Body edits after first `review_requested` do not change `kit_at_request`.
3. A PR with a kit and zero context seeks has `rebuild_minutes = 0`.
4. Cohorts under 15 PRs yield `insufficient-sample` and exit 2.
5. Output contains no raw author/reviewer login strings.
6. Library imports only Node built-ins; `node --test` passes.

