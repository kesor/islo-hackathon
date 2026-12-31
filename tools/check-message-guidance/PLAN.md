# Implementation Claim & Plan: `check-message-guidance`

- **Issue:** #97 (https://github.com/kesor/islo-hackathon/issues/97)
- **Title:** [micro-tool] check-message-guidance: Check Message Guidance Audit: does each codified check tell the next agent where to go, and how often it fired on agent-added code
- **Branch Mutex:** `tool/check-message-guidance`
- **Claimed At:** 2026-12-31T13:02:03Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Check Message Guidance Audit: does each codified check tell the next agent where to go, and how often it fired on agent-added code

**Slug:** `check-message-guidance`

## CRT nodes
C20, E10, E11, C21

## TOC mechanism
A check's failure message is the only text an agent is guaranteed to read at violation time. Prohibition-only BARE messages give no route, so agents substitute workarounds that re-enter review as failure demand. Classify ACTIONABLE/BARE/MISSING, count fires on added diff lines, and give each rule REWRITE_MESSAGE/KEEP/DORMANT.

## Customer value link
A BARE check firing on agent-added code creates bounce/rework delaying linked changes. Split fire counts into linked/unlinked to prioritize rewrites.

## Inputs and fixtures
checks.json [{id, pattern, message, codifiedAt}], window.diff unified diff of added lines, optional links.json (SHA to customer-request id), expected-report.json and expected-overlay.json under tools/check-message-guidance/fixtures/.

## CLI contract
`node tools/check-message-guidance/cli.mjs --checks <checks.json> --diff <window.diff> [--links <links.json>] [--out-json <file>] [--out-overlay <file>]`
Stdout Markdown table per rule (id,class,fires,unlinked fires,verdict). Exit 0 report written; 2 bad input. ACTIONABLE requires backticked/quoted replacement plus causal clause; BARE lacks both; MISSING empty. REWRITE_MESSAGE if BARE/MISSING and fires>0; KEEP if ACTIONABLE; DORMANT if fires=0. Aggregate by rule/class. Node 18+ standard library.

## HTML UI
`tools/check-message-guidance/index.html`, self-contained/no network; load JSON input/drop; sort by fires desc; class text+shape; rewrite rows show message beside pattern; export overlay diagram-*.json shape with status; keyboard navigable.

## Acceptance tests
Classifier examples correct. Invalid regex exits 2 naming rule, no partial report. Count added lines only; ignore +++ headers/removals. fires=linked+unlinked. BARE zero fires => DORMANT. No email strings with author headers. Byte-identical JSON across runs. Overlay unique node IDs; rewrite status. node --check and node --test pass.

