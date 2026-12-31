# Implementation Claim & Plan: `finished-goods-release-gauge`

- **Issue:** #44 (https://github.com/kesor/islo-hackathon/issues/44)
- **Title:** [micro-tool] finished-goods-release-gauge: Finished-Goods Release Gauge: Merged-but-Unshipped Inventory Age and Customer-Visible Throughput Realization
- **Branch Mutex:** `tool/finished-goods-release-gauge`
- **Claimed At:** 2026-12-31T12:20:11Z
- **Claimed By Run:** `01a2cc0a-b1a7-76b0-923b-ba2bb1625df3`

## Specification

# Finished-Goods Release Gauge: Merged-but-Unshipped Inventory Age and Customer-Visible Throughput Realization

- **Slug:** `finished-goods-release-gauge`
- **CRT:** C19, U15, R13, E50, E51.
- **TOC mechanism:** Merged work is finished-goods inventory until customers can receive it. Measure merge-to-release buffer age (p50/p85/max), realization ratio (customer-visible changes shipped / changes merged in trailing window), and flag release batch as constraint when buffer age grows while realization falls. Count untraced changes as unsellable inventory.
- **Customer value:** Link changes to customer requests through machine-readable Customer-Ref commit trailer or changelog entry referencing PR number. Unlinked changes are untraced and excluded from realization. Optional owner-supplied outcomes file passes through verbatim; do not compute revenue.

## Inputs and fixtures

Merges: `fixtures/merges.jsonl`; releases: `fixtures/releases.json`; optional outcomes: `fixtures/outcomes.json`. Expected report: `fixtures/expected-report.json` at `--as-of 2026-12-31T00:00:00Z`. Edge fixtures cover empty input, unreleased merge, unknown changelog PR, duplicate sha, and timezone-offset timestamp.

## CLI contract

`node tools/finished-goods-release-gauge/src/cli.mjs --merges <file> --releases <file> [--outcomes <file>] --as-of <ISO-8601> [--window-days 90] [--json] [--html <out.html>]`

Node.js >=20, zero dependencies, ESM. Exit 0 report; 2 invalid input. Identical input and as-of yield byte-identical output; no wall clock or git reads.

## HTML UI

`tools/finished-goods-release-gauge/ui/index.html`, one self-contained file, no external scripts, file:// compatible. Panels: stat tiles; age histogram with cadence reference line; release batch size vs lag; oldest-unshipped table without author column; hold-merges readiness note.

## Acceptance tests

- Fixture output exactly matches expected report.
- Changelog-listed merges count shipped; absent merges count unshipped with correct age.
- Realization ratio = shipped customer-visible / merged in window; null customer_ref excluded from numerator and counted in `untracedShare`.
- Merges outside window excluded from realization but included in unreleased inventory.
- Nearest-rank percentiles stable at n=1 and n=2; no author/email/login keys in output.
- Invalid input exits 2 with no partial report; unknown changelog PR warns without changing counts; duplicate sha deduplicated.
- HTML has no external script or HTTP references; repeated runs byte-identical.
- Tests: `node --test tools/finished-goods-release-gauge/tests/*.test.mjs`.

