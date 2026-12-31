# Tier Salami Audit: does per-PR risk tiering hide cumulative high-tier change behind low-tier slices?

- **Slug:** `tier-salami-audit`
- **CRT:** R1, R3, R7, U6, E14, E11

## TOC mechanism and customer value

The risk-tier gate is the human-approval constraint. Per-PR tiering lets a large change sliced into small PRs pass each slice as low-tier without scarce senior review. Re-tier merged PRs as cumulative windows using the same deterministic rules and report where summed low-tier slices reach a high tier. Work on PRs, paths, and windows, not people. Show the share of high-tier change flowing through low-tier gates so teams can batch, route, or relieve the gate deliberately.

## Inputs and policy

PR JSON array: `{number,merged_at,base_sha,head_sha,files:[{path,additions,deletions}],declared_tier}` from git log or merged-PR export; no author names required/emitted. Policy JSON maps path globs to tier, size thresholds per tier, and window definition (hours and path-area key). Fixtures: `sliced-auth-change/` (five low-tier PRs in auth/ within 48h crossing high threshold), `honest-small-fixes/` (negative control), `declared-mismatch/` (low declared, high path tier). Zero dependencies; Node 18+.

## CLI and output

`node tools/tier-salami-audit/cli.mjs --prs <prs.json> --policy <policy.json> [--window-hours 72] [--format json|html] [--out <file>]`. Exit 0 no cumulative crossing, 1 at least one window crosses higher than declared slices, 2 usage/input error. JSON: `windows:[{area,window_start,prs,per_pr_tier,cumulative_tier,cumulative_lines,gate_bypassed_lines}]`, `totals:{high_tier_lines,lines_through_low_gate,share_through_low_gate}`.

## HTML

One self-contained file, no network. Windows sorted by gate-bypassed lines; per-area bar of high-tier lines routed through low gates. Keyboard navigable. Show PR numbers and path areas only, never author names. Works over file:// after loading local JSON export.

## Acceptance

Five low-tier auth PRs above high threshold produce one high window and bypassed lines equal summed lines. Honest fixes spread beyond window exit 0. JSON has no author/login key. Same inputs byte-identical, ordered by window_start then area. Low-declared/high-path PR flagged independently. Window boundaries use merged_at for reproducibility. Missing required fields exit 2 naming field.
