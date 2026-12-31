# Implementation Claim & Plan: `contract-rework-ratio`

- **Issue:** #165 (https://github.com/kesor/islo-hackathon/issues/165)
- **Title:** [micro-tool] contract-rework-ratio: Contract Rework Ratio: how much of each release's customer-visible surface change is re-work of a surface changed in the last N releases, against surface that was genuinely new
- **Branch Mutex:** `tool/contract-rework-ratio`
- **Claimed At:** 2026-12-31T21:31:31Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Contract Rework Ratio

**Title:** Contract Rework Ratio: how much of each release's customer-visible surface change is re-work of a surface changed in the last N releases, against surface that was genuinely new  
**CRT:** C19, U15, R13, E50, E51

## TOC mechanism and customer value

The customer-facing contract exposes failure demand. Repeated changes to the same public symbol consume review/release constraint capacity on work customers did not ask for. For each release split value surface (symbols added/changed with matching Added or Changed changelog entry) from rework surface (changed again within N earlier releases or changed without changelog entry); ratio is rework share. Rank re-changed symbols to guide design fixes before adding review capacity. Per release and symbol only.

## Inputs and fixtures

Git repo with release tags default `v*`; inspect public surface snapshots via `git show <tag>:<path>`. `surface.json` lists contract globs and extractor (`js-exports`, `py-all`, `cli-help`, `json-keys`). `CHANGELOG.md` Keep-a-Changelog sections Added/Changed/Fixed/Removed; symbol mentions link entries. Fixtures include scripted six-tag repo (3 surfaces, planted repeated rename), pre-extracted snapshots, linked/unlinked changelogs. Fixture r4 has one rework and one value symbol (ratio .5).

## CLI and output

`node tools/contract-rework-ratio/src/cli.mjs --repo <path> --manifest <surface.json> [--window 2] [--from <tag>] [--to <tag>] [--format json|md|html] [--out <path>]`. Node 20+, standard library. JSON `{schema_version,window_releases,releases:[{tag,value_symbols,rework_symbols,unlinked_symbols,rework_ratio}],hotspots:[{symbol,surface,changes,releases}]}`. Markdown table/hotspots; HTML inline SVG bars and sortable table. Exit 0 report, 1 usage/manifest, 2 unreadable git/no tags. Deterministic tag-version order, byte-identical for same repo/manifest. No author names/emails/commit authors.

## HTML

`tools/contract-rework-ratio/ui/index.html`, self-contained, reads JSON report via picker/drop. Inline SVG per-release bars with dashed .25 threshold, keyboard-sortable hotspot table, changelog-link detail panel. No network, scripts or fonts.

## Acceptance criteria

- Snapshot diff exact added/removed/changed sets; with window 2 symbol changed r3/r4 is rework r4; window 1 is value.
- Symbol named only in Fixed entry is rework; r4 ratio .5; deterministic bytes.
- JSON has no author/email/name keys; git integration matches snapshots (skip without git); unknown extractor exits 1, no tags exits 2.
- HTML no http(s); rendered bars match JSON ratio within 1%.
- Distinct from #147, #83, #103, #70, #44.

