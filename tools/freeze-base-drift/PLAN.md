# Implementation Claim & Plan: `freeze-base-drift`

- **Issue:** #177 (https://github.com/kesor/islo-hackathon/issues/177)
- **Title:** [micro-tool] freeze-base-drift: Freeze Base Drift Exposure: what a frozen branch will cost to thaw, and which freeze candidates collide with the active set
- **Branch Mutex:** `tool/freeze-base-drift`
- **Claimed At:** 2026-12-31T21:52:29Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# [micro-tool] freeze-base-drift: Freeze Base Drift Exposure: what a frozen branch will cost to thaw, and which freeze candidates collide with the active set

# Freeze Base Drift Exposure

**Slug:** `freeze-base-drift`  
**CRT nodes:** R20, R21, E40, U2, U5, U1, C11

## Question and TOC mechanism
What will a frozen branch cost to thaw, and which freeze candidates collide with the active set? Apply CCPM: stop starting, start finishing. Freeze the bottom ~25% of open work, then release new starts at constraint pace. Default-branch commits touching frozen PR files add rebase drift on thaw; frozen files overlapping active PRs collide when those land.

Rank open PRs by progress (kit completeness, non-draft, smaller diff first, PR number tie-break); select bottom `floor(0.25*N)` as freeze set. For each candidate report default-branch drift commits since merge base touching its files and per-frozen-week drift, plus frozen/active collision pairs.

## Customer value
Each row has `customer_linked` from a configured pattern in PR body or labels. Split drift totals into customer-linked and failure-demand (revert/hotfix/fix/defect labels), showing whether a freeze protects customer-linked progress or defers rework.

## Inputs and fixtures
Open PR JSON array: `number, is_draft, created_at, head_sha, base_sha, files[{path,added,deleted}], labels, kit_fields{intent,verification,blast_radius}, customer_link`. Default-branch history JSON array from `git log --first-parent --name-only` (merge commits include their own file list): `sha, committed_at, files, labels`. No author fields.

Config: `freeze_fraction` (0.25), `now` (ISO, reproducible tests), `customer_link_pattern` (regex), `failure_labels` (revert, hotfix, fix, defect), `freeze_weeks` (4).

Fixtures: `fixtures/open_prs.json` (12 PRs, 3 drafts, shared hot file, one missing kit fields), `fixtures/default_branch_history.json` (60 commits over 6 weeks), and hand-computed `fixtures/expected_report.json`.

## CLI and report
`node tools/freeze-base-drift/bin/freeze-base-drift.mjs --prs <open_prs.json> --history <history.json> [--config <config.json>] [--format json|text|html] [--out <path>]`

`--repo <path>` may replace `--history` using read-only `git log --first-parent --name-only`. Exit 0 report produced, 2 invalid input or base_sha missing from history, 3 fewer than 4 open non-draft PRs. JSON: `freeze_set` (PR numbers); `rows[{pr,progress_rank:int,freeze_candidate:bool,drift_commits:int,drift_commits_per_frozen_week:float,overlap_files:[path],customer_linked:bool,failure_labels:bool}]`; `collision_pairs[{frozen_pr,active_pr,shared_files:[path]}]`; `totals{customer_linked_drift:int,failure_demand_drift:int,frozen_collision_pairs:int}`.

## HTML UI (specified)
`tools/freeze-base-drift/index.html`, no dependencies, vanilla JS, works over `file://`. PR table sorted by progress rank with bottom-25% band (hatched and text label); inline SVG drift-per-frozen-week bar chart split by bucket; collision pair list with click-to-highlight PRs and shared files. File pickers use CLI validation; `freeze_fraction` slider from 0.10 to 0.50 recomputes live. Color-blind-safe and no per-person labels.

## Acceptance criteria
- Drift matches `expected_report.json`, counting only commits touching each PR's files since merge base; merge commits counted once and merge base excluded.
- Freeze set is exactly `floor(0.25*N)` by progress rank; ties break by PR number; output byte-identical across runs.
- Collision pairs include only frozen with active PRs, never a PR with itself.
- No author, committer, or reviewer key in JSON or HTML output.
- Missing `base_sha` in history exits 2 and names the SHA.
- `--repo` on a generated temp git repo matches equivalent exported history fixture.
- Changing `customer_link_pattern` changes only bucket split, not `drift_commits`.
- HTML fixture matches CLI freeze set and totals; slider at 0.5 selects 6 of 12 PRs.
- No file outside `tools/freeze-base-drift/` modified; `boxes/`, `index.html`, `GUIDE.html` unchanged.
- `node --test tools/freeze-base-drift/tests/*.test.mjs` passes with zero dependencies.

