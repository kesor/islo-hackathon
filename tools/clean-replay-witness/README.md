# Clean-Replay Witness

This tool replays each two-parent, first-parent merge on a target branch and compares the replay tree to the actual merge tree. It reports added residue lines and whether exact text existed in the same path at any supplied approved revision of the head. It is evidence for investigation, not proof of reading or a policy decision. No individual scores are produced.

```sh
node tools/clean-replay-witness/cli.mjs --demo
node --test tools/clean-replay-witness/test.mjs
node tools/clean-replay-witness/cli.mjs --repo /path/to/repo --target main --since 2024-01-01 --reviews reviews.json --tiers tiers.json --json > report.json
```

Open `index.html` or `ui/index.html` directly, then select or drop the report. `--html report.html` also generates a self-contained report. The alternative CLI entry point is `bin/crw.mjs`. Git must support `merge-tree --write-tree` (Git 2.38 or newer), and the repository must have complete history. Missing or invalid arguments/files exit 1; Git failures exit 2. Output is JSON, regardless of whether `--json` is specified. Window end is the target commit's timestamp, so repeat runs on unchanged inputs are byte-identical.

## Inputs

The reviews export is an object with a stable `salt` and a `reviews` array. Each record has `merge` (merge commit SHA or ref), `revision` (approved commit SHA or ref) and optional `reviewer` identifier. For example:

```json
{"salt":"project-specific-secret", "reviews":[{"merge":"MERGE_SHA", "revision":"APPROVED_SHA", "reviewer":"id"}]}
```

Supply only approvals valid for the merge, excluding dismissed or withdrawn reviews and approvals after merge. The tool checks that each approved revision is an ancestor of the second parent, but cannot validate approval state or time. Unresolvable or unrelated entries do not grant coverage. IDs are salted SHA-256 hashes, never rankings; use a sufficiently private, stable salt, and treat hashes and residue text as sensitive. A missing reviews file fails closed. Unmatched paths default to high. Tier configuration uses arrays of path globs under `high`, `standard`, and `low`; highest matching tier wins. `*` matches within a directory and `**` across directories. See `fixtures/` for a reproducible repository and examples.

## Interpretation

Git's merge-tree produces the replay tree, including conflict markers on conflict. Added post-image lines in the actual merge versus that tree are residue. Lines within three replay lines of conflict markers are conflict-region residue; others are non-conflict edits. The tier share divides uncovered residue additions by additions from the first parent to the merge. The headline divides high-tier uncovered conflict residue by all high-tier conflict residue. Counts are line occurrences, not hunks or unique lines, and a share can exceed 100% when replay and first-parent changes differ. The bar is capped visually at 100%; its numeric label is not capped.

An exact text match anywhere in the same file on an approved ancestor is treated as coverage, even if it is unrelated or duplicated. An approval is not evidence that a reviewer read each line. Missing approvals conservatively leave lines uncovered. Binary changes, deleted lines, squash and octopus merges are out of scope; renames are treated as delete/add. Conflict classification relies on textual markers and may be inaccurate for binary, rename, directory/file, or unusual conflict cases. Local tags reachable from the merge are release indicators, not proof of customer delivery; untagged releases are missed. Git history alone cannot determine whether lines deliver value or generate rework, so the tool does not claim either or calculate net Throughput.

## Constraint and customer value

E14 → E11: hand-resolved conflict code may land outside what was approved. R3's uniform gate and R7's blast-radius tiers make this gap consequential; U6 asks whether the approval record is giving false confidence. By locating uncovered residue, teams can direct scarce review capacity to evidence rather than increase starts. Such changes can become customer failure demand after release, but actual value and rework require external outcome evidence; this report makes no causal or revenue claim and makes no pacing decisions.
