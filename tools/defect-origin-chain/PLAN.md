# Implementation Claim & Plan: `defect-origin-chain`

- **Issue:** #83 (https://github.com/kesor/islo-hackathon/issues/83)
- **Title:** [micro-tool] defect-origin-chain: Defect Origin Chain: which merged changes spawn the repair work that consumes review and CI capacity, traced from each fix back to the change that created the defect
- **Branch Mutex:** `tool/defect-origin-chain`
- **Claimed At:** 2026-12-31T12:52:35Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Defect Origin Chain: which merged changes spawn the repair work that consumes review and CI capacity, traced from each fix back to the change that created the defect

- **Slug:** `defect-origin-chain`
- **CRT nodes:** C19, U15, R13, E50, E51
- **ToC mechanism:** Review and CI are the constraint. Repair commits (failure demand) draw on the same capacity as new value. Count constraint time spent repairing earlier merges and identify origin merges/areas; remove the origin with a check, gate, or design change rather than widening review. Output is merge/area level; no author is named.
- **Customer value:** Link origin merges to changed paths and whether paths are customer-facing (changelog/release-note entry touching same area, or configured customer-facing prefix). Repairs to customer-facing areas count as customer-visible defects in value-vs-failure split. No hypothesis/ticket fields; infer from changelogs and commit subjects.
- **Input:** Git repo read via git CLI (`git log --first-parent`, `git show --numstat`, `git blame -w --porcelain` on removed lines of each fix's parent), no network/tracker API. Fixture `tools/defect-origin-chain/fixtures/small-history.json`: commits `{sha, mergedAt, subject, trailers, paths, removedOrigins:[{path, originSha, originMergeSha, originAt}]}` plus changelogs `{path, sha, at}`. Expected fixture `fixtures/small-history.expected.json` byte checked.
- **Classification:** Failure demand if (a) subject starts Revert, fix, hotfix, or regress (case-insensitive), or carries `Reverts:` trailer, AND (b) it removes lines whose origin merge is within `--window-days` (default 14). Otherwise value demand. Print rule with output.
- **CLI:** `node tools/defect-origin-chain/src/cli.mjs`; flags: `--repo <path>` (default ., exclusive with fixture), `--fixture <file>`, `--since <YYYY-MM-DD>` (required), `--until <YYYY-MM-DD>` (inclusive, default today), `--window-days <n>` (14), repeatable `--customer-prefix <path>`, `--format json|text` (text default), `--html <file>` (self-contained).
- **JSON:** `window:{since,until,windowDays}`, `rule`, `totals:{commits,valueDemand,failureDemand,failureShare}` (share 4 decimals), `defectLatencyDaysMedian` (number/null), `reworkHalfLifeByArea:[{area,medianDays,repairs}]`, `originMerges:[{originMergeSha,paths,customerFacing,repairCommits,repairedLines,originLines,repairRatio,repairSha}]`, `customerVisibleRepairs`, `redaction` (“No author, email or committer field emitted.”). `repairRatio=repairedLines/originLines` to 4 decimals, null if zero. Sort origins by repairedLines descending then SHA ascending. Deterministic.
- **Exit codes:** 0 report; 2 invalid args/missing `--since`; 3 git unavailable/unreadable repo.
- **UI:** `tools/defect-origin-chain/ui/index.html`, loads JSON by file picker, drag/drop, or `?fixture=` and runs same pure module. Totals strip; sortable origin table; inline SVG rework half-life by area; verbatim rule panel. Keyboard-operable, visible focus, color not sole signal, light/dark. No CDN/network/build.

## Acceptance tests

1. Fix removing lines whose origin merge is 13 days old is failure demand; at 15 days (window 14), value demand.
2. Revert without origin metadata is failure demand only with Reverts trailer or removal of origin-tracked lines; otherwise value demand, listed under rule exception note.
3. Repair ratio is repairedLines/originLines to 4 decimals; zero originLines => null, not Infinity.
4. No author/email/committer appears in JSON, text, or HTML (scan fixture identity strings).
5. Repeated runs on same input produce byte-identical JSON.
6. `customerVisibleRepairs` only counts repairs whose removed origin lines are under customer prefix or in an area with a changelog entry dated before repair.
7. No package dependencies; `node --test tools/defect-origin-chain/tests/` uses built-in runner.
8. HTML has no external http(s) resources.
9. Missing `--since` exits 2 with stderr; unreadable `--repo` exits 3.
10. Changes confined to `tools/defect-origin-chain/`; protected files unchanged.

