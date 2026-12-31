# Implementation Claim & Plan: `tier-map-self-edit-ratchet`

- **Issue:** #323 (https://github.com/kesor/islo-hackathon/issues/323)
- **Title:** [micro-tool] tier-map-self-edit-ratchet: Tier Map Self-Edit Ratchet
- **Branch Mutex:** `tool/tier-map-self-edit-ratchet`
- **Claimed At:** 2026-12-31T23:46:18Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Tier Map Self-Edit Ratchet

Merged changes whose low-tier lane was granted by a risk map the same change relaxed.

## Causal and customer-value link

Risk-tiering is the constraint's throttle: tier 1 changes skip the human gate, making the tier map an exchange rate between review capacity and escape risk. If a change can edit the map that classifies it, the throttle is self-set and the gate is decorative (`U6`). Replay git history, compute each merged change's tier under the map at its approval commit and merge commit, and flag merges where the lowered tier came from a map edit in the same change set. The tool separates stable-policy merges from self-relaxed gates so throughput reported to customers does not credit an ungated lane. Report per PR, tier, and release bucket; emit no author, reviewer, or committer names.

CRT: `R1`, `R3`, `R6`, `R7`, `U6`, `E14`, `E11`.

Distinct from #297 tier-cutoff-crowding, #245 gate-lane-leakage, #260 approval-tier-witness, #272 post-approval-drift-audit, and #234 suppression-accretion-ledger: this audits the authorship relationship between the policy file and the changes it grades.

## Inputs and fixtures

Read a local clone using `git log --first-parent` and `git show <sha>:<policy_path>`; no network. Default policy is `.github/risk-tiers.json`, a JSON array of `{glob, tier}` rules evaluated first-match-wins. An unmatched path is tier 3 (fail closed); PR tier is the maximum tier across changed paths.

`fixtures/prs.json` contains `[{iid, merge_commit, base_sha, head_sha, approved_head_sha, lines_changed, release_bucket, reviews:[{group, approved_at, sha}]}]`. `--policy-owner-group` identifies the team group whose reviews count for policy edits. Fixtures are under `tools/tier-map-self-edit-ratchet/fixtures/`, with deterministic synthetic commit dates, a repo builder, and `expected.json`.

## CLI and algorithm

```text
node tools/tier-map-self-edit-ratchet/bin/ratchet.mjs --repo <path> --prs <prs.json> [--policy .github/risk-tiers.json] [--policy-owner-group <id>] [--format json|text|html] [--out <file>]
```

Exit 0 when analysis finds no ratchet merges; 1 when one or more are found (CI gate); 2 for input or git errors.

1. List first-parent commits between each PR's base and merge; collect commits touching the policy path.
2. Load policy at base, latest approval commit (pin to the approval's `sha`), and merge. Parse with `JSON.parse`; parse errors exit 2.
3. Compute PR tier under each policy snapshot using first-match-wins over paths from `git diff --name-only base merge`.
4. Ratchet means a policy edit is in the PR range and `tier_at_merge < tier_at_approval` for that PR. Count `lines_changed`.
5. `policy_edit_reviewed_by_owner_group` is true when a review from the configured group has a SHA equal to the policy-edit commit or a descendant. Count unreviewed edits separately.
6. Sort PRs by IID, use sorted JSON keys, and include no timestamps beyond input.

## JSON output

Include `window` (`from`, `to`), `totals` (`merged_prs`, `tier1_merges`, `ratchet_merges`, `ratchet_lines`, `ratchet_line_share`), `by_tier`, `by_release_bucket`, `ratchet_prs` (`iid`, `lowered_paths`, `tier_at_approval`, `tier_at_merge`, `policy_edit_commit`, `policy_edit_reviewed_by_owner_group`), and `unreviewed_policy_edits`. Output never includes author, committer, or reviewer identities; reviewer group is a team ID only.

## HTML

Self-contained, zero-build UI at `tools/tier-map-self-edit-ratchet/ui/index.html`. Load ratchet JSON; render tiles for merges, tier-1 merges, ratchet merges, and ratchet line share; by-tier table; by-release-bucket bar list; and each ratchet PR with lowered paths and a link to its policy-edit commit. Keyboard accessible with `aria-label`s; no individual views or external scripts.

## Acceptance

- `node --test tools/tier-map-self-edit-ratchet/test/*.test.mjs` passes and fixture output equals `fixtures/expected.json` byte-for-byte.
- PR changing only `src/` paths with unchanged policy gives zero ratchet merges.
- A PR changing `.github/risk-tiers.json` to move `src/billing/**` from tier 3 to tier 1 and merging that path is flagged with the path in `lowered_paths`.
- Policy edits before `base_sha` are not ratchets.
- Missing policy at merge is treated as all-tier-3; malformed JSON exits 2.
- Unmatched paths resolve to tier 3.
- JSON contains no author, committer, or reviewer identity fields.
- Exit 1 iff `ratchet_merges > 0`; git failure exits 2.
- `node --check` passes on every `.mjs`; use only Node built-ins, no npm dependencies.

