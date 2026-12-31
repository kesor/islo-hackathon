# Implementation Claim & Plan: `rule-recurrence-ledger`

- **Issue:** #72 (https://github.com/kesor/islo-hackathon/issues/72)
- **Title:** [micro-tool] rule-recurrence-ledger: Rule Recurrence Ledger: does each codified correction-check keep its anti-pattern out after it lands?
- **Branch Mutex:** `tool/rule-recurrence-ledger`
- **Claimed At:** 2026-12-31T12:48:28Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Rule Recurrence Ledger

**Slug:** `rule-recurrence-ledger`  
**Title:** Rule Recurrence Ledger: does each codified correction-check keep its anti-pattern out after it lands?  
**CRT:** C20, C21, E10, E11

## TOC mechanism and value link

Repo patterns are copied forward (C20 -> E10). For each declared rule compare added lines matching its pattern in merged changes before and after its introduction commit. Recurrence that fails to drop is LEAKING; checks absent from CI are UNENFORCED. Lower recurrence means fewer defect/rework cycles on customer-facing work; report customer-visible releases beside recurrence so freed capacity is visible.

## Inputs and fixtures

History from `git log --no-merges -p` or fixture commits with added-line diffs (`fixtures/history.jsonl`). Rules `fixtures/rules.json`: `[{id,title,pattern (regex),introduced_by (commit sha),enforcement_path,ci_config}]`. Release markers match `/^(release|changelog|feat)/i`, used only as customer-visible denominator. Fixtures: contained rule (drop, enforced), leaking rule (persists, enforced), unenforced rule (check exists but absent from CI), no-author-fields.

## CLI and output

`node tools/rule-recurrence-ledger/bin/rule-recurrence-ledger.mjs --repo <path> --rules <rules.json> [--since <date>] [--window-merges 50] [--out report.json] [--overlay diagram-overlay.json] [--format json|text] [--fail-on-leak]`. Exit 0 report; 1 usage/input; 2 when `--fail-on-leak` and any LEAKING/UNENFORCED. Rule output: `id`, verdict (`CONTAINED|LEAKING|UNENFORCED|INSUFFICIENT_DATA`), `pre_rate_per_100_merges`, `post_rate_per_100_merges`, `post_merges`, `enforced`, `matching_commits_post`. Flow: merged changes, customer-visible releases, recurrence_rework_share. Never include author/login/email/committer keys. Node standard library only.

## HTML and diagram overlay

`tools/rule-recurrence-ledger/ui/index.html`: self-contained report picker/drop. One row per rule with pre/post bars, text verdict chip, enforcement path; footer with flow totals; arrow keys navigate. Overlay preview renders only E10/E11 node statuses and follows shape in `boxes/graph.js`.

## Acceptance criteria

- `node --test tools/rule-recurrence-ledger/test/*.test.mjs` passes without npm dependencies.
- Contained fixture has post rate < pre; leaking and unenforced fixtures yield their named verdict (unenforced wins even if recurrence dropped).
- Fewer than 10 post-merges gives INSUFFICIENT_DATA.
- No individual field at any output depth; overlay only maps E10/E11 and matches graph node shape.
- `boxes/`, `index.html`, and `GUIDE.html` unchanged; deterministic byte-identical report for identical input.

