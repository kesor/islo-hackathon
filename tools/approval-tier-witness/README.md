# Approval Tier Witness

A zero-dependency release-boundary audit of whether the tier label at approval is supported by the approved diff and remains valid through merge. R1/R3/R7's uniform approval gate overloads the constraint; trustworthy tiers can route low-risk work without treating a rubber stamp (U6) as evidence. Comparing the approved and merged trees exposes tier changes after approval (E14) that can contribute to escaped defects (E11). Customer-linked attestation share connects this control to shipped customer value rather than PR volume. These ratios describe merged work, never people. They do not prove customer outcomes, review quality, or defect causation.

## Run

Requires Node.js 18 or newer; no installation or network access is needed.

```sh
node tools/approval-tier-witness/cli.mjs --demo
node tools/approval-tier-witness/cli.mjs --events events.json --diffs diffs.json --policy policy.json --json > report.json
node tools/approval-tier-witness/cli.mjs --events events.json --diffs diffs.json --policy policy.json --html report.html --since 2026-01-01 --exit-on-gap
node --test tools/approval-tier-witness/test.mjs
```

The equivalent entry point `src/cli.mjs` accepts the same options. Without `--json` or `--html`, output is a text summary; `--demo` prints the fixture report as JSON. Open `index.html` directly with `file://` and paste, select, or drop a JSON report. The generated HTML embeds the report and also works offline. Use j/k to focus gap rows and Enter to expand them. Exit status is 0 for a report, 1 for gaps when `--exit-on-gap` is set, and 2 for invalid input, policy, options, or I/O errors.

## Input contract

Export machine-readable events and numstat data from existing systems; no manual filing is required. See `fixtures/` for complete examples. Events are an array of merged MR objects:

- `mr_id` is a unique string or number; `merged_sha` is the merged head; `customer_linked` is a boolean derived from an existing customer link (missing means false).
- `events` is an array of `{type, timestamp, ...}`. Timestamps are ISO date-times with timezone. Types are `label_set`, `label_removed`, `commit_pushed`, `approved`, and `merged`. Labels are exactly `low`, `medium`, or `high`. Pushes require `sha`; approvals use their `sha` or the latest pushed head. A merge may include `sha` and must agree with `merged_sha` and the latest pushed head. An optional `actor_role` is a team role, not a person's identity. Input order breaks equal-time ties.
- The diffs object maps every approved and merged SHA to an array of `{path, added, removed}` with nonnegative integer numstat counts. Each diff must cover the entire change at that head, not just commits since approval. Missing diffs are errors, never implicit low risk.
- Policy contains `version`, `default_tier`, `rules` (`glob`, `tier`, `reason`), and optional `escalate_if` (`lines_over`, `paths_count_over`). Tiers ascend low, medium, high. Globs support `*` within a path segment and `**` across segments; character classes, braces, escapes, `?`, and negation are rejected. Every matching rule applies and the highest tier wins. If either threshold is exceeded, raise the resulting tier one level, capped at high; changed lines are added plus removed. Threshold comparisons are strictly greater than. Policy is supplied for the audit and is not inferred historically; select the version that governed the approvals being audited.

The latest approval before merge binds its label and head. A later approval starts a new boundary. A label change after that approval remains a gap even if reversed. Missing approval, missing approval label, an understated approval label, or a different merged SHA whose recomputed tier differs are gaps. A different SHA with the same tier alone is not a gap. The report includes rule and path evidence for both heads. A missing approval is reported as a gap, not attested; missing evidence required to compute a tier is an input error.

`--since` includes merges at or after the given UTC date. `by_tier` groups by recomputed merged tier; gap rate counts MRs with one or more gaps, not gap events. Customer-linked share is attested customer-linked merges divided by all customer-linked merges. Unattested high-tier share is unattested high-tier merges divided by all high-tier merges. Empty denominators are `null`. Multiple gap entries can describe one MR. No author or actor identity is emitted.

## Limits

This is an observational witness, not an approval gate, a person score, or proof that an approval covered a particular hunk. It assumes complete ordered event exports, accurate diff snapshots, and a customer-link signal supplied by the source system. It does not infer missing history, revoke approvals, validate labels outside the three tier labels, or decide whether a change delivered value. A same-tier change after approval may still deserve renewed review.
