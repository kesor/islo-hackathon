# Implementation Claim & Plan: `deadline-rework-crowd-out`

- **Issue:** #305 (https://github.com/kesor/islo-hackathon/issues/305)
- **Title:** [micro-tool] deadline-rework-crowd-out: Deadline Rework Crowd-Out Ledger
- **Branch Mutex:** `tool/deadline-rework-crowd-out`
- **Claimed At:** 2026-12-31T23:36:24Z
- **Claimed By Run:** `01a2ce75-cc85-7244-9d9d-ad92a39540a9`

## Specification

# Deadline Rework Crowd-Out Ledger

```json
{
  "slug": "deadline-rework-crowd-out",
  "title": "Deadline Rework Crowd-Out Ledger",
  "crt_nodes": [
    "C19",
    "U15",
    "R13",
    "E50",
    "E51"
  ],
  "toc_mechanism": "Value realization is constrained by the calendar between a commitment's start and its deadline. Failure demand (fix and revert commits re-touching a commitment's files) consumes the same capacity inside that window. The tool measures the failure share of changed lines and the share of window days containing failure commits, and flags commitments whose deadline rework is crowding out value demand.",
  "customer_value_link": "Value shipped after a deadline is lost Throughput (U15); rework inside the window is Seddon failure demand displacing value demand (E50, E51). The ledger shows which deadlines rework threatened.",
  "inputs_and_fixtures": {
    "git_log": "git log --no-merges --numstat output parsed from file or stdin; author fields not read.",
    "commitments": "JSON array of {id, kind, start_ts, deadline_ts, tracker_key}, or git trailers Commitment:/Deadline: in commit bodies.",
    "release_marks": "Optional release tag timestamps.",
    "failure_rules": "Deterministic: Revert/fix/hotfix/rollback subjects, Reverts/Fixes sha trailers, or file-subset re-touches inside the window.",
    "fixtures": [
      "fixtures/basic/",
      "fixtures/no-git-rework/",
      "fixtures/author-free/"
    ]
  },
  "cli_contract": {
    "command": "node tools/deadline-rework-crowd-out/cli.mjs --log <file|-> --commitments <file> [--releases <file>] [--threshold 0.25] [--format json|md]",
    "exit_codes": {
      "0": "no commitment at risk",
      "2": "at least one at risk",
      "1": "bad input"
    },
    "output_json": "commitments[] with id, window_days, value_lines, failure_lines, crowd_out_share, window_consumed_share, shipped_by_deadline, at_risk; summary with counts and median share. No author/email/name keys.",
    "constraints": "Deterministic, standard library only."
  },
  "html_ui_spec": {
    "file": "tools/deadline-rework-crowd-out/index.html",
    "behaviour": "Self-contained page; loads JSON output; one bar per commitment sorted by crowd-out share, deadline marker, text flag for at-risk rows.",
    "accessibility": "Keyboard-focusable rows, text percentages, table fallback."
  },
  "acceptance_tests": [
    "node --test tools/deadline-rework-crowd-out/tests/ passes",
    "basic fixture matches expected JSON exactly",
    "author-free fixture output is byte-identical to basic",
    "commitment with no pre-deadline commits yields value_lines 0 without divide-by-zero",
    "output contains no author/email/name keys",
    "CLI exit code 2 when at risk, 0 otherwise",
    "only files under tools/deadline-rework-crowd-out/ changed",
    "no npm dependencies declared"
  ]
}
```

