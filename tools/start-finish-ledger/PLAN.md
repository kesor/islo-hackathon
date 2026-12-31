# Implementation Claim & Plan: `start-finish-ledger`

- **Issue:** #191 (https://github.com/kesor/islo-hackathon/issues/191)
- **Title:** [micro-tool] start-finish-ledger: Start-Finish Ledger: how many starts each work item costs before it lands, and how much WIP is open-but-unlanded
- **Branch Mutex:** `tool/start-finish-ledger`
- **Claimed At:** 2026-12-31T21:45:30Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# Start-Finish Ledger

**Slug:** `start-finish-ledger`  
**CRT nodes:** R20, R21, E40, E15, U13, U2

## Purpose and TOC mechanism

Count starts (first branch push, reopened/re-created PRs, review-bounced resubmissions) and landings per work item over a window. Open starts are WIP inventory. Check Little's Law (WIP = throughput × mean lead time) against observed WIP. Rank items with at least two starts by review minutes consumed on restarts. Use results to pace release: admit starts only while open starts remain below the review constraint's drain buffer.

## Customer value

Tag items from existing keys in branch, PR title, or changelog. Customer-linked landings are value throughput; starts that never land or land only as repair are failure demand.

## Inputs and fixtures

Read-only local `git log --all` with branch refs and merge commits; optional PR events (opened, reopened, closed, merged, review_requested, changes_requested). Default work key regex `/([A-Z]+-\\d+|#\\d+)/`, configurable. Fixtures: `small-repo.json` (12 items, 31 starts, 9 landings, one item restarted 5 times), `little-law.json` (known WIP), and `no-key.json` (unkeyed reporting/exclusion).

## CLI and outputs

`node tools/start-finish-ledger/bin/sfl.mjs --git <path> --events <file.json> --since <iso> --until <iso> --key-regex <re> --format text|json|html`. Per-item table: key, starts, landings, open starts, restart review minutes (no author). WIP summary: open starts, weekly throughput, mean lead time, Little's Law residual. Freeze candidates: bottom 25% by open-start age and starts already invested. Exit 0 success, 1 bad input/window, 2 residual beyond tolerance.

## UI

`tools/start-finish-ledger/index.html`, single inline HTML/CSS/JS, local-only JSON upload/drop, sortable item table, starts/landings bar, Little's Law card, freeze-candidate highlight, no person names. Keyboard navigable with labelled controls and non-color residual signal.

## Acceptance

Open starts = N − L per item clamped at zero, with reopened rule documented. Restart minutes match hand calculation. No author/committer IDs in JSON or HTML. Deterministic output. Unkeyed items reported separately and excluded from freeze candidates. README documents CLI, fixtures, tolerance. Protected diagram/editor files unchanged.

