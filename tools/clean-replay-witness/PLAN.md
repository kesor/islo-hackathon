# Implementation Claim & Plan: `clean-replay-witness`

- **Issue:** #306 (https://github.com/kesor/islo-hackathon/issues/306)
- **Title:** [micro-tool] clean-replay-witness: Clean-Replay Witness: how much merged conflict-region code was hand-edited after approval, by blast-radius tier, and whether any approved revision ever reviewed it
- **Branch Mutex:** `tool/clean-replay-witness`
- **Claimed At:** 2026-12-31T23:36:30Z
- **Claimed By Run:** `01a2ce75-cc85-7244-9d9d-ad92a39540a9`

## Specification

# Clean-Replay Witness: how much merged conflict-region code was hand-edited after approval, by blast-radius tier, and whether any approved revision ever reviewed it

```json
{
  "slug": "clean-replay-witness",
  "title": "Clean-Replay Witness: how much merged conflict-region code was hand-edited after approval, by blast-radius tier, and whether any approved revision ever reviewed it",
  "crt_nodes": [
    "E14 (conflict resolutions on open branches) -> E11 (unreviewed code lands)",
    "R3 (uniform human approval gate) makes approval the control that post-approval edits can bypass silently",
    "R7 (uniform gate conflict) sets the blast-radius tier the residue is classified against",
    "U6 (rubber-stamp control gives false confidence) is tested by whether residue reached main with a valid approval"
  ],
  "toc_mechanism": "Constraint is the human approval gate. Residue hunks that no reviewer read consume no review capacity, so the gate cannot see them. The tool measures the uncontrolled share of merged change and shows where the approval record no longer describes the code, so the constraint can be subordinated to a smaller verified set. Output is evidence only; no pacing decision is made from it.",
  "customer_value_link": "Residue that merges unreviewed is failure demand that reaches customers through releases. Each residue line in a release bucket is labelled value-delivering or rework-generating, so Throughput is counted net of unreviewed rework.",
  "inputs_and_fixtures": {
    "git_inputs": [
      "Repository with full history, via git log --merges --first-parent on the target branch",
      "For each merge: first parent (target at merge time), second parent (PR head), and the PR head's approved revision SHAs from a reviews.json export"
    ],
    "fixture_files": [
      "tools/clean-replay-witness/fixtures/repo-build.sh: deterministic builder for a fixture repo with 3 conflict merges, 1 clean merge, 1 hand-edited conflict resolution in a high-tier path, 1 non-conflict residue hunk in a low-tier path, and 1 approved post-approval push",
      "tools/clean-replay-witness/fixtures/reviews.json",
      "tools/clean-replay-witness/fixtures/tiers.json: path glob to tier mapping (high, standard, low)",
      "tools/clean-replay-witness/fixtures/expected.json: golden output"
    ],
    "no_individual_scoring": "Reviewer ids are salted-hashed in output and never ranked. Only tier, path, and merge-level counts are reported."
  },
  "cli_contract": {
    "command": "node tools/clean-replay-witness/bin/crw.mjs --repo <path> --target <branch> --since <date> --reviews <reviews.json> --tiers <tiers.json> [--json] [--html <out.html>]",
    "exit_codes": {
      "0": "success",
      "1": "usage error",
      "2": "git failure"
    },
    "stdout_json_shape": {
      "window": {
        "from": "ISO date",
        "to": "ISO date"
      },
      "merges_examined": "int",
      "merges_with_conflict": "int",
      "residue": {
        "lines_total": "int",
        "lines_in_conflict_regions": "int",
        "lines_in_non_conflict_hand_edits": "int",
        "lines_covered_by_an_approved_revision": "int",
        "lines_uncovered": "int"
      },
      "by_tier": [
        {
          "tier": "high|standard|low",
          "merged_lines": "int",
          "residue_uncovered_lines": "int",
          "uncovered_share": "float"
        }
      ],
      "merges": [
        {
          "merge_sha": "string",
          "conflict_files": "int",
          "residue_uncovered_lines": "int",
          "approved_revision_sha": "string|null",
          "reached_release": "boolean"
        }
      ],
      "out_of_scope": [
        "squash merges (single parent)"
      ],
      "reviewer_hash_salt": "string"
    },
    "deterministic": "Same inputs give byte-identical output. Sorted by merge_sha. No timestamps except window bounds."
  },
  "html_ui_spec": {
    "file": "tools/clean-replay-witness/ui/index.html",
    "constraints": [
      "Single self-contained file, no external scripts or CDN, works over file://",
      "Accepts --json output via file input or drag-and-drop, renders client-side",
      "Headline: uncovered share of conflict-region residue in high tier; merges table sorted by residue_uncovered_lines; per-tier bar strip; note listing replay method and known limits",
      "Merge rows link to merge_sha; reviewer hashes shown as-is, never resolved to names",
      "Keyboard-first: j/k moves through merges, Enter expands residue hunk list",
      "Light and dark via prefers-color-scheme"
    ]
  },
  "replay_method": [
    "For each merge M with parents T and H: git merge-tree --write-tree --name-only T H gives clean replay tree R. If R is conflicted, replay in a temp worktree at T and record conflicted paths as the conflict set.",
    "Diff D = tree(M) minus tree(R); each hunk in D is residue.",
    "A hunk is in a conflict region if its line range overlaps a recorded conflict region or touches a conflict file within 3 lines.",
    "A residue line is covered if its post-image text matches a line in any approved revision SHA for that PR.",
    "Tier per residue line: highest-matching glob in tiers.json; unmatched paths default to high."
  ],
  "known_limits": [
    "Identical text approved on another branch counts as covered and is flagged for glob review.",
    "Squash merges have no second parent and are excluded (out_of_scope).",
    "Git-only; does not read CI or ticket state."
  ],
  "acceptance_tests": [
    {
      "id": "AT1",
      "name": "clean merge has zero residue",
      "expect": "residue.lines_total === 0; merge row present with conflict_files 0"
    },
    {
      "id": "AT2",
      "name": "conflict hand-edit is residue in conflict region",
      "expect": "lines_in_conflict_regions > 0, lines_uncovered > 0, high-tier uncovered_share > 0"
    },
    {
      "id": "AT3",
      "name": "approved hand-edit is covered",
      "expect": "approved resolution counted in lines_covered_by_an_approved_revision and excluded from lines_uncovered"
    },
    {
      "id": "AT4",
      "name": "non-conflict residue is separated",
      "expect": "lines_in_non_conflict_hand_edits > 0; conflict-region counts unchanged by that hunk"
    },
    {
      "id": "AT5",
      "name": "no individual ranking",
      "expect": "no reviewer names in output; reviewer ids only as salted hashes; no per-reviewer keys"
    },
    {
      "id": "AT6",
      "name": "determinism",
      "expect": "same fixture run twice gives byte-identical stdout"
    },
    {
      "id": "AT7",
      "name": "squash merges excluded",
      "expect": "single-parent merge listed under out_of_scope, not in merges"
    },
    {
      "id": "AT8",
      "name": "missing reviews file fails closed",
      "expect": "exit 1 with usage message, no partial output"
    },
    {
      "id": "AT9",
      "name": "UI renders fixture output",
      "expect": "headline equals fixture high-tier uncovered_share; merges table row count matches fixture"
    }
  ],
  "tests_command": "node --test tools/clean-replay-witness/test/*.test.mjs",
  "zero_dependencies": true
}
```

