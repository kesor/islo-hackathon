# Contract Rework Ratio

This tool compares tagged public contract snapshots and changelog entries. Repeated changes or changes lacking an Added/Changed entry are a proxy for possible rework, not proof that customers did not request them. Investigate hotspots alongside customer feedback before changing policy.

In the CRT, C19 (untraced customer outcomes) and U15 (output without demonstrated throughput) are made visible by comparing contract changes with customer-facing claims. R13's unpaced starts and E50/E51's local output can fill review and release queues with repeated surface changes. Stabilizing recurring hotspots can protect constraint capacity for customer value; the tool does not measure people or revenue.

## Run

Node 20+ and Git are required; no packages are installed.

```sh
node tools/contract-rework-ratio/cli.mjs --demo
node tools/contract-rework-ratio/src/cli.mjs --repo /path/to/repo --manifest /path/to/surface.json --window 2 --format json --out report.json
node tools/contract-rework-ratio/cli.mjs --demo --format html --out report.html
node --test tools/contract-rework-ratio/test.mjs
```

The `--json` flag selects JSON, and `--help` shows options. Formats are `json`, `md`, and `html`; `--from` and `--to` select inclusive existing tags. The tool orders `v*` tags using Git's version ordering. It compares the first tag to an empty baseline; range filtering happens after analysis, so preceding history still informs the first selected release. A window of 2 includes the current and immediately preceding release; 1 disables repeat detection. Empty releases have ratio 0. A missing changelog section is unlinked. Missing files at a tag are treated as absent. Exit 1 means usage/manifest or output error; exit 2 means a repository, tag, or snapshot read error.

Open `ui/index.html` (also available at `index.html`) locally and choose or drop a JSON report. The generated HTML embeds the report. The bars show rework share and a 25% reference, not a target. The table sorts by keyboard or mouse and the release details show matching changelog entries.

## Manifest and extraction

See `fixtures/surface.json`: each item under `surfaces` has a unique `surface`, a repository-relative `glob`, and an `extractor`. `*`, `**`, and `?` match paths. Multiple files matching a surface must not export the same symbol. Analysis uses `git show` at each tag and does not execute repository code.

- `js-exports`: line-oriented exported declarations and named export lists; declaration lines are signatures.
- `py-all`: literal `__all__` lists and corresponding single-line `def`, `class`, or assignment declarations.
- `cli-help`: long options (`--option`) and their help lines, from a committed help-text snapshot.
- `json-keys`: object keys as dotted paths, with JSON values as signatures; nested changes also change the parent object.

These intentionally lightweight extractors do not parse full language grammars, function bodies, dynamic exports, or generated help. Store representative contract files and review the exact added/removed/changed sets for false positives. Changelog sections must use Keep-a-Changelog `## [v1]` or `## [1]` release headings and `### Added`, `Changed`, `Fixed`, or `Removed` bullets. Matching is by exact symbol mention with identifier boundaries; only Added/Changed qualifies as linked value. Each added, changed, or removed surface-symbol pair counts once. A recent repeat, an unlinked change, or a removal is rework; other changes are value. Ratio is rework divided by all changed pairs. Fixed-only mentions remain unlinked. The report includes matching entries for traceability, so ensure changelog text is suitable for its intended audience.

`fixtures/create-repo.mjs /tmp/example-contract-repo` creates a six-tag example; `fixtures/snapshots.json` is its pre-extracted equivalent. This tool tracks repeated contract surface changes per release, distinct from general changelog claim reconciliation, PR throughput, review latency, and code churn tools.
