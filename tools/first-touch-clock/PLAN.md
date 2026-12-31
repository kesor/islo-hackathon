# Implementation Claim & Plan: `first-touch-clock`

- **Issue:** #100 (https://github.com/kesor/islo-hackathon/issues/100)
- **Title:** [micro-tool] first-touch-clock: First-Touch Clock: human-only review wait with bot-masking and draft-clock correction
- **Branch Mutex:** `tool/first-touch-clock`
- **Claimed At:** 2026-12-31T13:08:31Z
- **Claimed By Run:** `01a2cc37-36c6-7058-b3d2-a0e21facd3ab`

## Specification

# First-Touch Clock: human-only review wait with bot-masking and draft-clock correction

**Slug:** `first-touch-clock`  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism and customer value
Review T1 is the queue that sets lead time. A naive first-touch clock stops on bot or CI events and starts at PR creation, hiding the constraint's real queue. Recompute T1 from human-only events starting at ready-for-review, report the masked share, and publish a count-only stale-blocker board. Split human T1 into customer-linked and failure-demand work (fix, revert, hotfix); report failure-demand queue time as displaced customer throughput.

## Inputs and privacy
Primary input `pr-events.json`: per-PR `id`, `author_kind`, `opened_at`, `linked_issue_labels`, `title`, `branch`, and `events[]` (`at`, `kind`, `actor_kind`). Fixtures: 12-PR `pr-events.json`, `empty.json`, and `malformed.json`. Logins are used for classification then dropped; no login appears in output.

## CLI contract
`node tools/first-touch-clock/src/cli.mjs analyze --events <file> [--now <ISO>] [--stale-hours 24] [--format json|md]`

Definitions: naive T1 is `opened_at` to first non-author event of any actor kind. Human T1 starts at `max(ready_for_review, opened_at)` and ends at the first human non-author action. `masked_minutes` is human T1 minus naive T1 when naive first touch is bot or CI. Stale board includes open PRs with pending human T1 older than threshold, counts and ages only.

JSON reports summary (`prs`, median/p85 naive and human T1, `masked_share`), customer-linked/failure-demand/unlabelled human T1 minutes, stale board (`open_waiting`, `oldest_age_hours`, age buckets), and verdict `NAIVE_USABLE`, `NAIVE_MISLEADING` (masked share >= 0.2), or `INSUFFICIENT_SAMPLE` (prs < 10). Exit 0 on success; 2 on malformed input, naming PR id and field. Identical input and `--now` produce identical bytes.

## UI
`tools/first-touch-clock/ui/index.html`: single self-contained, file:// compatible file without external scripts. Panels: naive vs human T1 per PR (masked minutes shaded, PR id only), customer vs failure-demand split bar, stale-board counts and age buckets. Keyboard focus, text labels beside color, verdict as text.

## Acceptance
- Bot-first touch has naive T1 < human T1 and masked minutes equal their difference.
- Draft clock starts at ready-for-review; PRs without `review_requested` remain counted.
- JSON and Markdown contain no fixture logins; malformed input exits 2 naming PR id and field.
- Empty input returns zeroed summary and `INSUFFICIENT_SAMPLE`; same `--now` yields byte-identical output.
- Masked share >= 0.2 yields `NAIVE_MISLEADING`; customer/failure splits sum to human T1 total.
- `node --test` passes with zero npm dependencies.

