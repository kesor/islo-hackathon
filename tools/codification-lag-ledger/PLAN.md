# Implementation Claim & Plan: `codification-lag-ledger`

- **Issue:** #194 (https://github.com/kesor/islo-hackathon/issues/194)
- **Title:** [micro-tool] codification-lag-ledger: Codification Lag Ledger: how many repeated review corrections land before a check codifies them
- **Branch Mutex:** `tool/codification-lag-ledger`
- **Claimed At:** 2026-12-31T21:52:47Z
- **Claimed By Run:** `01a2ce16-c57d-743d-990a-a36c34e19f01`

## Specification

# Codification Lag Ledger

**Slug:** `codification-lag-ledger`  
**CRT nodes:** C20, C21, E10, E11, U13, E8

## Purpose and TOC mechanism

Review is the constraint. Repeating a correction before an executable check exists is failure demand consuming review capacity. By Little's Law, repeat arrival rate × codification lag is avoidable rework inventory. Rank correction classes by pre-codification repeat mass so the largest can be codified first; prose alone is insufficient.

## Customer value

For each class, count repeats on PRs carrying a customer reference, separating customer-linked value from re-explaining known corrections.

## Inputs and fixtures

Reviews JSON `{pr,created_at,body,customer_ref?}`; reviewer/author IDs dropped on load. Checks come from a git repo (`git log --diff-filter=A` over check globs and file contents) or checks JSON `{id,merged_at,path,text}`. Fixtures: synthetic reviews (about 30 over 12 PRs, three families, one-offs, stopword-only), checks (two family matches at days 20/45, generic must match nothing), golden report, fixed-date temporary git repo.

## CLI and report

`node tools/codification-lag-ledger/cli.mjs --reviews <reviews.json> (--git <repo> --check-glob <glob> | --checks <checks.json>) [--min-jaccard 0.35] [--check-jaccard 0.25] [--format json|text] [--html <out.html>]`. JSON default; text Pareto table. Exit 0 report, 1 bad usage/unreadable input, 2 validation error with offending index on stderr. Each class includes id, up to five tokens, first seen, codification date/check/matched tokens or null, lag, pre/post repeats, bounced PR count, customer-linked repeats. Totals include comment counts, repeats, uncodified repeats, share of comments in lag.

## Algorithm

Lowercase alphabetic tokens length >=3; remove stopwords, code fences and URLs. Deterministic single pass by `(created_at,pr)`: join first class with Jaccard >= threshold against first member, else new class. A check matches at least two tokens and check Jaccard threshold; remove tokens in >40% of checks; earliest merge wins. Before codification is pre; at/after is post; no match is uncodified. Sort by pre-codification repeats descending then class id.

## UI

`tools/codification-lag-ledger/ui/index.html`, single-file local page; load report via picker/drop; inline SVG Pareto bars (uncodified distinct), sortable keyboard-accessible table, totals with lag share; no individual names.

## Acceptance

CLI fixture matches golden byte-for-byte. Family pre-codification repeats and lag match day-20 expectation. Unmatched class is uncodified; check after last repeat gives zero post repeats. Generic check matches nothing. Shuffling reviews preserves output. No identity/body keys or comment text. Git mode uses ISO committer date. No package dependencies or external UI resources. Only tool directory changes; protected editor files unchanged.

