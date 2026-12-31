# Pattern Replication Fan-Out

Find marker-bearing source sites whose code reappears in shipped changes, and prioritize recurring review failure demand. This is an exploratory signal, not proof of copying, agent authorship, defects, customer value, or review time saved. It never ranks people.

## Run

Requires Node.js and, for range mode, Git. No packages or network access are needed.

```sh
node tools/pattern-replication-fanout/cli.mjs --demo
node tools/pattern-replication-fanout/cli.mjs --demo --json
node tools/pattern-replication-fanout/src/cli.mjs analyze --fixture tools/pattern-replication-fanout/fixtures/small-spread.json --json
node tools/pattern-replication-fanout/src/cli.mjs analyze --repo /path/to/repo --range BASE..HEAD --min-fanout 3
node tools/pattern-replication-fanout/src/cli.mjs html --fixture tools/pattern-replication-fanout/fixtures/small-spread.json --out report.html
node --test tools/pattern-replication-fanout/test.mjs
```

Open `index.html` directly and select a fixture or JSON analysis output. The `html` command embeds a result in a self-contained interactive report. Source links are relative to the report location; place the report at the repository root for repository-relative links. Analysis JSON retains only sources at the chosen CLI threshold, so a report made from that JSON cannot recover sources filtered out earlier. Open a fixture directly or lower the CLI threshold to explore them.

## Input and interpretation

Fixture JSON has `sources` and `prs` arrays. Each source has `site_id`, repository-relative `path`, one-based `line`, `marker`, and `text` from **before** the changes. Each PR has a unique string `id`, optional `release` label, and `hunks` with unique string `id`, `path`, and added `text`. Supply only merged PRs. Optional `codified` is an array of site IDs and optional `review_events` is an array of `{ "pr": "PR-1", "hunk_id": "h1", "change_requested": true }`. The CLI also accepts `--codified FILE` (an array or `{ "sites": [...] }`) and `--reviews FILE` (event array). Missing review events mean unknown coverage, not no rework. Provided events need complete coverage for a meaningful zero; multiple change requests on one hunk count once.

The matcher tokenizes identifiers, numbers and punctuation, forms sets of eight-token shingles, and uses Jaccard similarity of at least 0.6. Fewer than eight tokens never match. Each added hunk is attributed to the single highest-scoring source (ties use input order). Clones count hunks, `prs` and `modules` list distinct PR IDs and paths, and `rework_clones` counts matched hunks with a change request. Fan-out score is clones × (rework clones / clones), i.e. the number of reworked clones. Ties use clone count then site ID. The default minimum of three filters source rows only; totals and release buckets cover all matches. Release clone share is the fraction of supplied merged PRs with a matched hunk, not a measure of dollars or customer outcomes.

Range mode scans files at BASE for `workaround`, `anti-pattern`, `hack`, `fixme` or `temporary` (case-insensitive) and takes each marker line plus the next seven lines as a source. It compares additions in non-merge commits reachable in BASE..HEAD; commits are proxies for PRs, not verified merged PR boundaries, and review events and releases are unavailable unless supplied separately. Squashes, rebases, marker placement, file encoding, binary files, unusual diff path quoting, and changes introduced after BASE can affect coverage. Use exported PR hunks and events for actual PR-level results. Validate matches and event coverage before acting; codified means listed as covered, not that a check was verified effective.

## Constraint and customer value

C20 describes replication of existing workarounds; inherited patterns can contribute to defects (E11) and repeat change requests (U13), drawing scarce review capacity away from value-demand work (E10, C21). The leading uncodified site is a candidate for a deterministic check or source correction. Release buckets show the share of supplied shipped PRs carrying a matching pattern and the observed review requests attached to them. Compare subsequent periods after a check is introduced to assess whether rework falls and capacity can return to customer outcomes; the report does not estimate time or claim causation.
