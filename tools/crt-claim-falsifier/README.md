# CRT Claim Falsifier

This tool tests explicit aggregate claims about review rework and post-approval changes. It never assigns scores to people. Inputs are exported from existing merge, review, commit-trailer and check records; no extra filing is required. Open `index.html` locally to load the resulting JSON report, using a file picker or drag and drop. It makes no network requests.

```sh
node tools/crt-claim-falsifier/cli.mjs --demo
node tools/crt-claim-falsifier/src/cli.mjs --merges merges.json --checks checks.json --claims claims.json --json --overlay overlay.json > report.json
node --test tools/crt-claim-falsifier/test.mjs
```

Exit status is 0 if no claim is contradicted, 1 if any is contradicted, and 2 for invalid arguments, input, or schema. `--help` lists the options. Outputs are deterministic for identical input bytes; `generatedFrom` holds SHA-256 hashes of those bytes. The overlay is a proposal sidecar, never an editor modification. It includes only decidable claims; insufficient data calls for evidence gathering rather than a new check. Report and overlay omit IDs, authors, input text and correction labels. Treat source files as potentially sensitive.

## Input and interpretation

See `fixtures/` for the schema. Each merge needs a unique source ID, valid merge time, risk tier, origin class derived from a commit trailer, nonnegative integer rework rounds, normalized correction labels, manual-resolve flag, and approved and merged head SHAs. Each check has an ID, merge time, and correction labels it matches. Claim keys are unique uppercase alphanumeric identifiers; claims specify a metric, `direction` (`above` or `below`), nonnegative multiplier `threshold`, positive integer `minSamplePerSide`, and descriptive `text` and `falseIf`. These descriptions document the precommitted claim; the executable falsification rule is the direction and multiplier, so they must agree. Claims should be chosen before examining results.

For each metric, the observed value is the agent-cohort mean and the boundary is the human-cohort mean multiplied by the threshold. `above` is supported only when observed is strictly greater than the boundary; `below` only when strictly less. Equality contradicts either directional claim. A zero human baseline is valid and is compared directly, without dividing by zero. Both cohorts must meet the minimum, and check coverage also requires at least one recorded check. The metrics are:

- `rework_rate`: proportion of merges with at least one rework round.
- `mean_rework_rounds`: average rounds per merge.
- `correction_rate`: proportion with at least one correction label.
- `check_coverage`: proportion of all merges with a correction label matched by a check merged no later than that merge. No recorded checks yields insufficient data; a later check cannot cover an earlier merge.
- `manual_resolve_rate`: proportion flagged as manual post-approval conflict resolutions.
- `head_drift_rate`: proportion whose approved and merged heads differ; drift alone does not establish an unreviewed change.

C20 and C21 address agent-origin rework and corrections; E10 tests coverage by codified checks; E11 and E14 expose head drift and manual resolution; U13 tests review rounds. These are observable proxies, not proof of causation or of defect escape. The provided claims are illustrative, not universal CRT conclusions. Risk-tier counts reveal cohort composition but the comparison is pooled, so different risk mixes may confound it. Results are descriptive, not statistical significance tests; choose appropriate windows and sample thresholds before making decisions.

In Theory of Constraints terms, avoid spending scarce review capacity codifying speculation: supported or contradicted claims direct investigation, while insufficient samples direct evidence collection. Targeting actual failure demand can free review time for customer-value changes; a verdict alone does not establish customer impact.
