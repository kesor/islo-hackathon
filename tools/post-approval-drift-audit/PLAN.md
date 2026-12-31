# Implementation Claim & Plan: `post-approval-drift-audit`

- **Issue:** #272 (https://github.com/kesor/islo-hackathon/issues/272)
- **Title:** [micro-tool] post-approval-drift-audit: Post-Approval Drift Audit: how much merged code no approved revision ever contained, by risk tier, and whether it reached a release
- **Branch Mutex:** `tool/post-approval-drift-audit`
- **Claimed At:** 2026-12-31T22:54:59Z
- **Claimed By Run:** `01a2ce4f-c6b9-7001-8df6-cb9eb2d09e6a`

## Specification

# Post-Approval Drift Audit: merged code no approved revision contained, by risk tier and release

- **Slug:** `post-approval-drift-audit`
- **CRT nodes:** E14, E11, R1, R3, R6, R7, U6

## TOC mechanism and customer value

Senior reviewer approval hours are the constraint. Approval covers a specific head SHA, yet rebases and hand-resolved conflicts after approval land code no reviewer read (E14 -> E11); uniform gates (R1/R3/R7) hide the gap because the PR remains approved. Compare approved head to pre-merge head with `git range-diff`. Identical commits carry approval forward; only added/removed lines inside changed commits form unreviewed surface, routed to targeted re-review. Subordinate constraint hours to surface needing re-review; distinguish surface already approved. Optional threshold can gate high-tier drift before merge. Unreviewed merged lines add failure-demand risk rather than Throughput; count unreviewed surface reaching tagged release as value at risk, tying gate measurement to customer release rather than merge volume.

## Inputs and fixtures

- Events JSON array `{pr, approved_sha, pre_merge_sha, merged_sha, merge_method (merge|squash|rebase), released_tag|null, changed_paths[]}`. No author/reviewer names.
- `git range-diff` text, one capture per PR under `fixtures/range-diff/pr-<id>.txt`. Live `--git <repo>` runs same command/parser.
- Ordered first-match path glob rules to high|standard|low, default standard; fixture `fixtures/tiers.json`.
- Fixtures: `fixtures/events.json` (5 PRs: identical rebase, clean auto-merge, high-tier conflict hunk, dropped commit, squash without range-diff), captures, and `fixtures/expected-report.json` golden output.

## CLI and report

`node tools/post-approval-drift-audit/src/cli.mjs --events <events.json> (--range-diff-dir <dir> | --git <repo>) --tiers <tiers.json> [--out <report.json>] [--html <report.html>] [--fail-above-lines <n> --fail-tier high]`

Exit 0 report written/no threshold breach; 2 malformed input or missing rebase capture; 3 high-tier threshold breached. Per-PR keys: `pr`, `tier`, `commits_total`, `commits_identical`, `commits_changed`, `commits_added`, `commits_dropped`, `unreviewed_added_lines`, `unreviewed_removed_lines`, `high_tier_hunk_count`, `re_review_required`, `released_tag`, `evidence_sha256`. Aggregate per tier: `merged_prs`, `prs_with_drift`, `unreviewed_lines`, `share_of_merged_lines_unreviewed`, `released_unreviewed_lines`. Sort by PR id; integer counts; evidence_sha256 is SHA-256 of raw range-diff text for replay/tamper checks.

## HTML

Single self-contained HTML, no external scripts/CSS, data embedded from report JSON. Tier summary strip; sortable PR table keyed by PR with stacked identical/changed/added/dropped commits; expandable changed hunk excerpts +/- lines and no author names. Keyboard-first: arrows move rows, Enter expands, t cycles tier filter, r toggles released-only; focus rings and table `th` scope. Color never sole signal; re_review_required has text and bar segments aria-labels.

## Acceptance tests

- `=` only range-diff gives zero added unreviewed lines and no re-review.
- One changed hunk counts added and removed lines exactly, no double count.
- `<` dropped commit increments commits_dropped and adds no unreviewed lines.
- Squash without range-diff uses merged diff minus approved diff; method marked squash.
- Rebase without capture exits 2 clearly.
- Any changed commit on high-tier path sets re_review_required regardless of line count.
- High-tier `--fail-above-lines` breach exits 3; below exits 0.
- No author/reviewer/login fields in JSON.
- evidence_sha256 is stable across runs and changes when capture byte changes.
- HTML has no external URLs outside data block and renders summary from embedded JSON.

