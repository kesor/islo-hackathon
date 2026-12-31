# Codification Lag Ledger

Review is the constraint: recurring corrections (U13) and the cognitive cost of rebuilding context (E8) consume review capacity. Agent-copied patterns (C20/C21) can amplify this failure demand and contribute to errors (E10/E11). Rank the corrections repeated before an executable check appeared, then use that evidence to choose checks that free review capacity for customer value. Customer-linked repeats show how much of that re-explanation occurred on PRs carrying a customer reference; they do not measure revenue or prove causation. Little's Law relates repeat arrival rate and lag to rework inventory only when its usual stability assumptions hold.

## Run

Requires Node.js 18+ and, for git mode, git. No dependencies or server are needed.

```sh
node tools/codification-lag-ledger/cli.mjs --demo
node tools/codification-lag-ledger/cli.mjs --reviews reviews.json --checks checks.json --format text
node tools/codification-lag-ledger/cli.mjs --reviews reviews.json --git /path/to/repo --check-glob 'checks/**/*.js' --html report.html
node --test tools/codification-lag-ledger/test.mjs
```

`--json` selects JSON, the default; `--help` lists options. Open `index.html` or `ui/index.html` locally and load or drop a JSON report. `--html` produces a standalone viewer with the report embedded. Neither viewer sends data anywhere.

Reviews are an array of `{ "pr": 123, "created_at": "2026-01-01T00:00:00Z", "body": "...", "customer_ref": "optional" }`; checks are an array of `{ "id": "...", "merged_at": "2026-01-21T00:00:00Z", "path": "...", "text": "..." }`. Timestamps require ISO 8601 time and timezone. Customer references may occur on any review of a PR. Inputs should come from existing review and check artifacts, not new forms. Git mode reads additions matching the quoted git glob and the added file at that commit, using the ISO committer timestamp. Supply a glob that selects executable checks; the tool cannot establish whether a file actually runs or when a branch was merged.

Invalid indexed records exit 2; usage, unreadable inputs and malformed JSON exit 1. Successful reports exit 0. The report contains no people, customer references or comment bodies, but its tokens and check identifiers can still be sensitive; share accordingly.

## Interpretation

After removing fenced code, URLs and stopwords, alphabetic tokens of length at least three form sets. Reviews are ordered by time, PR, then tokens to break ties, and assigned to the first class whose first comment reaches `--min-jaccard` (default 0.35). Empty comments are counted as ignored. Check tokens present in more than 40% of checks are removed; a match requires two common tokens and `--check-jaccard` (default 0.25). The earliest matching check wins. These lexical matches are suggestions, not proof that a check implements the correction; inspect the check before acting. Matching depends on the check corpus and chosen thresholds.

The first comment establishes a class; subsequent comments are repeats, including repeats within the same PR. Repeats before the matching check are pre-codification; repeats at or after it are post-codification. Unmatched classes remain uncodified and all their repeats are pre-codification. Lag is elapsed days from the first comment to check timestamp and may be negative if a check predates the first comment. Bounced PRs count distinct PRs with a repeat, not verified change-request events. Customer-linked repeats count repeats on any PR with a nonempty customer reference. Comments in lag include first comments and all comments in uncodified classes; share uses all input comments, including ignored ones, as denominator. Counts are proxies, not individual performance metrics.
