# Control escape attribution

This tool links shipped defects to the first control that did not hold, and compares those escapes with customer-linked merges in each release. It uses Git and an existing forge export; it does not rank people or require engineers to file a form.

In the CRT, a uniform gate (R1, R3, R6, R7) can overload review or become a rubber stamp (U6). Unreviewed changes and hand-resolved conflicts after approval (E14) may reach customers as defects (E11). These rates identify where to investigate control capacity and policy. Customer-linked merges provide context for value delivery, not a proxy for revenue. A correlation is not proof that a particular gate caused a defect.

## Run

Requires Node.js 20+ and Git. No packages or network access are needed.

```sh
node tools/control-escape-attribution/cli.mjs --demo
node tools/control-escape-attribution/cli.mjs --repo /path/to/repo --branch main --controls controls.json --policy policy.json --format json > analysis.json
node --test tools/control-escape-attribution/test.mjs
```

Open `index.html` locally and select or paste `analysis.json`. `--json` is an alias for `--format json`; `--format text` prints a compact report. `--window-days N` selects merges since N days before the first-parent tip's Git commit time, so repeated runs against an unchanged ref are deterministic. All reachable fixes and reverts are considered, including those outside the merge window. Exit codes: 0 success, 2 invalid input, 3 Git error.

## Input contract

`controls.json` is an array, one record per first-parent merge commit (a squash commit also works):

```json
[{"pr":12,"merge_sha":"0123456789abcdef0123456789abcdef01234567","merged_at":"2026-01-02T12:00:00Z","release":"1.2","assigned_tier":1,"approvals":[{"sha":"0123456789abcdef0123456789abcdef01234567","at":"2026-01-02T11:00:00Z"}],"sampled":true,"conflict_resolved_files":[],"customer_linked":true}]
```

All fields are required; `sampled` and `customer_linked` are booleans, `pr` is a positive integer, and timestamps must include a timezone. Approval records represent individual approvals in the forge export, without identities; the input must include only valid approvals. Approvals after merge are rejected. The merge and approved SHA must exist locally; merges must occur in the branch's first-parent history. Do not include duplicate PRs or merge commits.

`policy.json` is an ordered array of rules:

```json
[{"tier":0,"path_globs":["**"]},{"tier":1,"path_globs":["src/**"]},{"tier":2,"path_globs":["secure/**"]}]
```

Tiers are nonnegative integers: higher is stricter, and tier N requires N approval records. The lowest declared tier is the retrospective-sampling tier. For each changed path, all matching rules are considered and the highest tier wins; the maximum over paths determines the required tier. `*` matches within a path component, `**` across components, and `?` one non-slash character. Unsupported glob syntax and unknown policy fields are rejected. Unmatched paths are reported as a rule gap if no earlier control failed. Tier assignments must appear in the policy.

The first-parent merge diff supplies changed paths. `Fixes-PR: <number>` on its own line or `This reverts commit <sha>` in a later first-parent commit maps a defect to its original exported PR. Each original PR counts at most once even if multiple fixes or reverts refer to it. Missing origin records, other fix conventions, and defects without a matching fix or revert cannot be observed. A release is the origin merge's release, not the fix release.

## Interpretation

Controls are evaluated in this order: tier mismatch; too few approvals; any tree difference between the latest approval SHA and merge SHA; listed conflict-resolved files; unsampled lowest-tier merge; rule gap. A defect with all checks passing is assigned to `rule_gap`, meaning the available controls did not explain it. Drift compares complete trees and can include unrelated base-branch changes; conflict files are a conservative signal and the export must indicate hand-resolved files requiring review. Sufficient approval counts do not establish review quality or detect rubber stamps by themselves. These signals call for investigation, not automatic blame.

Exposure is a merge reaching a control after earlier checks pass; sampling exposure includes sampled and unsampled lowest-tier merges, including merges without known defects. As required for the common approval denominator, approval-gate exposure counts **all** window merges, including tier failures. Each escape is attributed once. A zero denominator yields `null`, not zero. Rates can change as later fixes become visible. Release attribution segments sum to its known escapes. JSON includes only PR numbers, releases, aggregate counts, and control names. Identity-related keys found in inputs are listed by key name under `stripped_fields`; their values are never emitted.

The fixture descriptions in `fixtures/scenarios.json` and policy are turned into isolated Git histories by the test suite. They cover clean work, tier mismatch, approval shortfall, drift, hand-resolved conflicts, missing sampling, and an unexplained escape.
