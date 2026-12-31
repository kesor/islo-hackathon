# Check Codification Lag

Repeated review corrections form a queue. This offline tool groups comments across PRs and follows marked executable checks to expose waiting time and post-check recurrences. It measures classes and PRs, never people.

## Run

Requires Node.js 20 or later; no dependencies or network access.

```sh
node tools/check-codification-lag/cli.mjs --demo
node tools/check-codification-lag/cli.mjs --comments comments.json --commits commits.json --now 2026-02-01T00:00:00Z --out diagram.json --summary summary.json
node --test tools/check-codification-lag/test.mjs
```

`--json` prints the summary instead of the table; `--help` lists options. Open `index.html` directly in a browser and select both exports, or drop files named `review-comments.json` and `commits.json`. The page does not upload data. Exported diagrams can be opened in the boxes editor. The page embeds the same engine as `engine.js`; keep both copies synchronized when changing it.

## Input and interpretation

Comments are a JSON array of `{pr, merged_at, body, path}`. Commits are an array of `{sha, committed_at, subject, files: [{path, status, added, removed}], check_marker_lines: [string]}`. Timestamps must include a timezone. Supply only merged review comments and commit records from existing exports; marker lines should include added check content and any skip/disable lines relevant to the commit. No network calls or manual filing are required. Examples are in `fixtures/`.

Fingerprints lowercase comment text, replace backticks, paths, and digits with `code`, `path`, and `number`, remove common stopwords, choose the six most frequent tokens (alphabetical tie break), and sort them alphabetically. A class needs two distinct PRs. `first_seen` is the earliest occurrence; queue arrival is the first occurrence on a second PR. `lag_days` measures first seen to check (or as-of time); `queue_wait_days` measures queue arrival to check (or as-of time). A marked commit counts as a check only if it adds lines to a test/spec/check path, after queue arrival. A marked commit deleting a test, removing its lines without replacement, or containing a skip/disable marker is weakened, not service. A weakening event takes status precedence; an earlier valid check remains visible. Comments and commits after `--now` are excluded. Post-check recurrence counts distinct PRs, with weekly counts grouped by UTC Monday. One PR can occur in multiple weeks, so weekly counts need not sum to the total.

The diagram maps C20 (agent debt) into E10 (uncodified corrections) and E11 (escapes); E15 feeds U13 review rework, while C21 represents the check-codification intervention. C20's red intensity reflects the escaped-class share. E10 and E11 link claims list pending classes and recurrence counts. Recurrences are failure-demand units consuming review capacity that could otherwise deliver customer value. Rank candidate checks using recurrence frequency and local cost evidence. Little's Law relates average uncodified class WIP, codification throughput, and average queue wait over a stable observation period; this snapshot does not claim to estimate those rates. Compare with an independently supplied value-demand ledger outside this tool; no customer outcome or cost is inferred from PR counts.

The marker convention (`correction-class: <fingerprint>`) is evidence, not proof that a check is effective. File paths, skip detection and comment fingerprints are heuristics; inspect unusual cases and provide complete commit evidence. Unmarked tests cannot be attributed to a class. A check can fail to prevent a recurrence even when correctly marked.
