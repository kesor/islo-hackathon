# Implementation Claim & Plan: `stale-blocker-nudge-board`

- **Issue:** #327 (https://github.com/kesor/islo-hackathon/issues/327)
- **Title:** [micro-tool] stale-blocker-nudge-board: Stale-Blocker Nudge Board: public, age-ranked review-queue board with queue-level nudge response half-life
- **Branch Mutex:** `tool/stale-blocker-nudge-board`
- **Claimed At:** 2026-12-31T23:46:31Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Stale-Blocker Nudge Board

Public, age-ranked review-queue board with queue-level nudge response half-life.

**CRT nodes:** U1a, U1b, E2, E3, R2, U14, C26, C15.

## TOC mechanism

Drum: review-constraint reviewer capacity. Buffer: per-repository T1 threshold, the trailing 28-day median first-touch wait for the same size band, excluding the PR being measured. Rope: nudge only PRs older than their buffer, posting to the team queue board and never to a DM or named person. The board ranks by age over buffer, putting the oldest blocker first. Measure queue-level T1 half-life, never individual response time.

Each row carries a customer issue or outcome ID parsed from the PR body or branch name. Report over-buffer PRs with and without a customer link to distinguish value work from failure-demand rework.

## Inputs and fixtures

Machine-readable PR export (JSON Lines or GitHub/GitLab API dump): `repo`, `number`, `size_lines`, `opened_at`, `first_review_request_at`, `first_non_author_action_at`, `merged_or_closed_at`, `state`, `linked_issue_id`, `nudge_events[{at,queue}]`. Author and reviewer logins are read only to derive pool membership and are never emitted.

- `tools/stale-blocker-nudge-board/fixtures/sample-prs.json`: synthetic 3 repos, 60 PRs, 2 open over-buffer and 8 nudged.
- `tools/stale-blocker-nudge-board/fixtures/expected-board.json`: golden output as of 2026-12-31.

## CLI contract

`node tools/stale-blocker-nudge-board/bin/nudge-board.mjs --input <prs.jsonl> --as-of <ISO-8601> [--window-days 28] [--format md|json] [--html <out.html>]`

Exit 0 board produced, 2 invalid input/missing fields, 1 unexpected error. Node.js standard library only; test with `node --test`.

JSON: `{as_of, repos:[{repo,buffer_hours_by_band:{S|M|L:number},over_buffer_open:[{number,age_hours,over_buffer_hours,linked_issue_id,nudge_count}],t1_half_life_hours_before_after_nudge:{before,after,n}}],totals:{open_over_buffer,open_over_buffer_with_customer_link}}`.

## HTML

Single self-contained `index.html`, no external scripts. Keyboard-first table per repo sorted by over-buffer hours descending; `j`/`k` move, Enter toggles PR link, `/` filters repo. No author names. Light/dark via `prefers-color-scheme`. One inline SVG bar per repo for before/after T1 half-life.

## Acceptance

- Output omits author/reviewer logins; fixture-login grep is empty.
- Buffer uses leave-one-out T1 median; a PR with `first_non_author_action_at` is never listed open.
- Size bands: 0–50 S, 51–240 M, 241+ L.
- Nudge half-life includes only nudged PRs touched both before and after nudge; report n, show insufficient data when n < 5.
- Identical input/as-of produces byte-identical JSON; fixture equals golden output.
- No npm dependencies; `node --check` passes all files.
- `boxes/`, `index.html`, and `GUIDE.html` remain unchanged.

