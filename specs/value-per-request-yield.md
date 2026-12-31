# Request Yield Ledger: merged PRs spent per closed customer request, with the failure-demand share of those PRs

## CRT nodes
C19, U15, R13, E50, E51

## TOC mechanism
Count throughput as closed customer-request units per time window, not merged PRs. Report PRs merged per closed request (cost of value) and the share of those PRs that are failure demand: reverts and fixes landing on files a closed request touched within 14 days. Show failure PRs as constraint capacity spent on rework, separate from value. Repo-level only; never read or emit author fields.

## Customer value link
A closed request is a customer-visible unit of value. When merged PRs rise while closed requests stay flat (the CodeRabbit pattern in `research/notes-throughput-vs-prs.md`), the ratio shows PR volume buying no additional value.

## Inputs and fixtures
Read-only local `git log --no-merges --format` with `%H`, `%ct`, `%s`, `%b`; request links from existing `Closes|Fixes|Resolves #N` and `Refs #N` text in subject/body. Merge commits (`Merge pull request #N` / `Merge branch`) are PR units. Unlinked commits count as untraced, never dropped. Node.js >=20 standard library only; reads a log or invokes git via child_process.

Fixtures: `basic.git-log.txt` (3 requests, 10 merged PRs, 2 qualifying reverts, 1 untraced merge); `empty.git-log.txt` (all-zero output, no NaN); `pr-volume-up.git-log.txt` (PR count doubles while requests stay flat, so ratio rises).

## CLI contract
`node tools/value-per-request-yield/src/cli.mjs (--repo <path> [--since YYYY-MM-DD] [--until YYYY-MM-DD] | --log <file>) [--window month|week] [--format json|md]`. JSON has `windows` (`window`, `merged_prs`, `closed_requests`, `prs_per_closed_request`, `requests_per_100_prs`, `failure_prs`, `failure_share`, `untraced_share`), `totals`, and `notes`; Markdown has one row per window. Windows sorted ascending, ratios rounded to 2 decimals, divide-by-zero is null. Exit 0 success, 2 usage, 3 git failure/unreadable log.

## HTML UI
`tools/value-per-request-yield/ui/index.html`: standalone HTML/CSS/JS, no external scripts or CDN. Load CLI JSON by file input or paste it. Inline SVG shows two lines indexed to 100 at first window (merged PRs, closed requests) and failure-share bars; raw-number table is primary view. Works from `file://`; SVG has title and aria-label, with labelled legend.

## Acceptance tests
- Basic totals exactly 10 merged PRs, 3 requests, 2 failure PRs, 1 untraced; qualifying same-file revert within 14 days counts, at 15 days does not.
- Empty fixture returns empty windows, zero totals, null PR/request ratio, and no NaN; PR-volume-up last-window ratio exceeds first.
- Output has no author, email, or committer field; unknown flag exits 2; non-repository `--repo` exits 3; HTML has no external script or HTTP URL except SVG namespace.
- Repeated CLI run on same input yields byte-identical JSON.

## Distinction
Distinct from surviving-throughput-net (#244), changelog-reconciliation-ledger (#296), request-lineage-coverage (#232), and request-lead-time-shadow (#271): this measures cost per value unit across windows, with failure PRs as a separate capacity share.
