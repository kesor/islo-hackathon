# Implementation Claim & Plan: `wip-sunk-review-rank`

- **Issue:** #295 (https://github.com/kesor/islo-hackathon/issues/295)
- **Title:** [micro-tool] wip-sunk-review-rank: WIP Sunk-Review Rank
- **Branch Mutex:** `tool/wip-sunk-review-rank`
- **Claimed At:** 2026-12-31T23:12:40Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# WIP Sunk-Review Rank

**Slug:** `wip-sunk-review-rank`  
**CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism and customer value

Drum-Buffer-Rope freeze: rank open PR streams by completion fraction of review-constraint capacity (sunk review minutes divided by sunk plus remaining), then freeze the bottom 25%, reporting review minutes stranded in frozen streams. This keeps streams that already consumed review capacity moving to landing so reviewed work reaches customers instead of sitting as unlanded inventory.

## Inputs and CLI

Fixture `fixtures/streams.json`: 8 open streams, median 25 review minutes per round, as_of 2026-12-30.

`node src/rank.mjs <streams.json> [freezeShare=0.25]` writes JSON to stdout. Exit 2 on usage error; 1 on invalid input.

## HTML UI

Single self-contained HTML file, no build. Load streams JSON via file picker; show sorted table with freeze divider after first `freeze_count` rows and stranded-minutes tile. UI is planned, not yet built.

## Acceptance tests

- Fixture yields 8 open streams and freeze_count 2.
- Zero-sunk streams have completion 0; youngest freezes first. Landed streams are excluded.
- Stranded minutes equal sunk minutes of frozen streams.
- Output has no author or reviewer fields. Invalid input throws TypeError or RangeError.

