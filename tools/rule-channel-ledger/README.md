# Correction Channel Ledger

Compare repeat repair signals after changes to prose rules and executable checks. C20/C21 describe correction knowledge being copied or codified in different channels; repeated repairs (E10/E11) spend review and CI capacity, including reviewer rebuilding effort (E8). Directing improvement to a channel with more repeat signals can reduce failure demand and free the constraint for customer outcomes. This is a diagnostic proxy, not a causal estimate or a measure of individual performance.

## Run

Requires Git and Node.js; no dependencies or manual filing.

```sh
node tools/rule-channel-ledger/cli.mjs --demo
node tools/rule-channel-ledger/cli.mjs --repo . --since 2026-01-01 --horizon-days 30 --min-sample 4 --json > ledger.json
node tools/rule-channel-ledger/cli.mjs --from-json commits.json
node --test tools/rule-channel-ledger/test.mjs
```

`rule-channel-ledger.mjs` is an equivalent entry point. `--json` is optional because output is always JSON. `--help` lists options. Unknown arguments and invalid input exit 2. Open `index.html` directly and load or paste the report; the browser makes no network requests. The included example is available offline.

## Data and interpretation

Git input uses `git log -p --unified=0` with commit dates and subjects. Pre-parsed input is a JSON array, or `{ "commits": [...] }`, with entries such as `{ "date": "2026-01-01T12:00:00Z", "message": "Document correction", "files": ["RULES.md", "src/a.js"] }`. Dates must be parseable and `files` must be paths. Extra fields, including author identities, are ignored and never output. A commit counts once per channel even if it touches several matching files, and can count in both channels.

The tool classifies `AGENTS.md`, `CONTRIBUTING.md`, rule-named Markdown and files under `rules/` as prose; test paths, test/spec filenames, workflows and common check configuration files as checks. Other non-document paths are source paths. An event is a commit touching a channel file. It is unmeasurable if it has no source path in the same commit; otherwise it is censored if its full horizon extends past the newest commit. A measurable event recurs if a later commit within its horizon touches a shared source path and its subject contains fix, bug, repair, regression, or revert. Later means later in sorted history, including commits with equal timestamps. This deliberately simple heuristic misses corrections split across commits, renamed paths, differently worded repairs, and rule/check paths outside these patterns; it can match unrelated repairs or routine documentation. A check change is not necessarily a new check. Review examples before acting.

Rates are recurred events divided by measurable events; a missing denominator produces `null`. A channel with fewer than `--min-sample` measurable events yields `insufficient-evidence`; otherwise an absolute rate gap of at least 0.2 yields `prose-leaking` or `check-leaking`, and a smaller gap yields `no-channel-difference`. Defaults are 30 days and 4 events. These thresholds are decision aids, not statistical significance tests.

`--since` includes events and commit counts from that instant onward, while the newest commit in the full input sets `asOf`. `monthly` groups events by their commit month and counts unique matching repair commits in their own month, only for measurable events, alongside all commits in that month. An event can have several hit commits and a hit can match multiple events, so monthly hits and recurred events need not match. Counts are signals, not proof that a repair produced no customer value. History with merges, shallow clones, missing patches, or incomplete observation periods can distort results.
