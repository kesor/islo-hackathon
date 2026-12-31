# Implementation Claim & Plan: `review-coverage-gap`

- **Issue:** #281 (https://github.com/kesor/islo-hackathon/issues/281)
- **Title:** [micro-tool] review-coverage-gap: Review Coverage Gap: how much PR first-review wait falls outside every reviewer pool's shift window versus inside an open window with a reviewer on shift
- **Branch Mutex:** `tool/review-coverage-gap`
- **Claimed At:** 2026-12-31T23:23:50Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# Review Coverage Gap

**Slug:** `review-coverage-gap`  
**Title:** Review Coverage Gap: how much PR first-review wait falls outside every reviewer pool's shift window versus inside an open window with a reviewer on shift  
**CRT nodes:** U1a, U1b, R2, U14, E2

## TOC mechanism

Decomposes T1 into calendar-driven gap hours (no pool on shift, constraint idle by design) and queue hours inside open windows, so queue waits are not blamed on individuals and coverage gaps are not mistaken for queue problems. Reports lost constraint time per pool, not per person.

## Customer value link

Reports customer-linked calendar-gap days per pool, the lead time a handoff rota change would return to customer release.

## Inputs and fixtures

- `fixtures/prs.json`: 12 synthetic PRs across 3 pools, one censored, one Friday-evening request, one DST-straddling request, and one customer-linked calendar-bound request. PR records have `pool`, `customer_link`, `review_requested_at`, `first_human_action_at` (nullable), and `merged_at`. Reject person-keyed fields.
- `fixtures/calendar.json`: anonymous shift bands with IANA timezones per pool.

## CLI contract

`node tools/review-coverage-gap/src/cli.mjs --prs <file> --calendar <file> [--as-of ISO] [--format json|md] [--out file]`

Exit 0 on success, 2 on invalid input (schema, forbidden person key, or reversed timestamps), and 1 on internal error. Output is sorted by pool then PR id, with hours to 2 decimal places, deterministically.

## HTML UI

`tools/review-coverage-gap/index.html` is self-contained, uses no external scripts, and works over `file://`. It has per-pool stat tiles (`n`, median T1, gap share); a horizontal stacked bar per PR (gap segment in accent, queue segment neutral); hover details with PR id, pool, and hours only; toggles for customer-linked only and pools with at least 5 PRs; and a paste-in JSON panel using the same pure ES module as the CLI.

## Acceptance tests

1. Friday 17:30 Pacific request to Monday 09:15 first action with a Mon-Fri 09-17 band: queue hours are only Monday 09:00-09:15, gap share at least 0.9, class `calendar_bound`.
2. Request and first action both inside an open band: gap is 0, class `queue_bound`.
3. Adding a Berlin band that covers the Pacific gap drops gap to 0 and changes the class.
4. US spring-forward DST boundary gives the local-window hours defined by zone rules, with no fixed-offset drift.
5. Null `first_human_action_at` counts as censored, is excluded from quantiles, and appears with class `censored`.
6. Record containing reviewer or login key exits 2, names the key and record id, and writes no output.
7. Two runs on identical input are byte-identical; wall clock does not affect output.
8. For every PR, `t1_queue_h + t1_gap_h` equals `t1_wall_h` to 2 dp, and `0 <= gap_share <= 1`.
9. Output JSON and HTML contain no value from any author, reviewer, or login field (checked with sentinel names in fixtures).
10. `package.json` absent or dependencies empty; modules import only `node:` built-ins.

