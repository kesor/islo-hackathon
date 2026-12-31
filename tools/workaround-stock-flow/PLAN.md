# Implementation Claim & Plan: `workaround-stock-flow`

- **Issue:** #167 (https://github.com/kesor/islo-hackathon/issues/167)
- **Title:** [micro-tool] workaround-stock-flow: Workaround Stock Flow: how long anti-pattern debt stays in the tree, and how fast agents add it
- **Branch Mutex:** `tool/workaround-stock-flow`
- **Claimed At:** 2026-12-31T21:31:43Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Workaround Stock Flow

**Title:** Workaround Stock Flow: how long anti-pattern debt stays in the tree, and how fast agents add it  
**CRT:** C20, C21, E10, E11, U13

## TOC mechanism and customer value

Codified anti-pattern occurrences are inventory. Stock is occurrences at HEAD; inflow is added occurrences in merged commits (agent-tagged vs human-tagged); outflow is removals. Residence time = stock / inflow rate (Little's Law). Verdicts accreting/draining/stable use fixed thresholds in pre-registered signatures. Constraint is review/remediation capacity. Inflow is value-demand (customer-request trailer) or failure-demand (remediation subject match); report failure-demand share and residence time in lead-time/review-capacity terms.

## Inputs and fixtures

Read-only git repo via `git log --numstat -p`. Signatures JSON array `{id,label,pattern,file_glob,retire_target_weeks}`; SHA-256 receipt is pre-registration. Agent markers JSON `{trailers,branch_prefixes,author_emails}` config only, no person names stored. Node >=18 standard library. Fixtures: scripted tiny history expecting stock 4, human inflow 2, agent inflow 4, outflow 1; sample signatures and markers.

## CLI and output

`node tools/workaround-stock-flow/cli.mjs --repo <path> --signatures <file> --agent-markers <file> [--since] [--until] [--json <out>] [--html <out>] [--overlay-json <out>] [--crt-map <file>]`. Exit 0 report, 2 bad args/signatures, 3 git failure. JSON includes preregistration hash, window, commits, and per-pattern stock, human/agent/value/failure inflow, outflow, residence weeks, agent share, verdict, weeks to retire at current outflow. No author names, emails, or SHAs. Optional CRT overlay schema is unverified against boxes/model.js and must be marked so.

## HTML

Single-column cards sorted by stock: label, stock bar, stacked human/agent inflow (hatch for failure demand), outflow, residence, agent share, verdict text. Keyboard-focusable; self-contained, no external scripts/fonts; CVD-safe colors and no author rows.

## Acceptance criteria

- Tiny repo yields stated counts and residence=stock/inflow rate; output omits fixture author/email.
- Signature byte changes change SHA; warn when mtime later than earliest window commit.
- Accreting if last 4-week net inflow >0 and agent share >= threshold; draining if outflow > inflow; equal is stable.
- Both value/remediation match counts as failure demand; empty window exits 0 with stock 0/residence null.
- Invalid signatures exit 2 naming id and write no output; HTML has no external script or URL and text verdict labels.
- Two runs on same input byte-identical. Distinct from #72, #46, #59, #105, #85, #149; optional overlay shared with #46.

