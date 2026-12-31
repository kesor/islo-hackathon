# Implementation Claim & Plan: `freeze-thaw-churn`

- **Issue:** #304 (https://github.com/kesor/islo-hackathon/issues/304)
- **Title:** [micro-tool] freeze-thaw-churn: Freeze Thaw Churn: did frozen DBR streams restart, and did the restart ship value?
- **Branch Mutex:** `tool/freeze-thaw-churn`
- **Claimed At:** 2026-12-31T23:36:18Z
- **Claimed By Run:** `01a2ce75-cc85-7244-9d9d-ad92a39540a9`

## Specification

# Freeze Thaw Churn: did frozen DBR streams restart, and did the restart ship value?

```json
{
  "slug": "freeze-thaw-churn",
  "title": "Freeze Thaw Churn: did frozen DBR streams restart, and did the restart ship value?",
  "crt_nodes": [
    "R20",
    "R21",
    "E40",
    "U2",
    "U5"
  ],
  "toc_mechanism": "After a Drum-Buffer-Rope freeze, measures whether frozen streams are reopened (thawed) and whether thaws end in merged value or abandoned rework. Also measures the rope ratio of new starts per constraint approval in the same window.",
  "customer_value_link": "Thaws that merge are value-bearing throughput. Wasted thaws are inventory and failure demand that consumed review capacity without reaching customers.",
  "inputs_and_fixtures": "fixtures/sample-freeze.json. Fields: freeze.at, freeze.keys, optional until, constraint.name, streams[] with key, opened_at, closed_at, state, events[]. No author or assignee fields.",
  "cli_contract": "node tools/freeze-thaw-churn/freeze-thaw-churn.mjs <input.json> [--json]. Exit 0 on success, 2 when no file is given. Throws on missing freeze.at or invalid timestamps.",
  "html_ui_spec": "index.html imports freeze-thaw-churn.mjs. Loads a JSON file or the sample, renders metric tiles, flag chips, and a per-stream table. Serve with python3 -m http.server.",
  "acceptance_tests": [
    "Fixture yields frozen 4, thawed 3, value 1, wasted 2, held stream outcome held.",
    "Rope counts 3 non-frozen starts and 4 approvals in window.",
    "Push before freeze.at is not a thaw.",
    "Zero approvals with starts gives null ratio and rope_breach.",
    "Invalid input throws naming freeze.at.",
    "Text output has no author/assignee/developer fields.",
    "node --test tools/freeze-thaw-churn/test/ passes."
  ]
}
```

