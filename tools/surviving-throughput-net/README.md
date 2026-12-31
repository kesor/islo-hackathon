# Surviving Throughput Net

Compare gross released change with the value that remains untouched by identified failure demand. R13 encourages more starts; E50/E51 and U15 describe output rising without comparable customer throughput. C19 is the missing customer connection: a changelog reference supplies an observable link without asking engineers to file another form. This is a flow signal, not a revenue estimate or proof of customer outcomes. Added plus deleted lines are a crude size proxy, not Goldratt's monetary throughput.

## Run

Node.js (no packages) is required for the CLI; open `index.html` directly for the interactive view. Select JSONL and optionally a changelog locally, or use the demo. Arrow keys select buckets; Enter shows commit SHA and subject. No data is sent anywhere.

```sh
node tools/surviving-throughput-net/cli.mjs --demo
node tools/surviving-throughput-net/cli.mjs --demo --json
node tools/surviving-throughput-net/src/cli.mjs from-git --repo . --since 2025-01-01 > commits.jsonl
node tools/surviving-throughput-net/src/cli.mjs analyze --input commits.jsonl --bucket week --window-days 14 --as-of 2025-03-01 --changelog CHANGELOG.md --format json
node tools/surviving-throughput-net/src/cli.mjs html --input commits.jsonl --out report.html
node --test tools/surviving-throughput-net/test.mjs
```

`analyze` also supports `--format md`. `html` embeds sanitized commit data into a portable copy of the UI. `from-git` outputs commit date, subject, body and numstat without author information; binary changes count as zero lines. Input is one JSON object per line: `sha`, ISO `date`, `subject`, optional `body`, and `files` containing `path`, nonnegative integer `added` and `deleted`. Optional `author` and other unrecognized fields are discarded. A `release` string on every commit is required for release mode; commits with the same label form a release, ordered by first commit date. Weekly buckets start Monday UTC. Git export does not infer release labels.

## Interpretation

Reverts are recognized by a Revert subject or “This reverts commit SHA” body. A reference resolves a unique SHA prefix; revert chains trace to the original value and count its loss once. Fix/hotfix subjects and Fixes/Closes # references are failure demand; they affect earlier value commits sharing a file within the configured window. Reverts without resolvable references remain failure demand but cannot identify lost value. These heuristics can over- or under-attribute rework; a reverted revert is still failure demand and does not restore the value in this conservative measure. All lines of a targeted value commit are treated as non-surviving, not a line-level diff.

Gross and failure lines count added plus deleted lines in their respective commit buckets; rework share is failure lines divided by gross plus failure lines. Surviving ratio is surviving value lines divided by gross value lines. A bucket closes after its end plus the window (release end is its latest commit timestamp); until then its survival and ratio are null, and the chart is hatched. Comparisons require adjacent closed buckets: `OUTPUT_WITHOUT_NET` means gross increased at least 25% while surviving value increased at most 5%; `REWORK_BURN` means rework share at least 30%. `CUSTOMER_GAP` means fewer than half of surviving lines reference a changelog entry by full SHA or PR number. If no changelog is supplied, linked lines are unknown and no customer gap is asserted. Zero denominators yield null ratios. Commits after as-of are excluded. Only flag and commit-level flow data are reported; no people metrics are computed.
