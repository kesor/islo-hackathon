# Implementation Claim & Plan: `tier-rule-blindspot`

- **Issue:** #179 (https://github.com/kesor/islo-hackathon/issues/179)
- **Title:** [micro-tool] tier-rule-blindspot: Tier Rule Blindspot: can the risk-tier rules see high-risk content in what merged?
- **Branch Mutex:** `tool/tier-rule-blindspot`
- **Claimed At:** 2026-12-31T21:45:06Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# [micro-tool] tier-rule-blindspot: Tier Rule Blindspot: can the risk-tier rules see high-risk content in what merged?

# Tier Rule Blindspot

**Slug:** `tier-rule-blindspot`  
**CRT nodes:** R1, R3, R6, R7, U6, E14, E11

## Question and mechanism
Can the risk-tier rules see high-risk content in what merged? Path-only tiering routes changes by file location, so high-risk content in a low-tier path skips constraint scrutiny. Measure blind-spot lines per month so the rule set can be fixed. Report customer-linked share of blind-spot lines so a tier change can be weighed against customer work it would hold up.

## Inputs and CLI
Git log `-p` via `--git`, or JSON changes fixture (`fixtures/changes.json`) with `sha, committed_at, subject`, and added lines per file. Rules are in `fixtures/rules.json`.

`node cli.mjs --rules <rules.json> (--fixture <changes.json> | --git <repo> [--since] [--until]) [--min-changes N]`

Print JSON report: verdict (`insufficient_sample | rules_blind_to_high_risk_content | no_material_blindspot_at_threshold`), summary, monthly windows, top_blindspot_files, suggested_path_globs. Exit 2 on usage or rules errors.

## HTML UI
Self-contained `index.html`: paste report JSON; show verdict badge, summary, monthly table, top blind-spot files, and suggested globs. No network or build.

## Acceptance criteria
- `node --test test/` passes (7 tests).
- Glob `**` and `*` semantics work, including `**/auth/**` not matching `authz.js`.
- Declared tier takes highest matching path rule; content marker lifts a low-path file to high tier.
- Fixture gives 2 blind-spot lines of 6 changed lines and customer-linked share 0.6667.
- Verdict is insufficient_sample below `min_changes`.
- Rules validation rejects unknown tier and bad regex.
- Git patch adapter ignores removed lines.

