# Approval-Tier Receipt

Compare the tier stamped at approval with the actual change in each first-parent merge. The tool runs locally with Node.js and Git; it needs no npm packages or network access.

```sh
node tools/approval-tier-receipt/cli.mjs --demo
node tools/approval-tier-receipt/bin/approval-tier-receipt.mjs --repo /path/to/repo --base v1.0 --since 2024-01-01 --approvals approvals.json --classifier classifier.json --json > receipt.json
node tools/approval-tier-receipt/cli.mjs --repo /path/to/repo --base v1.0 --since 2024-01-01 --approvals approvals.json --classifier classifier.json --html receipt.html
node --test tools/approval-tier-receipt/test.mjs
```

Open `index.html` directly and choose a JSON receipt, or open the generated HTML report. The status selector and file input work with a keyboard. The demo builds a disposable Git repository and deliberately exits 1 for its escalation. Exit codes are 0 for no escalations (even if unstamped), 1 for at least one escalation, and 2 for invalid inputs or Git errors. An unstamped merge is never counted as covered.

## Input contract

The classifier is JSON with `tiers`, ordered from lowest to highest, and `rules`, each with a JavaScript regular expression `pattern` matching a repository-relative path and a `tier`. See [fixtures/classifier.json](fixtures/classifier.json). The first tier is the default for unmatched paths; the highest matching tier across changed paths wins. Paths include additions, modifications, and deletions; renames are treated as deletion plus addition. Define tiers and rules to match your gate policy.

Approvals JSON contains an `events` array. Each event has the full 40-character `merge` commit SHA, `tier`, and `at` timestamp; optional `outcomes` is an array of customer-outcome tags and optional `gate_minutes` is a nonnegative number of gate minutes already captured by existing systems. Example:

```json
{"events":[{"merge":"0123456789012345678901234567890123456789","tier":"low","at":"2024-01-01T12:00:00Z","outcomes":["customer-request-42"],"gate_minutes":15}]}
```

Export these records from existing review events and tier stamps, keyed to the eventual merge SHA. The latest timestamp at or before the merge commit time wins; ties use input order. Missing or later stamps are unstamped. No identity fields are read or emitted. Outcome tags and gate time are optional; unknown time is counted separately from known minutes. The tool does not infer review time or customer value from commits.

## Interpretation and limits

For each merge in `base..HEAD`, `git log --first-parent --merges --since` selects merge commits, and `git diff first-parent...merge` classifies the complete change introduced to the target branch, including conflict resolution. Equal tiers are **covered**, a higher merged tier is **escalated**, a lower tier is **decreased**, and no qualifying stamp is **unstamped**. This compares tiers, not individual approved file content: changes within a tier can still need review. Squash and fast-forward commits are not merge commits and are outside this report. Git commit timestamps and the supplied stamps must be trustworthy; this tool does not verify their provenance. A base must be an appropriate ancestor of HEAD. Empty reports are possible when no merges match the range and date.

R1/R3/R7's uniform gate uses scarce approval capacity regardless of risk, while U6's approval label can imply coverage it does not provide. E14 conflict resolution may introduce unreviewed changes and contribute to E11 defects. Escalated merges and their known gate minutes expose failure demand at the constraint so teams can improve routing and gate policy. Outcome tags connect those receipts to customer demand when present; merge counts or tags alone do not prove customer outcomes or revenue.
