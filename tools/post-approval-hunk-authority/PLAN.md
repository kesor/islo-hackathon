# Implementation Claim & Plan: `post-approval-hunk-authority`

- **Issue:** #117 (https://github.com/kesor/islo-hackathon/issues/117)
- **Title:** [micro-tool] post-approval-hunk-authority: Post-Approval Hunk Authority: which merged lines no reviewer saw, and how they got there
- **Branch Mutex:** `tool/post-approval-hunk-authority`
- **Claimed At:** 2026-12-31T14:01:36Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Post-Approval Hunk Authority: which merged lines no reviewer saw, and how they got there

**CRT nodes:** R1, R3, R7, U6, E14, E11

## Mechanism and customer value
Uniform review gates trust approval for the entire merged tree. Post-approval rebases and hand-resolved conflicts can put unseen lines into the merge (E14 -> E11). Measure unseen fraction per risk tier and repository, then return only unseen hunks as a small re-review rope so constrained review capacity examines changed, unreviewed lines. Trace unseen lines to later repairs/reverts to connect failure-demand cost with value throughput.

## Inputs and CLI
JSON merge requests: id, tier, approved_tree, approved_at, merged_tree, base_advanced_hunks, conflict_regions (resolution hand|mechanical), merged_hunks; ignore author. Optional `--repo` git plumbing (merge-base, diff-tree, merge-tree), no dependencies. Fixtures: clean-approved, base-carried-drift, hand-resolved-conflict, unexplained-lines, author-field-present.

`node tools/post-approval-hunk-authority/bin/hunk-authority.mjs` flags `--input` (unless repo), `--repo`, `--json` (default), `--html <out>`, `--max-unseen-share`. Receipt: per-tier and per-repo approved/merged/carried/hand_resolved/unexplained counts and unseen_share; rope list `{id,path,start,end,source}`; input SHA-256. Exit 0 receipt/ceiling okay or unset; 1 invalid input; 2 ceiling exceeded.

## UI and privacy
Self-contained HTML/CSS/JS, no external scripts; stacked bar per tier (carried, hand-resolved, unexplained, reviewed), sorted rope list, ceiling overlay. Arrow keys change tiers; Enter expands rope. Only receipt fields rendered, no author data.

## Acceptance
- Clean approved => unseen share 0 and empty rope; base-carried is carried, not unseen; hand-resolved and unexplained count unseen and appear in rope as applicable.
- Author field fixture does not leak to JSON/HTML/stderr; repeated run byte-identical.
- `--max-unseen-share 0.05` exits 2 for tier over limit; invalid JSON exits 1 with stderr message.
- `node --test tools/post-approval-hunk-authority/test` offline with no npm packages.

