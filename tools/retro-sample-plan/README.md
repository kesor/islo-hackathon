# Retrospective sample plan

R1, R3 and R7 describe a uniform human gate that consumes scarce senior review capacity; U6 warns that rubber-stamping gives false confidence. This tool selects a repeatable, risk-bounded retrospective sample before checking outcomes. It supports a decision to relax a low-risk gate while preserving review capacity for higher-risk work. E14 and E11 remain reasons to inspect the actual merged changes and their escaped defects: the sample does not prove what was reviewed before merge. The receipt reports customer-linked feature work separately from repair demand, connecting the gate decision to customer value rather than PR volume.

## Run

Node.js is the only dependency. From the repository root:

```sh
node tools/retro-sample-plan/cli.mjs --demo
node tools/retro-sample-plan/cli.mjs --history history.jsonl --rules rules.json --seed 'published-seed' --as-of 2026-12-31T00:00:00Z --window-start 2026-01-01 --window-end 2026-12-31 --json > receipt.json
node tools/retro-sample-plan/cli.mjs --history history.jsonl --rules rules.json --seed 'published-seed' --as-of 2026-12-31T00:00:00Z --outcomes outcomes.jsonl
node --test tools/retro-sample-plan/test.mjs
```

`src/cli.mjs` is also directly executable. `--help` lists options; JSON is always printed, with or without `--json`. `--html report.html` additionally creates a self-contained report with the receipt embedded. Otherwise open `index.html` or `ui/index.html` locally and load the saved receipt. Use j/k and 1/2/3 or the buttons; export outcomes JSONL and pass it to the CLI with the original inputs. The browser does not send data anywhere.

History is UTF-8 JSONL of first-parent merge records: `sha` (unique 7–64 hexadecimal characters), `merged_at` (ISO date or timestamp), nonempty `changed_files` with `path`, nonnegative integer `added` and `deleted`, optional `customer_link` string and `is_repair` boolean. Rules are JSON with `version`, `default_tier: "high"`, and rules `{id, glob, tier}`. Tiers are low, medium, high. Globs support `*`, `**`, `?`; all matches count, and the highest risk wins across all paths. An unmatched path is high. The input producer must supply complete first-parent history; the tool cannot verify that claim.

The window includes both endpoints. Date-only values mean midnight UTC; use timestamps for an inclusive end later in the day. `as_of` fixes the observation cutoff; absent it, the window end or latest history timestamp is used deterministically. Provide an explicit cutoff for auditability. The SHA-256 input hashes cover exact file bytes, including whitespace. Selection orders low-tier SHAs by SHA-256 of the JSON array `[seed, sha]`, with SHA as tie-breaker. The receipt hash is SHA-256 of compact JSON for the receipt before adding `receipt_sha256`; it is an integrity fingerprint, not a signature. Receipts contain no customer links, file paths, or identity fields. The seed and rule IDs are supplied by the operator and should not contain personal information.

The minimum n is `ceil(log(1-confidence)/log(1-tolerable))` (59 at 95% confidence and 5% tolerance). A smaller nonempty eligible frame selects a census. No outcomes are required to issue a plan; the census must be completely assessed to support a claim. Outcomes are unique selected SHAs paired with `clean`, `escape`, or `repair_needed`. Escape and repair-needed are separate categories; classify a known escape as `escape`. For zero escapes in 59 observations the exact bound is 0.04950761. The one-sided Clopper–Pearson bound treats escapes as binomial failures and requires complete outcomes to meet tolerance. This bound assumes representative, independent observations and does not establish causation or guarantee future performance; a finite census still gets the same conservative bound. Exit 0 means a valid nonempty plan, or a complete outcome claim within tolerance; 2 means an empty frame, incomplete outcomes, or a bound exceeding tolerance; 1 means invalid input. Sampling is deterministic, not a substitute for an independently chosen seed or valid risk policy.

Fixtures include a 40-merge history, rules, expected deterministic receipt, and complete zero- and one-escape assessments. The small low-tier frame is a census and neither outcome claim meets the default bound.
