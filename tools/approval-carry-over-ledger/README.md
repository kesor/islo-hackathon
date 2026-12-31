# Approval Carry-Over Ledger

Measure post-approval rebase churn from an existing local JSON export. This is an analysis aid, not an approval authority: it does not contact a forge, alter input files, or change review state. No person-level metrics are produced.

## Run

Requires Node.js 18 or newer; no packages are needed.

```sh
node tools/approval-carry-over-ledger/cli.mjs --demo
node tools/approval-carry-over-ledger/cli.mjs --events export.json --window-days 30 --format md
node tools/approval-carry-over-ledger/cli.mjs --events export.json --lines-per-hour 120 --json
node --test tools/approval-carry-over-ledger/test.mjs
```

Open `index.html` directly in a browser and choose or drop the JSON export. Processing stays local. The dashboard shows all records in the export; use the CLI for window filtering and optional review-hour estimates.

## Export schema

The input is an array of merged PR records. See [fixtures/demo.json](fixtures/demo.json) for examples. Each record requires `pr_id` (string or nonnegative integer), `tier` (nonempty string), `approvals` (array), `approved_diff` and `merged_diff` (unified diff strings, empty allowed), `merged_at` (timestamp), and `linked_customer_outcome` (boolean). Each approval requires `at` (timestamp no later than merge), `head_sha` (7–64 hexadecimal characters), and `reviewer_key` (16–128 hexadecimal characters, an opaque hash rather than a name). The approved diff must describe the approved snapshot represented by the export, and the merged diff must use the same baseline. No forge calls or manual filing are required. Invalid schema exits 2 and identifies the PR when available. Binary patches are unsupported.

## Interpretation

Changed `+` and `-` lines in each hunk are sorted, excluding context and headers. Matching is one-to-one, first by exact canonical content, then ignoring whitespace; matching compares canonical values directly, avoiding hash collisions. Whitespace-only matching is flagged. Hunk location and file path are not part of the comparison; moving lines between files, reordered lines, changed context, and whitespace that matters semantically can therefore produce false equivalence. Deletions of entire approved hunks are counted as changes. This heuristic cannot establish semantic equivalence or actual review decisions.

Delta lines are the larger of unmatched merged and unmatched approved changed-line counts, so replacing a hunk is counted once. Carried lines are matched merged changed lines when the classification allows carry. Full review is required when no lines map, or delta exceeds half of merged changed lines. A partial carry lists only unmatched merged hunks; removed hunks contribute to the delta but have no merged hunk to display. Unapproved and full-review records count every merged changed line as re-review. Identical approved and merged diffs are clean. A purely metadata or context rebase is carried. `whitespace_only` means whitespace-insensitive matching was needed and no unmatched lines remain.

Avoidable review lines equal carried lines, a proxy for rereading that might be avoided, not measured time. Optional `--lines-per-hour` converts that proxy to hours at the supplied rate; without it hours are null. Tier carried share is the fraction of PRs classified clean or carried, including unapproved PRs in the denominator. Customer-linked share is the fraction of merged PRs with the boolean set. Both use the same window. The default window spans the oldest through newest merge; `--window-days N` ends at the newest merge, with both endpoints inclusive. This makes runs repeatable and does not imply causation between the two shares.

E14's unreviewed post-approval conflict resolutions can contribute to E11 defects. R3 and R7's uniform gates consume scarce review capacity or encourage U6 rubber-stamping and U8 delays. Showing matched and unmatched hunks by tier makes that hidden queue visible: under Theory of Constraints, protect the review constraint and direct its capacity to new value-bearing changes. Comparing carried share with customer-linked share in the same merge window connects potential capacity release to customer outcomes, without claiming it caused them.
