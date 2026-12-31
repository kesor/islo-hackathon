# Implementation Claim & Plan: `review-reading-budget`

- **Issue:** #145 (https://github.com/kesor/islo-hackathon/issues/145)
- **Title:** [micro-tool] review-reading-budget: Review Reading Budget: how many changed lines a reviewer must read with no pinning evidence before the review starts
- **Branch Mutex:** `tool/review-reading-budget`
- **Claimed At:** 2026-12-31T21:20:19Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Review Reading Budget

**Title:** Review Reading Budget: how many changed lines a reviewer must read with no pinning evidence before the review starts  
**CRT:** E15, U13, E7, E8, E11

## TOC mechanism and customer value

Protect review capacity by measuring unpinned changed-line reading budget before human assignment. A line is pinned by matching test delta, existing test, or successful CI artifact. Authors can add a pinning test, split a change, or state intent before consuming review rounds. Join linked issue/changelog keys and split budget into customer-linked versus failure-demand (bug/fix/revert/rework/hotfix). This tool does not evaluate test correctness, companion completeness, PR volume, or individuals.

## Inputs and fixtures

Required unified diff (`git diff -U0 base...head` or saved `glab mr diff`). Optional MR metadata JSON (`title`, `description`, `labels`, `linked_issue`, `draft`, `source_branch`; author discarded), base checkout, test globs (default `**/*test*,**/*spec*,**/tests/**,**/__tests__/**`), and CI check-run JSON. Fixtures include pinned and unpinned patch, existing-test pin with base repo, author-bearing bug metadata, and linked issue CUST-214.

## CLI and algorithm

Node.js >=18, no dependencies/network: `rrb --diff <file.patch> [--mr <mr.json>] [--repo <dir>] [--test-globs <list>] [--ci <ci.json>] [--format json|text|html] [--out <path>]`; entry `node tools/review-reading-budget/bin/rrb.mjs`. Exit 0 report, 2 bad input. JSON schema `rrb.report.v1`: MR linked issue/class/draft; totals changed, pinned, unpinned lines/share/files; pin source counts; band; per-file changed/unpinned/pinned_by; unpinned hunks with path, start line, lines, identifiers. Class is customer-linked|failure-demand|unclassified. Band is clear when unpinned <=25 or share <=.2; watch when share <=.5; otherwise overloaded. Include thresholds. Parse added lines only; identifiers length >=4 minus fixed stopwords. Pin rules: matching identifier in test hunk added in same diff; identifier in base test file (max 2000 files, 2 MB/file); or successful CI name containing file basename/directory. First match wins.

## UI and acceptance

`tools/review-reading-budget/ui/index.html`, static self-contained page accepting pasted/loaded JSON; shows pinned/unpinned bar and band, files sorted by unpinned lines, hunks/identifiers, and demand segment bar; no network or author field. Acceptance tests AT1-AT10: test-delta pin, fully unpinned overload, existing-test pin without false test-delta claim, author redaction across formats, bug class, CUST-214 linkage, byte determinism, clean exit 2 errors/no stack, zero dependencies with node --test, and single-file HTML without external URLs.

## Distinction

Distinct unit is unpinned changed lines per MR; adjacent to #32, #101, #42, #55, #59 but does not assess test assertion strength or companion-file coverage.

