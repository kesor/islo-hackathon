# Implementation Claim & Plan: `mechanical-comment-share`

- **Issue:** #118 (https://github.com/kesor/islo-hackathon/issues/118)
- **Title:** [micro-tool] mechanical-comment-share: Mechanical Comment Share: how much review attention goes to points a configured check already covers
- **Branch Mutex:** `tool/mechanical-comment-share`
- **Claimed At:** 2026-12-31T14:01:42Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Mechanical Comment Share: how much review attention goes to points a configured check already covers

**CRT nodes:** C20, C21, E10, U10, U1

## Mechanism and customer value
Review attention is the constraint. Mechanical comments (style, naming, formatting, bot output) consume human capacity on work machines can do. Report their share, separating covered categories (avoidable failure demand because a repo lint/format/type rule exists) from uncovered candidates for deterministic checks, plus trend. Scan PR bodies/linked issues for tracker refs; split comments by customer-linked/unlinked PRs. Freed capacity is shown moving toward customer-linked design/correctness work; throughput claims apply to cleared linked PRs, not comment counts.

## Inputs and CLI
Comments JSON `{id,pr_iid,created_at,author_is_bot,body,path,thread_id}`; PR JSON `{iid,merged_at,body,labels}`. Read only known repo configs (.editorconfig, eslint, prettier, pyproject Ruff/Black, setup.cfg, golangci, rustfmt, biome, pre-commit). Versioned lexicon maps mechanical.style/naming/format/bot, design, correctness, test, docs, other to regex and coverage keys. Fixtures: 60 comments/14 PRs, config-prettier-ruff, config-empty, small-n suppression.

`node tools/mechanical-comment-share/src/cli.mjs --comments <file> --prs <file> --config <dir> --lexicon <file> [--codified-on YYYY-MM-DD] [--window-days 90] [--min-n 5] [--format json|md|html] [--out <path>]`. Node stdlib only, no network. Exit 0 report; 2 args/unreadable input; 3 schema violation (first index only, no identity). JSON includes window/totals/categories/suppressed categories/covered and uncovered shares/customer-linked split/trend/codified before-after/coverage note/no_identities.

## UI and privacy
Self-contained HTML over file://: monthly stacked category bars, category table (suppressed rows count only), customer-linked comparison, observational before/after only when date supplied. Pattern fills + labels, keyboard table, light/dark. No names/logins/per-reviewer views.

## Acceptance and limits
- Deterministic under 1000 permutations; no fixture login in output; categories below min-n suppressed.
- mechanical.format covered with prettier-ruff config and uncovered with empty config; byte-identical repeat output.
- Missing thread_id/created_at exits 3 reporting index only; HTML has no src= or HTTP(S) href/@import.
- Linked counts match fixture; before+after sums to total; no access outside tool directory.
- Risks: heuristic lexicon (versioned, hand-labelled 100-comment precision fixture and printed version); comments proxy attention, not minutes; pre/post observational, not controlled. Design only; not implemented.

