# Implementation Claim & Plan: `wip-interference-rope`

- **Issue:** #283 (https://github.com/kesor/islo-hackathon/issues/283)
- **Title:** [micro-tool] wip-interference-rope: WIP Interference Rope: admit the most-finished stream per shared-file cluster and hold the rest
- **Branch Mutex:** `tool/wip-interference-rope`
- **Claimed At:** 2026-12-31T23:24:02Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# WIP Interference Rope

**Slug:** `wip-interference-rope`  
**Title:** WIP Interference Rope: admit the most-finished stream per shared-file cluster and hold the rest  
**CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism

Open streams that change the same files share one review and merge constraint. Clusters are connected components of a churn-weighted file-overlap graph. Within each cluster the rope admits one stream, ordered approved, review, older open, and holds the others. Held streams are the work to stop starting, and their overlap churn is the rework exposure if they land.

## Customer value link

Holding interfering work cuts parallel rework that consumes review capacity without shipping value (U2, U5), so more capacity reaches streams that carry request links. Count held value-linked streams separately.

## Inputs and fixtures

`fixtures/streams.json`: six open streams with states, ages, optional `value_link`, and per-file churn. Git mode reads merge-base, `diff --numstat`, and `log` from a local repository.

## CLI contract

- `node src/cli.mjs analyze <streams.json|array> [--threshold 0.05] [--json]`
- `node src/cli.mjs git <repo> --base <ref> <branch...> [--threshold N] [--json]`

Exit 0 on success, 1 on usage or input error.

## HTML UI

`ui/index.html` is zero-dependency and accepts pasted CLI JSON. Show stat tiles (streams, independent, held share, held value-linked, held untraced, overlap churn) and one table per cluster with admit and hold. Support light and dark via `prefers-color-scheme`; no external resources.

## Acceptance tests

1. Fixture yields clusters `{billing-retry, billing-rounding}` and `{export-index, export-csv}`; docs and dependencies stay independent.
2. Admit ordering: approved beats review beats older open.
3. Rope equals held streams exactly; overlap churn for `export-csv` equals 222.
4. Summary counts are consistent: held 2, `held_share` 0.333, `held_value_linked` 2, `untraced` 0.
5. Threshold 0.99 yields no clusters.
6. Similarity is symmetric and 1/3 on the worked example.
7. Output is invariant to input order.
8. Invalid input (empty id, negative churn, bad state, duplicate id) throws a clear error.

