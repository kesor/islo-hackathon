# Implementation Claim & Plan: `surviving-throughput-net`

- **Issue:** #244 (https://github.com/kesor/islo-hackathon/issues/244)
- **Title:** [micro-tool] surviving-throughput-net: Surviving Throughput Net: release-bucket value that survives its own rework, beside gross output
- **Branch Mutex:** `tool/surviving-throughput-net`
- **Claimed At:** 2026-12-31T22:37:19Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# Surviving Throughput Net: release-bucket value that survives its own rework, beside gross output

- **Slug:** `surviving-throughput-net`
- **CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism and customer value

Goldratt throughput is value shipped that stays shipped. Net failure demand (reverts and fixes to recently changed files) out of released value per bucket; flag when gross rises but surviving value does not. Customer-linked surviving lines require changelog/release-note reference to commit SHA or PR; no manual filing.

## Inputs and fixtures

JSONL commits {sha,date,subject,body,files:[{path,added,deleted}]}; author accepted then discarded. from-git runs git log, no dependencies. Revert by Revert subject or This reverts commit body. Fix by fix/hotfix subject or Fixes/Closes # and shared file with value commit within window. Other commits are value. A value commit survives absent failure-demand target within window. Fixtures clean-flow, rework-spiral, censored-tail, revert-chain, no-author-leak.

## CLI contract

node tools/surviving-throughput-net/src/cli.mjs <subcommand>. analyze --input <jsonl> --bucket week|release --window-days 14 --as-of <ISO> [--changelog <file>] [--format json|md]; from-git --repo <path> [--since <ISO>]; html --input <jsonl> --out <html>. Bucket fields: window_closes, censored, gross/failure changes and lines, rework_share, surviving_value_lines, net_surviving_ratio, customer_linked_surviving_lines, flags. OUTPUT_WITHOUT_NET gross +25% and surviving <=5%; REWORK_BURN >=30%; CUSTOMER_GAP linked <50%. Exit 0 ok, 2 usage/parse with line number. No people fields.

## HTML UI

Standalone HTML, file://, stacked surviving/non-surviving/failure buckets and net ratio; censored hatching/no ratio. Arrow keys select; Enter lists flagged commit sha/subject. Invalid line number and empty closed-bucket states; flags carry labels, not color alone.

## Acceptance tests

No installs; clean net ratio 1/no flags; spiral detects OUTPUT_WITHOUT_NET; tail censored/null ratios; revert chain counted once; changelog linkage; privacy; deterministic output; no script src or external URLs. Out of scope: people rankings, revenue estimates, sunset deadlines, defect dwell.

