# Auto-Approval Sample Power

This read-only tool estimates whether a retrospective audit can detect escapes in auto-approved merge changes, and how much of the human review constraint the audit consumes. R3 and R7's uniform gate can overload review (E2); rubber-stamped control (U6), unreviewed changes (E14), and escapes (E11) remain risks when the fast lane bypasses it. Sampling uses scarce review capacity, so compare its cost against the capacity freed and the auto-lane changes that actually reach a release. Reverts, fixes and hotfixes are failure-demand signals, not customer throughput.

## Run

Requires Node.js 18+ and Git; no packages or network access. From the repository root:

```sh
node tools/auto-approval-sample-power/cli.mjs --demo
node tools/auto-approval-sample-power/cli.mjs --repo /path/to/repo \
  --rules tools/auto-approval-sample-power/fixtures/tier-rules.json \
  --plan tools/auto-approval-sample-power/fixtures/plan.json --format json --out report.json
node --test tools/auto-approval-sample-power/test.mjs
```

`--help` lists options; `--json` selects JSON. `--format md` produces a compact table, and `--format html` embeds the report in the offline dashboard. Alternatively open `index.html` directly and load or drop a JSON report. The rate slider uses the original seed's sample scores, so it replays exactly which changes the CLI would select at another rate. The power curve is a statistical scenario, while the verdict uses the actual deterministic sample count.

Rules are JSON: `version` is an integer and `rules` is an array of `{ "tier": "low|standard|high", "paths": ["glob"], "markers": ["text"] }`. `*` matches within a path component and `**` crosses directories. Markers search the first-parent diff, including removed lines. The highest matching tier wins; unmatched changes default to low, so include all relevant paths in your controlled policy. Each rule matches any path or marker. Only first-parent merges are candidates. Without approval events low-tier merges are assumed auto-approved; with events, the latest event for a SHA overrides that assumption. `type` of `auto`, `auto-approved`, or `auto_approved` means auto; other event types mean not auto. Events are JSONL with `sha`, `type`, and `timestamp`; reviewer role may be present but is never reported.

The JSON plan accepts `r` (0–1), `p_target` and `c` (both strictly between 0 and 1), `window_days`, `review_minutes`, `max_sample_share`, and `seed`. Defaults are 0.1, 0.05, 0.95, 14, 20, 0.5 and empty string, respectively. The same per-sample review time estimates both the review avoided per auto-lane merge and the audit cost; it is a capacity assumption, not measured time. Sample selection hashes the SHA concatenated with the seed and compares the first eight hex digits divided by `0xffffffff` with `r`.

Pass `--releases FILE` with one Git tag or commit ref per line. A merge is released if it is an ancestor of any supplied ref. With no release file, release counts and flags are `null` (unknown), not zero. A supplied empty file means no releases. `--since` and `--until` filter candidate merge dates inclusively, but later first-parent history is still scanned for escapes. Release reachability is not limited by the date filter. Git commit author dates are used without collecting author identities. Reports use the repository directory basename only.

An escape is a later first-parent commit in the configured time window whose message references the merge SHA in a revert or a `Fixes:`/`Reverts:` trailer, or whose message contains `hotfix` and touches a shared path. Each original merge is counted once. These are heuristics: short or missing references, path overlap and incomplete first-parent history can miss or falsely attribute escapes. The ledger lists the original merge, not the fix. Only groups of at least five auto-lane merges appear with values or ledger entries; smaller nonempty groups appear as `suppressed: small-group`. Empty tier-weeks appear as `n/a`.

The required sample size is `ceil(log(1-c)/log(1-p_target))`. Observed-escape detection probability is hypergeometric with `round(N*r)` draws; actual deterministic samples can differ in size. Minimum rate and the curve use `ceil(N*p_target)` target escapes, a finite-population convention, and bisection to better than 1e-6. A required sample larger than N remains under-powered even if the finite-population curve reaches the confidence target. Verdict priority is empty, under-powered, over-budget, adequate. A zero audit-hour denominator yields `null`, not an infinite throughput ratio. Sampling is retrospective and cannot prove a change safe; unseen escapes and immature observation windows limit conclusions.

Exit statuses are 0 for success, 2 for invalid input and 3 for an unreadable Git repository. Writes occur only to stdout or the explicit `--out` path. No names, email addresses, reviewer IDs or individual scores are included in reports. The fixture history is synthetic; `expected-summary.json` is a regression snapshot and math tests independently check the formulas.
