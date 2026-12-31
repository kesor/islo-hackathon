# Implementation Claim & Plan: `kit-yield-ladder`

- **Issue:** #322 (https://github.com/kesor/islo-hackathon/issues/322)
- **Title:** [micro-tool] kit-yield-ladder: Kit Yield Ladder
- **Branch Mutex:** `tool/kit-yield-ladder`
- **Claimed At:** 2026-12-31T23:46:12Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Kit Yield Ladder

First-pass review yield by pre-review kit state, and constraint minutes burned by avoidable rounds.

## Causal and customer-value link

Review is the constraint. First review round is value demand at the constraint; later rounds after a kit-incomplete request are failure demand. Measure first-pass yield per kit state (0–5 satisfied elements) and convert avoidable rounds into constraint occupancy minutes, subordinating kit work to the constraint. Report the share of first-pass approvals and merged PRs carrying a request link beside avoidable review minutes, showing how much constraint time reaches customer value versus rework.

CRT: `E15 → U13`, `E7`, `E8`, and GUIDE §7 rolled throughput yield.

## Inputs and fixtures

Read `fixtures/pr-events.ndjson` with `pr_opened`, `pr_updated`, `review_requested`, `review_submitted`, `ci_run`, and `merged` events. Read `pr_id`, `ts`, `head_sha`, `body`, `labels`, `files` (paths only), `reviewer_pool`, `state`, and `conclusion`. Do not read author or reviewer identities.

## CLI

```text
node tools/kit-yield-ladder/src/cli.mjs --input <ndjson> [--json out] [--html out] [--min-cell 5] [--since ISO] [--until ISO]
```

Exit 0 on success, including empty input; exit 2 on malformed NDJSON and name the line. Output is deterministic with zero dependencies.

## HTML

Self-contained HTML with inline SVG bars: yield-per-kit-state ladder with Wilson 95% intervals, avoidable-round Pareto by missing element, and avoidable-minute share. Cells below `min-cell` render as `suppressed(n<5)`.

## Acceptance

- Wilson interval for 8 of 10 is `[0.4902, 0.9434]` within 0.0001.
- Kit state is captured at the first `review_requested` per head SHA, not later pushes.
- Verification is satisfied only by successful CI on the request head SHA.
- Cells below `min-cell` are suppressed in JSON and HTML.
- Output contains no author or reviewer identity fields, even when present in input.
- HTML has no `script src` and no HTTP URLs.
- Repeated runs on the same input produce byte-identical JSON.
- Malformed NDJSON on line 3 exits 2 and names line 3.

