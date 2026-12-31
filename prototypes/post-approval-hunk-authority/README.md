# Post-Approval Hunk Authority

Issue: https://github.com/kesor/islo-hackathon/issues/117

Approval applies to a particular tree, but a later rebase or conflict resolution can introduce lines the reviewer never saw. This prototype classifies merged lines by risk tier and repository, separates base-carried drift from unseen hand-resolved and unexplained lines, and turns just the unseen hunks into a focused re-review rope. Illustrative follow-up signals show how a later repair or revert could connect escaped changes to failure demand.

## Use

Open `index.html` in a browser; it runs entirely offline. Filter by repository, select a risk tier, and adjust the unseen-share ceiling. Tier rows show the percentage of merged lines that are unseen; the badge reports how many tiers exceed the ceiling. Expand a rope row for its provenance and illustrative later signal. Focus a tier and use arrow keys to move between tiers; use Enter to select a tier or expand a hunk. The sample is embedded and contains no author data.

## CRT causal mapping

R1, R3, R7 and U6 describe the constraint around review capacity and a uniform gate that treats approval as authority over the final merge. Post-approval base movement and hand conflict resolution can change the tree (E14), allowing unreviewed lines into the merged result (E11). The receipt distinguishes accounted base-carried lines from genuinely unseen lines, then routes only the latter to constrained reviewers. Linking those lines to later repairs and reverts makes failure-demand cost visible alongside review throughput.

## Production version

A production implementation would ingest validated merge-request receipts or derive trees and hunks with Git plumbing, classify line provenance, compute deterministic per-tier and per-repository counts and input hashes, and enforce a configurable ceiling with machine-readable output and exit codes. It would trace repairs and reverts to affected lines, handle ambiguous provenance explicitly, and provide the requested CLI, fixtures, tests, and privacy guarantees. This page uses static illustrative data and does not inspect a repository or enforce a gate.
