# Implementation Claim & Plan: `check-codification-lag`

- **Issue:** #46 (https://github.com/kesor/islo-hackathon/issues/46)
- **Title:** [micro-tool] check-codification-lag: Check Codification Lag — Time from Repeated Correction to Executable Check, Overlaid on the CRT as boxes diagram JSON
- **Branch Mutex:** `tool/check-codification-lag`
- **Claimed At:** 2026-12-31T12:20:19Z
- **Claimed By Run:** `01a2cc0a-b1a7-76b0-923b-ba2bb1625df3`

## Specification

# Check Codification Lag — Time from Repeated Correction to Executable Check, Overlaid on the CRT as boxes diagram JSON

- **Slug:** `check-codification-lag`
- **CRT:** C20, C21, E10, E11, U13, E15.
- **TOC mechanism:** Each correction-class fingerprint is a queue item. Arrival is its first repeated occurrence; service is a commit landing an executable check referencing that class. Codification lag is queue wait (Little's Law: average WIP of uncodified classes / codification throughput). Recurrence after check landing is escape: check did not drain constraint, E10 keeps feeding E11. Rank next check by recurrence cost. A codifying commit that deletes/skips an existing check is weakening, not codification.
- **Customer value:** Recurrences after codification are failure demand reaching review/production and using capacity that could clear value PRs. Report recurrences per class/week as failure-demand units; compare codification cost with value-demand-ledger inputs when supplied. Invent no customer metric.

## Inputs and fixtures

Review comments: `fixtures/review-comments.json`, array `{pr, merged_at, body, path}`, exported via gh/glab api; no network calls. Commits: `fixtures/commits.json`, array `{sha, committed_at, subject, files:[{path,status,added,removed}], check_marker_lines}`, from git log --numstat. Check file marker is `correction-class: <fingerprint>`. Fixtures include marked, gamed (test deleted in same commit), and unmarked checks. Expected outputs: `fixtures/expected-diagram.json`, `fixtures/expected-summary.json`, byte-for-byte in tests. Fingerprinting: lowercase, replace backticked spans/paths/digits with tokens, drop stopwords, retain six most frequent remaining tokens, sorted and joined by hyphen. Class threshold: at least two distinct PRs.

## CLI contract

`node tools/check-codification-lag/cli.mjs --comments <review-comments.json> --commits <commits.json> [--marker correction-class] [--out <diagram.json>] [--summary <summary.json>] [--now <ISO8601>]`

Stdout table: fingerprint, first seen, codified at, lag days, recurrences after codification, status (`uncodified|codified|escaped|weakened-check`); no author fields. `--out` writes boxes diagram JSON schemaVersion 6 with nodes/links shaped like `boxes/model.js` makeNode/makeLink, `crtKey` on overlay links, kind per status; `--summary` writes machine-readable summary. Exit 0 ok; 2 bad input/schema/missing field. Node >=20 standard library; tests `node --test tools/check-codification-lag/test/`. Identical inputs and `--now` produce byte-identical output; sorted by fingerprint.

## HTML UI

`tools/check-codification-lag/index.html`, self-contained/no external scripts. Load JSON by file input or drag/drop, run same pure functions as CLI, show sorted class table with lag bars, stacked counts of uncodified/codified/escaped/weakened, and Download diagram.json. No author fields. Keyboard-first: arrows move through table, Enter expands class PR list. Works via file://. Must not touch `boxes/`, `boxes-and-arrows.html`, `index.html`, or `GUIDE.html`. C20 fill reflects escaped-class share; E10 links carry `crtKey: E10` and list uncodified classes; E11 links carry `crtKey: E11` with recurrence counts.

## Acceptance tests

- Class first seen 2026-01-01 and codified 2026-01-11 has lag exactly 10 days.
- Post-codification recurrence has status escaped and counts toward E11.
- Commit deleting test or adding skip marker is weakened-check and not codified.
- Class appearing in one PR is excluded.
- Same inputs and `--now` produce byte-identical diagram/summary.
- Diagram parses; node IDs are unique integers; every link endpoint exists.
- No output/stdout contains fixture author field, email, or login.
- Missing merged_at exits 2 and names offending index.
- Writes only to `tools/check-codification-lag/` and explicit `--out`/`--summary` paths.

