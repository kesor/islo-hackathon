# Post-approval drift audit

An approval is attached to a revision, but a later rebase or conflict resolution can change it before landing. E14 → E11 describes the resulting unreviewed-code risk; uniform gates (R1, R3, R6, R7) can leave an approval looking effective when it no longer covers the change (U6). This tool directs scarce review capacity toward drift and tracks the observed drift associated with released PRs. Released lines are exposure, not proof of a defect or customer value. It measures PRs and code, never people, and reads existing machine-produced evidence without a filing workflow.

## Run

Node.js 18 or newer; no dependencies.

```sh
node tools/post-approval-drift-audit/cli.mjs --demo
node tools/post-approval-drift-audit/cli.mjs --events events.json --range-diff-dir captures --tiers tiers.json --out report.json --html report.html
node tools/post-approval-drift-audit/cli.mjs --events events.json --git /path/to/repository --tiers tiers.json --out report.json --fail-above-lines 10 --fail-tier high
node --test tools/post-approval-drift-audit/test.mjs
```

`src/cli.mjs` is also an entry point. `--json` prints JSON even with `--out`; `--help` lists options. Exit status: 0 success, 2 invalid input or insufficient evidence, 3 observed high-tier line count above the threshold. A threshold is evaluated over the sum for all high-tier PRs, and fails closed with status 2 if high-tier counts are known to be incomplete. Open `index.html` locally and load the JSON, or open the generated self-contained `report.html`. Sort with table headings; arrow keys move rows, Enter expands, T changes tier, and R toggles released-only.

## Evidence contract

Events are an array with numeric `pr`, hex `approved_sha`, `pre_merge_sha`, `merged_sha`, `merge_method` (`merge`, `squash`, or `rebase`), `released_tag` (string or null), and `changed_paths` (strings). Do not include identities. Optional `base_sha` selects the common base for live range-diff; otherwise Git's merge-base of the two heads is used. Supply the real PR base where that merge-base does not represent both patch series. Optional nonnegative integer `merged_lines` supplies the denominator for the tier's line share. It must use the same added-plus-removed line convention as the numerator. If any denominator or required line count is missing, the share is null; an empty denominator also yields null. A ratio may exceed one because patch churn is not a distinct set of final lines.

Tiers are an ordered JSON array of `{ "glob": "security/**", "tier": "high" }` rules. First match wins per path, with standard as the default; the PR gets the highest tier among its paths. `*` does not cross `/`, `**` does, and `?` matches one non-slash character. An empty path list defaults to standard.

Capture `git -c color.ui=false range-diff --no-color BASE..APPROVED BASE..PRE_MERGE` as `pr-<id>.txt`. Keep raw bytes for stable SHA-256 replay checks. A capture can contain identical (`=`), changed (`!`), added (`>`), and dropped (`<`) commits. The parser counts actual patch lines in the outer diff of changed patches, including reversals of deletions; changed commit metadata and dropped commits do not add line counts. Any changed, added, or dropped commit requests re-review. Git range-diff generally omits the patches of added commits, so their line counts are incomplete, and the totals are lower bounds. Binary patch changes are also marked incomplete. Paths in range-diff hunk headings drive the high-tier hunk count; the PR's tier uses the event's changed paths.

For a squash without a range capture, live Git compares the approved and merged trees directly. For offline replay, supply the equivalent raw `git diff --no-ext-diff --no-color APPROVED MERGED --` as `pr-<id>.squash.diff`. This is a net tree difference, not a causal attribution: unrelated target-branch changes also appear, and opposing changes can cancel. The evidence hash covers this diff in that case. For a merge or rebase, the report compares approved to pre-merge patch series; it does **not** prove the merge commit's tree matches that head. Independently inspect merge-time resolution and release ancestry. `released_tag` is accepted as supplied, not verified against Git. A missing capture is an error; no missing evidence is treated as zero drift. Input capture and path quality constrain results; this is a review aid, not a proof that every merged line was approved.
