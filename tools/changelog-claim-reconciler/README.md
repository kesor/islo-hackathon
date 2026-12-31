# Changelog Claim Reconciler

Release notes are customer-facing claims, while merged code is only a possible contribution to customer value. This tool gives each claim a trace receipt and identifies merged features and fixes with no matching claim. C19's missing customer linkage and U15's unverified customer outcome can hide behind R13's pressure to start work and E50/E51's growing local output. Reconciling the release record makes that gap visible so a team can investigate customer value instead of treating commit volume as Throughput. A match is evidence of a connection, not proof of adoption or revenue. There is no person-level measurement or manual filing.

Requires Node 18+ and Git for repository mode; no packages or network. Run from the repository root:

```sh
node tools/changelog-claim-reconciler/cli.mjs --demo
node tools/changelog-claim-reconciler/bin/reconcile.mjs --repo . --changelog CHANGELOG.md --version 1.0.0 --from v0.9.0 --to v1.0.0 --json report.json --html report.html
node --test tools/changelog-claim-reconciler/test.mjs
```

Open `report.html` directly, or open `tools/changelog-claim-reconciler/index.html` and select a generated JSON report. The standalone report supports j/k row navigation. `--help` lists all options. `--json` prints JSON; `--json FILE` writes it. `--html FILE` embeds the report in a self-contained page. Without output options, JSON is printed. `--paths N` sets path-prefix depth (default 1).

Repository mode reads non-merge commits reachable from `--to` (default HEAD), excluding those reachable from `--from`; without `--from` it includes all reachable history. Select the correct release range explicitly. Offline mode uses `--git-log FILE --changelog FILE`: each nonempty line is a JSON object with a unique hexadecimal `hash`, a `subject`, and a `paths` array of strings. Extra fields are discarded. Malformed records and unsupported changelog lines are errors. Changelogs use level-two release headings and level-three section headings with one bullet per claim; by default the first release other than Unreleased is selected. Explicit `--version` matches the heading exactly.

Conventional `feat` and `fix` subjects (including scopes and breaking markers) are candidates; other conventional types are excluded and counted, and unprefixed subjects are unknown. Shared `#N` references take priority; remaining candidates need Jaccard token overlap of at least 0.5. Edges are greedily ordered by reference, overlap, claim line, then commit hash; each claim and commit is used at most once. Paths only group invisible commits, so a commit touching multiple prefixes appears in each group. Claim yield is traced claims divided by claims; invisible share is unmatched value commits divided by value commits (zero when there are none). Defaults are minimum yield 0.9 and maximum invisible share 0.2; equality passes. Exit codes: 0 CLEAR, 1 UNTRACED_VALUE, 2 input/usage error, 3 NO_CLAIMS. These heuristics can miss synonyms or link unrelated claims; inspect the receipts.
