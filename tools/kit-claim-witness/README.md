# Kit Claim Witness

A local, zero-dependency analysis of verification claims against successful CI runs on each PR's current head. It uses existing PR and CI artifacts and does not score people.

## Run

Requires Node.js 18 or later. From the repository root:

```sh
node tools/kit-claim-witness/cli.mjs --demo
node tools/kit-claim-witness/cli.mjs --prs data.json --as-of 2026-01-01T00:00:00Z --format text
node tools/kit-claim-witness/cli.mjs --prs data.json --out report.json
node --test tools/kit-claim-witness/test.mjs
```

`--help` lists options; `--json` selects JSON. The demo reads the bundled fixture. Open `index.html` or `ui.html` directly in a browser and choose or drop a JSON file; data stays local.

## Input and interpretation

See `fixtures/sample-prs.json` for the input schema. Each PR needs `id`, `state` (open, merged, closed), `area`, `head_sha`, `body`, `opened_at`, and `rounds` with `decision` and `at`. Each CI run needs `pr_id`, `name`, `head_sha`, `conclusion`, and `completed_at`. Dates are ISO 8601 timestamps with timezone. Additional fields, including identities, are ignored. Claim lines must be `- verify: name` in a `## Verification` section; names are trimmed, lowercased, and whitespace collapsed. A successful matching run on the exact PR and head witnesses each claim. Any success is sufficient even if another run failed. Runs on an older head do not count.

The report groups all PRs by whether every claim is witnessed, any claim is unwitnessed, or there are no claims. Open PRs are listed as holds, including those without missing claims, so their readiness can be inspected. First-round yield is first-round approvals divided by closed or merged PRs with at least one round; it is null when the denominator is zero. Mean rounds includes all PRs in the cohort, including open PRs and those with no rounds; it is null for an empty cohort. The claim rate divides unwitnessed claims by all declared claims and is null when there are none. Missing claims are normalized. `as_of` is a report label, not a historical cutoff; when omitted it is the latest CI completion timestamp, or null if no runs exist. Input should already represent the snapshot being studied.

## Why this matters

E15 → U13 describes incomplete verification sending work back through review; E7/E8 capture the reviewer context rebuild and rework that consumes constrained capacity. Comparing first-round yield and merged counts across cohorts can help teams investigate whether witnessed kits protect that capacity and move customer-value work toward release. A merge is only a release-bound proxy, not proof of customer value, and cohort differences alone do not establish causation. No-claim PRs are reported separately rather than treated as verified.
