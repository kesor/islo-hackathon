# Little's Law Freeze Gauge: how many streams to freeze, and which, to bring WIP back to what value throughput supports

## CRT nodes
R20, R21, E40, U2, U5, U15, C19

## TOC mechanism
Little's Law gives the WIP the constraint can sustain: permissible WIP = value throughput (customer-linked merges per day) × target lead time (days). Observed open WIP above that cap is inventory that will queue at the review constraint. The gauge reports the excess, freeze count (capped at 25% of open work, per the CCPM freeze rule), and ranks freeze candidates so the least-finished, value-unlinked streams go first. It reports the Little's Law residual (observed lead time vs WIP/throughput) so a bad throughput measure cannot silently pass as a plan. Output is a freeze list, not a start list.

## Customer value link
The cap uses customer-linked merges only (outcome-link label or issue reference to a customer request), so raw PR volume cannot inflate permissible WIP. Unlinked excess is flagged and ranked first for freezing, linking engineering flow to Throughput (U15).

## Inputs and fixtures
`pulls.json`: array of PR records with `id` (string), `opened_at`, `first_review_at` (nullable), `merged_at` (nullable), `closed_at` (nullable), `last_activity_at`, `approvals` (int), `outcome_link` (string or null), optional `kit_complete` (bool), `changed_paths` (array), `target_branch`. `author`, `assignees`, `reviewers`, and per-person identity are rejected at parse time. Options: `as_of` (ISO date required), `window_days` (28), `target_lead_days` (default median created-to-merged lead time for linked merges in window), `freeze_cap_fraction` (0.25), `value_label_rule` (default non-null `outcome_link`). Fixtures: `steady-flow.json`, `agent-overproduction.json`, `batch-spiral.json`, `cap-binding.json`, `empty-window.json` with expected conditions described by their names: zero freeze/near-zero residual; value cap below raw-based cap and unlinked candidates first; residual threshold flag; freeze capped with `insufficient_by`; no-throughput error.

## CLI contract
`node tools/littles-law-freeze-gauge/bin/gauge.mjs --pulls <file> --as-of <YYYY-MM-DD> [--window-days 28] [--target-lead-days N] [--freeze-cap 0.25] [--format json|text|html] [--out <file>]`. No dependencies; Node ESM standard library.

JSON: `as_of`, `window_days`, throughput `{raw_merges_per_day,value_merges_per_day}`, `target_lead_days`, `permissible_wip` (value rate × target lead), `open_wip`, `excess_wip` (max(0, open minus permissible), rounded up), `freeze_cap` (ceil(open × fraction), `freeze_count` (min(excess, cap)), `insufficient_by`, `freeze_candidates` (`id,rank,reason,age_days,approvals,outcome_link_present`), and `little_residual` (observed mean open-to-merge lead time minus WIP/throughput; flag if absolute residual > half target). Candidate order: no outcome link, approvals ascending, oldest `last_activity_at`, id ascending. Exit 0 ok; 1 invalid input including personal fields; 2 no throughput. Same input and `as_of` produce byte-identical JSON, no wall-clock reads.

## HTML UI
`tools/littles-law-freeze-gauge/ui/index.html`: self-contained, no external scripts/network, works over `file://`. Four top stat tiles (open WIP, permissible WIP, excess, freeze count and insufficient badge); raw vs value throughput bars and cap; ranked freeze table (id, age, approvals, outcome link); residual with plain-language flag and date/window. File input/drag-drop and window/cap sliders recompute through shared `src/gauge.mjs`. Keyboard operable, aria labels, color plus text labels.

## Acceptance tests
Steady flow has zero freeze/excess and residual ≤0.5; overproduction cap uses value rate, less than raw cap, and unlinked candidates rank first; cap-binding freeze count equals cap and insufficient amount is correct; empty window exits 2 `no_throughput`, no NaN/Infinity; forbidden author field exits 1 and writes no output; repeated runs byte-identical and no forbidden identity keys; merged exactly on `as_of` counts, opened after is excluded; candidates exclude merged on/before as-of; HTML has no external scripts/URLs and shared output equals CLI JSON.
