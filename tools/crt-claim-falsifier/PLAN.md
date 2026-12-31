# Implementation Claim & Plan: `crt-claim-falsifier`

- **Issue:** #307 (https://github.com/kesor/islo-hackathon/issues/307)
- **Title:** [micro-tool] crt-claim-falsifier: CRT Claim Falsifier
- **Branch Mutex:** `tool/crt-claim-falsifier`
- **Claimed At:** 2026-12-31T23:36:35Z
- **Claimed By Run:** `01a2ce75-cc85-7244-9d9d-ad92a39540a9`

## Specification

# CRT Claim Falsifier

```json
{
  "slug": "crt-claim-falsifier",
  "title": "CRT Claim Falsifier",
  "crt_nodes": [
    "C20",
    "C21",
    "E10",
    "E11",
    "U13",
    "E14"
  ],
  "toc_mechanism": "The CRT's causal links are assertions that review capacity is being spent on agent-origin rework and unreviewed post-approval code. Any claim the data cannot test keeps that constraint busy on argument instead of evidence. The tool gives each claim a falseIf threshold and a minimum sample size, and returns supported, contradicted, or insufficient_data. insufficient_data is a first-class result that routes effort to gathering evidence rather than to a new check. Only claims the data can decide are proposed for codification, so review hours go to the constraint's real failure demand.",
  "customer_value_link": "Turns the debt narrative into a decision about which check to codify. Review hours that would otherwise go to speculative rework stay available for changes that reach customers, and each verdict names the evidence behind it.",
  "inputs_and_fixtures": {
    "fixtures/merges.json": "array of {id, mergedAt, riskTier (low|standard|high), originClass (agent|human, from a commit trailer), reworkRounds, correctionKinds[] (normalized labels from review comments), postApprovalManualResolve (bool), approvedHeadSha, mergedHeadSha}",
    "fixtures/checks.json": "array of {id, mergedAt, matchesCorrectionKinds[]} for codifying checks",
    "fixtures/claims.json": "array of {crtKey, text, metric, direction, threshold, minSamplePerSide, falseIf}, covering C20, C21, E10, E11, E14 and U13 links",
    "fixtures/expected-report.json": "golden output for the fixture set",
    "fixtures/expected-overlay.json": "golden overlay for the fixture set"
  },
  "cli_contract": {
    "command": "node tools/crt-claim-falsifier/src/cli.mjs --merges <file> --checks <file> --claims <file> [--overlay <out.json>] [--json]",
    "zero_dependencies": true,
    "exit_codes": {
      "0": "ran, no claim contradicted",
      "1": "at least one claim contradicted",
      "2": "bad input or schema error"
    },
    "report_fields": [
      "claimVerdicts[]: crtKey, verdict, observed, threshold, nAgent, nHuman, nTotal",
      "cohorts: counts per riskTier and originClass only",
      "generatedFrom: input file hashes"
    ],
    "privacy": "output never contains author identifiers, commit author names, or per-person rates; only originClass and riskTier cohorts are reported",
    "overlay": "sidecar JSON {schema:'crt-claim-overlay/1', proposals:[{targetKey, kind:'falseIf-evidence', text, evidence}]}; proposal-shaped, never a direct node or link edit, so the editor's decision key remains the only path to change the tree"
  },
  "html_ui_spec": {
    "file": "tools/crt-claim-falsifier/index.html",
    "behaviour": "offline single file; loads the report JSON via file picker or drag and drop; renders one row per claim with verdict chip (text plus colour, not colour alone), observed vs threshold bar, and n counts; no network calls; no per-person views",
    "accessibility": "verdict chips carry aria-labels; keyboard-operable file input; respects prefers-reduced-motion"
  },
  "acceptance_tests": [
    "node --test tools/crt-claim-falsifier/test/*.test.mjs passes",
    "a claim whose nAgent or nHuman is below minSamplePerSide returns insufficient_data, never supported or contradicted",
    "a fixture where agent-origin rework rate is at or below human rate times the threshold returns contradicted for C20",
    "a fixture with no codifying check merged returns insufficient_data for E10, not a verdict",
    "output is byte-identical across two runs on the same inputs",
    "report and overlay contain no author identifiers (grep test on fixture names)",
    "the overlay contains no node position, size, or link-edit fields",
    "boxes/ and boxes-and-arrows.html are unchanged (git diff check)",
    "no npm dependencies: package.json absent or has no dependencies key"
  ]
}
```

