# Freeze Rank Stability: is each WIP freeze candidate robust to the ranking key, or does the freeze hinge on an arbitrary sort?

- **Slug:** `freeze-rank-stability`
- **CRT:** R20, R21, E40, U2, U5

## TOC mechanism and customer value

For the Drum-Buffer-Rope freeze, compute five independent rankings over open work items; count bottom-quartile membership per item. Classify robust (all five), key-dependent (one to four), or kept active (none); measure agreement using pairwise Kendall tau-b; flag freezes removing review-ready items. Robust freezes stop starts that would not ship on the next release train. Flag customer-linked items in the key-dependent band so release timing is not delayed by an unnoticed sort choice.

## Inputs

`items.json`: `id, opened_at, last_commit_at, diff_lines, kit_markers (0-3), review_requested, customer_ref`. Drop author, reviewer, and assignee with a warning. Adapters: `ingest-git` (local branches), `ingest-glab` (glab API merge request JSON). Fixtures: `small-12.json` with golden expected JSON, `ties-8.json`, `empty.json`, `single.json`.

## CLI and output

Entry: `node tools/freeze-rank-stability/src/cli.mjs`. Commands: `analyze --items --as-of --fraction 0.25 --format json|text`; `ingest-git --repo --base [--out]`; `ingest-glab --in [--out]`; `ui --out <file.html>`. Ranking keys: K1_progress, K2_youngest, K3_largest, K4_stalest, K5_non_customer. Exit 0 ok, 1 input error, 2 bad arguments. Zero dependencies, Node 18+, ids only, no people fields in output.

## HTML

`tools/freeze-rank-stability/ui/index.html`: self-contained HTML/CSS/JS, file:// compatible, inline SVG rank strips, light/dark, labels on every band. File/as-of controls, fraction slider 0.10–0.40, load/drag-drop; columns for robust freeze, key-dependent, kept active; rank strips with cutoff; tau-b matrix and mean; review-removal panel; collapsible ties/warnings. Slider recomputes in-browser. Tab/Enter/Escape and visible focus.

## Acceptance

Tests: `node --test tools/freeze-rank-stability/tests/*.test.mjs`. Small-12 matches golden byte-for-byte; each key freezes ceil(.25×12)=3; bands partition IDs without overlap; ties output identical across 100 runs. Empty/single exit 0 with mean_tau null; tau-b in [-1,1], identical keys=1. No people values in output/UI. Git adapter on temp repo yields branch-name ids; glab fixture matches git schema. UI works offline and slider changes bands. Only `tools/freeze-rank-stability/` is created; protected root artifacts remain untouched.
