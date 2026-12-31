# Implementation Claim & Plan: `wip-cliff-probe`

- **Issue:** #241 (https://github.com/kesor/islo-hackathon/issues/241)
- **Title:** [micro-tool] wip-cliff-probe: WIP Cliff Probe: the review-queue WIP level where lead time breaks, split into queue wait (T1) and review rework (T2)
- **Branch Mutex:** `tool/wip-cliff-probe`
- **Claimed At:** 2026-12-31T22:37:02Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# WIP Cliff Probe: the review-queue WIP level where lead time breaks, split into queue wait (T1) and review rework (T2)

- **Slug:** `wip-cliff-probe`
- **CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism and customer value

Apply Little's Law (L = lambda*W) to the review constraint. Record WIP at arrival and bin merged MRs by that WIP. Report merges/week, median lead time and T1/T2 per bin. Cliff is the lowest bin whose median lead time exceeds twice baseline (lowest bin with min_n samples) while throughput stops rising; ceiling is the bin before it. Flag residuals above tolerance as possible right-censoring. Count customer value only for merged MRs whose release tag links to a customer-facing changelog entry; others are inventory.

## Inputs and fixtures

JSON array of MR records {iid, opened_at, first_human_touch_at, approved_at, merged_at|null, closed_at|null, release_tag|null, area}; no author/reviewer fields; ISO-8601 UTC. Export from glab MR list/events or git merge commits and changelog tags.

## CLI contract

node tools/wip-cliff-probe/src/cli.mjs --input <file.json> [--window-days 90] [--min-n 8] [--tolerance 0.15] [--format json|text]. Exit 0 report incl insufficient data; 1 invalid schema/timestamp/unknown field; 2 usage. JSON includes ceiling, cliff, bins with T1/T2, Little's Law residual/censor flag, stale board, merged vs customer-linked counts, insufficient_data. Text is one screen, 10-row table, stale top 10; no names.

## HTML UI

tools/wip-cliff-probe/index.html; standalone HTML, file input/drop, pure logic same as CLI. Lead-time/WIP scatter with cliff and ceiling, T1/T2 bars, Little's Law panel, IID/age/stage stale board. Arrow keys select bin; Enter pins it. Live min_n/tolerance sliders. Text chart equivalents and non-color cues.

## Acceptance tests

Zero dependencies; node --check all .mjs; node --test. Fixtures steady (no cliff), cliff (WIP 5, ceiling 4), censored (open MRs count WIP, not W), empty (exit 0 insufficient), no-release (inventory only). Golden JSON reviewed. Test privacy, determinism, low_n exclusion, file:// no network and keyboard access.

