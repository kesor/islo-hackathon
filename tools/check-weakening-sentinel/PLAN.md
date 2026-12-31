# Implementation Claim & Plan: `check-weakening-sentinel`

- **Issue:** #59 (https://github.com/kesor/islo-hackathon/issues/59)
- **Title:** [micro-tool] check-weakening-sentinel: Check-Weakening Sentinel: green-by-weakening merges and their realized value
- **Branch Mutex:** `tool/check-weakening-sentinel`
- **Claimed At:** 2026-12-31T12:27:59Z
- **Claimed By Run:** `01a2cc10-5dd0-7089-afde-785e07f6c3a1`

## Specification

# Check-Weakening Sentinel: green-by-weakening merges and their realized value

- **Slug:** `check-weakening-sentinel`
- **CRT nodes:** C21, C20, E10, E11, U15

## TOC mechanism

Constraint is review and verification capacity; green CI is the proxy reviewers rely on. A deterministic sentinel separates turning commits that fixed production code from those that weakened a check (skip markers, suppressions, net assertion drop, test deletion, loosened thresholds). Green-washed merges stop counting as evidence and their realized-value rate is reported.

## Customer-value link

`realized_value_rate = (merges not green-washed and with no revert or fix on the same production files within 14 days) / all merges`. Merged work that returns as rework is failure demand booked as value; this separates it from throughput the customer keeps.

## Inputs and fixtures

`--repo <git dir>` (`git log --first-parent -p` via child_process); optional `--ci <ndjson>` lines `{sha,status}`. `fixtures/make-fixture-repo.sh` builds a temp repo with four PRs (production fix, skip marker, threshold loosening, test deletion then revert) plus matching `ci.ndjson`. Tests build the repo in a temp dir.

## CLI contract

`node tools/check-weakening-sentinel/cli.mjs --repo <dir> [--ci <ndjson>] [--since YYYY-MM-DD] [--window-days 14] [--format json|html] [--out <file>]`. Exit 0 ok, 2 bad args, 3 not a git work tree.

JSON: `{window,counts:{turning,production_fix,check_weakened,mixed,unclassified},signals,merges:{total,value,green_washed,green_washed_with_followup},realized_value_rate,ci_assessed,turning:[{sha,pr,class,signals}]}`. Sorted keys, byte-identical across runs. No author fields.

## HTML UI

Single self-contained HTML file, no network, no external scripts or fonts. Top row of four counts (turning commits, check-weakened, green-washed merges, realized value rate). Weekly stacked bar of production-fix, mixed, check-weakened. Table of turning commits with SHA, PR, class and text signal chips (no colour-only meaning). Footer states whether CI status was assessed.

## Acceptance tests

1. Each signal regex matches its example lines and not negated or unrelated lines (table-driven).
2. A turning commit touching only production code is production-fix.
3. Adding `.skip(` in a test file makes the commit check-weakened.
4. Production change plus `eslint-disable` in one commit is mixed.
5. Threshold loosening detected in both directions in config files; tightening not flagged.
6. A deleted test file is flagged file-delete.
7. Without `--ci`, `ci_assessed` is false and no green-washed count is reported.
8. Recursive key scan of JSON output finds no author or per-author key.
9. Two runs on the same repo give byte-identical JSON.
10. Empty repo returns zero counts and exit 0; non-git directory exits 3.
11. HTML output contains no `http://`, `https://`, or `<script src`.

