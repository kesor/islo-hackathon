# Implementation Claim & Plan: `crt-evidence-overlay`

- **Issue:** #180 (https://github.com/kesor/islo-hackathon/issues/180)
- **Title:** [micro-tool] crt-evidence-overlay: CRT Evidence Overlay: does each causal claim in the tree still hold in merged history?
- **Branch Mutex:** `tool/crt-evidence-overlay`
- **Claimed At:** 2026-12-31T21:45:12Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# [micro-tool] crt-evidence-overlay: CRT Evidence Overlay: does each causal claim in the tree still hold in merged history?

# CRT Evidence Overlay

**Slug:** `crt-evidence-overlay`  
**CRT nodes:** C20, C21, E10, E11

## Question and TOC mechanism
Does each causal claim in the tree still hold in merged history? Review capacity is the constraint. CRT causal claims (C20 workarounds spread with agent changes; E11 escaped defects rise) are prose, so unverified arrows can direct scarce review attention to the wrong causes. Pre-register a measurable prediction per node in a claims file, evaluate it over fixed monthly windows of merged history, and label each node supported, contradicted, insufficient-data, or no-data. Flag contradicted or no-data claims for tree revision before more review capacity is spent on them. Read git only; add no review load.

## Inputs and fixtures
Read any local repository, read-only (`git log --numstat` and `--name-only` on default branch). `claims.json`: per node `{node, metric, pattern set, window:"month", min_windows:8, direction:"rising"|"falling", min_slope_per_window, registered_at:<commit sha>}`. Optional `diagram-*.json` (boxes schema v6): read-only input; write a copy with evidence key per node matched by label, never mutate source.

Fixtures: `fixtures/make-fixture.mjs` builds temp git repo with fixed GIT_AUTHOR_DATE/GIT_COMMITTER_DATE; `fixtures/claims.json` with C20, E11 (falling expected), E10 (declared, no-data); `fixtures/demo-diagram.json` copied from `boxes/tests/fixtures/demo.json`.

## CLI, outputs, and verdicts
`node tools/crt-evidence-overlay/bin/crt-evidence.mjs --repo <path> --claims <claims.json> [--diagram <diagram.json>] [--since YYYY-MM-DD] [--until YYYY-MM-DD] --out <dir>`

Outputs: `<out>/crt-evidence.json` (schema `crt-evidence/1`): per node `{status, metric, windows, slope_per_window, s_statistic, reason, pre_registered}` and summary counts; `<out>/crt-evidence.md` report with one section per node and customer-linked share table; `<out>/diagram-evidence-<date>.json` only with `--diagram`.

Verdict uses Mann-Kendall S sign and Theil-Sen slope over monthly shares. Supported: windows >= `min_windows`, direction matches, absolute slope >= threshold. Contradicted: opposite direction beyond threshold. Otherwise insufficient-data. No-data when metric is not computable from git. No wall-clock reads; `--until` defaults to HEAD commit date; output sorted, no network. Exit 0 includes all-insufficient; 2 invalid claims or missing repo; 3 not a git repository.

Authors are never printed; agent-authored status is a boolean share from configured trailers. Each E11 verdict appears beside customer-linked share of default-branch commits (matched by configured issue/changelog patterns) to separate failure demand from value demand.

## HTML UI
`tools/crt-evidence-overlay/ui/index.html`: self-contained HTML/CSS/JS, no external scripts, works over `file://`, loads crt-evidence.json via file input/drop zone. One card per CRT node with text-plus-shape status chip, metric, inline SVG sparkline with threshold band, reason; summary bar; customer-linked share table beside E11 card. Keyboard-focusable cards, aria-labels on SVG with text-table fallback, visible focus ring, reduced-motion respected. Renders only JSON contents; schema contains no author names.

## Acceptance criteria
- Two fixture runs produce byte-identical JSON and report.
- Planted rising C20 share is supported; mirrored fixture is contradicted.
- Fewer than min_windows returns insufficient-data for every node with exit 0.
- E10 returns no-data with a reason naming the missing export, never a numeric verdict.
- `registered_at` later than fixture first commit is rejected with exit 2.
- `--diagram` leaves input SHA-256 unchanged; copy is written only under `--out`.
- JSON and Markdown contain no author name/email from fixture.
- `node --test tools/crt-evidence-overlay/tests` passes without npm install and imports only node: built-ins.
- `boxes/`, `index.html`, and `GUIDE.html` have no diff after the change.

