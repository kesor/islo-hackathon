# Implementation Claim & Plan: `pattern-replication-fanout`

- **Issue:** #286 (https://github.com/kesor/islo-hackathon/issues/286)
- **Title:** [micro-tool] pattern-replication-fanout: Pattern Replication Fan-Out: which existing workaround or anti-pattern site agents clone into merged changes, and what those clones cost in review rework
- **Branch Mutex:** `tool/pattern-replication-fanout`
- **Claimed At:** 2026-12-31T23:12:21Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# Pattern Replication Fan-Out

**Slug:** `pattern-replication-fanout`  
**Title:** Pattern Replication Fan-Out: which existing workaround or anti-pattern site agents clone into merged changes, and what those clones cost in review rework  
**CRT nodes:** C20, E11, U13, E10, C21

## TOC mechanism

Identify pre-change source sites carrying workaround or anti-pattern markers, match each merged PR's added hunks to those sources with token-shingle clone detection (`k=8`, Jaccard >=0.6), and rank sources by fan-out times rework share. The top-ranked uncodified source is the constraint-relief point: one deterministic check on the source stops recurring review failure demand, instead of one review comment per copy.

## Customer value link

Clones of flagged sources that merge are failure demand (R13, U15) consuming the review constraint. Report the share of shipped throughput carrying inherited debt, so release buckets show value that arrived with rework attached and how much review capacity returns to value-demand changes once a source is codified.

## Inputs and fixtures

Input is either a git range (`git log --numstat --patch` plus `git show <base>:<path>` snapshots) or JSON fixture of PRs with hunks, optional `codified.json` listing source-site ids already covered by a check, and optional review-round events `{pr, hunk_id, change_requested}`. Fixtures: `fixtures/small-spread.json` (one workaround source cloned into 5 PRs, 2 with change requests, plus one codified source with clones) and `fixtures/no-clones.json` (all hunks novel, expected `clone_share` 0). No network or external dependencies.

## CLI contract

- `node tools/pattern-replication-fanout/src/cli.mjs analyze --repo <path> --range <base..head> [--json] [--min-fanout 3]`
- `node tools/pattern-replication-fanout/src/cli.mjs analyze --fixture <file.json> [--json]`
- `node tools/pattern-replication-fanout/src/cli.mjs html --fixture <file.json> --out <file.html>`

Exit 0 on success, 2 on invalid input. JSON output: `sources[]` with `site_id`, `marker`, `clones`, `prs`, `modules`, `rework_clones`, `fanout_score`, `codified`; totals with `added_hunks`, `clone_hunks`, `clone_share`, `rework_share_of_clones`. No author fields.

## HTML UI

Single self-contained HTML file with no external scripts or URLs. Table sources sorted by fanout score, a fan-out bar, a rework stripe, and a link to each source file and line. Highlight uncodified sources. No author column or per-person filter.

## Acceptance tests

1. Shingle matcher returns a clone for a verbatim copy and rejects a copy with about 30% of tokens changed.
2. `small-spread` fixture ranks the workaround source first with clones=5 and rework_clones=2.
3. Codified source is reported with `codified=true` and does not appear in uncodified top section.
4. `no-clones` fixture yields `clone_share=0` and empty sources list at default `--min-fanout 3`.
5. JSON output contains no author, login, or email keys (grep test).
6. Invalid fixture missing `prs` exits 2 with a message naming the missing field.
7. HTML output contains no `<script src=` and no external http(s) URL.

