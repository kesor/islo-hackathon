# Batch Spiral Lag

**Title:** Batch Spiral Lag: does review queue wait this week enlarge the batches that arrive next, and how much drum time do the large batches consume?  
**CRT nodes:** R20, R21, E40, U2, U5, U1a

## TOC mechanism

Test the CRT loop directly: long T1 waits (U2) raise batch size in later weeks, and oversized batches lengthen future T2 and T1 (U5). Bin merged PRs by ISO week of opening, correlate median T1 in week w with median batch size (additions plus deletions) in week w+k for k=0..4 using Spearman rank correlation, and run a seeded permutation test on the strongest positive lag. Report review-constraint hours (sum of T2) consumed by PRs above 240 lines. Freeze and release decisions stay with the existing freeze and rope tools.

## Customer value link

Review hours are the drum's capacity. Hours held by the heavy tail are hours not spent reviewing changes that carry customer value. Report, per window, the share of constraint hours spent on batches above the 240-line tier and the share of merged PRs without a customer-linked identifier when that field exists. Make no revenue claim; show the constraint capacity the spiral consumes.

## Inputs and fixtures

JSON array of PR/MR records exported by the owner (glab API or any script). Required: `id`, `opened_at`, `first_human_action_at` (nullable), `approved_at` (nullable), `merged_at` (nullable), `additions`, `deletions`, `files_changed`. Optional: `area`. Person-like fields (`author`, `assignee`, `reviewer`, `requested_reviewers`) are ignored and never output.

- `tools/batch-spiral-lag/fixtures/planted-spiral.json`: 40 weeks, planted w to w+2 effect; expect `spiral_onset` at lag 2.
- `tools/batch-spiral-lag/fixtures/no-response.json`: 40 weeks, batch independent of prior T1; expect `no_lagged_response`, p > 0.05.
- `tools/batch-spiral-lag/fixtures/short-history.json`: 5 weeks; expect `insufficient_weeks`.
- `tools/batch-spiral-lag/fixtures/censored-heavy.json`: 60% null `first_human_action_at`; report censored count, do not zero-fill.

## CLI contract

```text
node tools/batch-spiral-lag/bin/batch-spiral-lag.mjs <input.json> [--seed 1] [--permutations 2000] [--min-weeks 8] [--max-lag 4] [--tail-lines 240] [--json | --html out.html]
```

Exit 0: analysis completed (any verdict). Exit 2: input invalid or unreadable. Exit 3: insufficient weeks for any lag.

JSON shape: `verdict` (`spiral_onset | no_lagged_response | insufficient_weeks`); `window` (`from`, `to` ISO week, `weeks_used`, `records`, `censored_t1`); `lag_table[]` (`lag_weeks` 0..4, `spearman_rho` number|null, `pairs`); `strongest_lag` (`lag_weeks`, `rho`, `permutation_p`); `batch_tiers[]` (`tier`: `<=10 | 11-60 | 61-240 | >240 lines`, `share_of_prs`, `share_of_t2_hours`); `tail_hours_held` (`t2_hours_in_tail`, `share_of_all_t2_hours`); `customer_linked_share` number|null.

Rules: ISO weeks of `opened_at`, UTC. T1 is opening to first human action; T2 is first human action to approval; missing values are excluded and counted, not zero-filled. Batch size is median weekly additions plus deletions. Lag needs at least `--min-weeks` pairs or reports null. Permutation defaults to 2000 shuffles using mulberry32 seeded by `--seed`. `spiral_onset` requires rho >= 0.4 at lag >= 1 and p < 0.05; otherwise `no_lagged_response`. Week-level aggregates only. Same input and seed produce byte-identical JSON.

## HTML UI

Single self-contained HTML file, no external scripts or network; file input or drag-drop; shares pure analysis module with CLI. Panels: verdict banner with strongest lag and p; lag bar chart of rho for lags 0..4 with dashed 0.4 line; weekly dual series of median T1 and median batch with lag-shifted overlay; batch tier table with tail highlighted; censored-count note. Use real HTML tables, text labels on colors, and light/dark via `prefers-color-scheme`.

## Acceptance tests

1. Planted fixture yields `spiral_onset`, strongest lag 2.
2. No-response fixture yields `no_lagged_response`, permutation p > 0.05.
3. Short-history fixture exits 3 with `insufficient_weeks`.
4. Same input and seed give byte-identical JSON across runs.
5. Output contains none of the `author`/`assignee`/`reviewer` keys.
6. Censored-heavy fixture reports `censored_t1` equal to null count; 3-record week medians match hand calculation.
7. Spearman returns 1 for monotone input and uses average ranks for ties.
8. HTML has no `<script src=`, no HTTP(S) URLs, embeds fixture-derived JSON.
9. Zero npm dependencies; Node built-ins only.

**Overlap note:** Distinct from #162 Wait Mass Pareto (ownership of hours, not lagged causation), #146 Batch Cap Backtest (cap policy replay, not spiral test), #243 Rope Release Replay (release pacing), and #218 Freeze Set Robustness (ranking noise). The 240-line tier is parameterized and sourced from two-regime agent-PR evidence (Minh et al., MSR 2026).
