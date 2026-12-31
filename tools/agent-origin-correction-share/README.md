# Agent-Origin Correction Share

Review is the constraint: forced change-request rounds consume capacity (U13, E10, E11). Agent-generated work can replicate existing patterns (C20, C21); codifying a recurring correction into a check can reduce repeat demand instead of applying the same human gate to everything (R3). Compare the share alongside surviving value PRs: capacity freed from rework can serve customer value, but neither a lower share nor PR counts prove causation or revenue. No individual is scored.

## Run

Requires Node.js 18 or newer; no dependencies.

```sh
node tools/agent-origin-correction-share/cli.mjs --demo
node tools/agent-origin-correction-share/cli.mjs --events events.json --json --html report.html
node tools/agent-origin-correction-share/cli.mjs --git /path/to/repo --reviews reviews.json --agent-trailer-regex '^Agent-Origin: agent$'
node --test tools/agent-origin-correction-share/test.mjs
```

`src/cli.mjs` is also an entry point. The standalone `index.html` opens locally with demo data; load a generated JSON report using its file picker. The CLI always prints JSON. `--window-days` defaults to 30 and `--min-prs` to 10 per window. Exit codes: 0 for a report, 2 for invalid input, 3 for insufficient sample (report still printed).

## Data contract

Events JSON contains `prs` and `checks_codified` arrays. A PR has a unique string or numeric `id`, `merged_at` (ISO date or UTC timestamp, or null), boolean `value` and `reverted`, and `rounds`. Each round has `at`, boolean `forced`, and `commits`. Each correction commit has `origin` (`agent` or `human`) and nonempty `pattern_keys` (stable machine-readable keys using letters, numbers, `_`, `-`, or `.`). Each check has `pattern_key` and `merged_at`; include only actually merged checks. Fixtures give complete examples. Extract these facts from existing review/commit/check artifacts; they are not an instruction to introduce manual forms. A revert flag must reflect known reverts, including later ones.

In git mode, the review side file has the same schema except each commit uses a hexadecimal `sha` instead of `origin`; the adapter reads its commit message and classifies it with the configured regex (default `^Agent-Origin:\\s*(?:true|agent)\\s*$`, case-insensitive and multiline). An unmatched trailer is treated as human, not verified human authorship. Accurate attribution requires a reliable trailer convention and mapping corrections to the origin of the corrected hunk; a correction commit's own trailer is only a proxy, not proof of hunk provenance. No Git identities or messages enter the report.

The earliest merged check whose key appears in any forced correction anchors the comparison. Only forced rounds tagged with that key enter the share. A round is counted once even if it has multiple commits; a mixed-origin round is agent-associated. Windows are `[check - days, check)` and `[check, check + days)`. The sample threshold counts distinct PRs with a matching forced round in each window. Surviving throughput counts all merged, non-reverted value PRs in each time window, not just correction PRs. Uncodified clusters count forced rounds containing an agent-associated key with no merged check anywhere in the supplied data; a round may appear in multiple clusters. The result is descriptive, sensitive to classification and coverage, and does not estimate hours saved. `not_agent_origin` takes precedence when no agent-origin correction exists; otherwise an unmatched check produces `no_check_codified`, and a matched check with too few PRs in either window produces `insufficient_sample`.
