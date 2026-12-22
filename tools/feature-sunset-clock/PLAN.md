# PLAN: feature-sunset-clock

Source: GitHub issue [#9](https://github.com/kesor/islo-hackathon/issues/9)

## CRT Bottleneck

Shipped but unadopted features are inventory (E40/E51): every subsequent fix, CI
minute and AI review on them is operating expense with zero throughput (E52, E50).
Without hypothesis deadlines (C19) there is no test of customer value (U15), so the
factory keeps producing and maintaining features nobody uses. This tool acts
post-release: inject hypothesis + success metric + deadline, measure adoption, alert
on expiry, and rank unadopted features for sunset by carrying cost (R13, C46).

## Mechanism

Auto-discover a feature registry from configurable flag-declaration regexes and
`git log --numstat` (first-seen commit = launch). Judge each feature against usage
(distinct exposed/adopted accounts, requesting accounts from introducing-PR issue
links, optional CRM ARR) as of a date: keep, clock-running, extend,
sunset-candidate, or insufficient-exposure. Carrying cost = post-launch fix/revert
commits touching flag files + CI/AI-review spend share. Team throughput proxy:
features shipped vs reaching adoption before deadline per quarter.

## Files to Build

- `tools/feature-sunset-clock/sunset-clock.mjs` — zero-dep Node ≥20 CLI:
  `scan`, `judge`, `report` (md|json|csv), `check` (exit 2 when threshold exceeded;
  1 parse error).
- `tools/feature-sunset-clock/lib/*.mjs` — pure logic modules.
- `tools/feature-sunset-clock/index.html` — self-contained offline UI: feature
  timelines launch→deadline with adoption sparkline, carrying-cost vs adoption
  scatter with sunset-first quadrant, headline shipped-vs-adopted this quarter,
  expired-unadopted, ARR touched, ranked sunset list with copyable markdown.
  Keyboard j/k, Enter, /, s; light/dark. File/drop + embedded demo; no external
  scripts/styles.
- `tools/feature-sunset-clock/tests/*.test.mjs` — `node --test` suite.
- `tools/feature-sunset-clock/fixtures/` — `sample-repo-log.txt` (140 commits,
  9 flags + fixes/reverts), `sample-prs.json` (30 PRs, 3 hypotheses/deadlines,
  12 linked issues), `sample-usage.ndjson` (6 months, 400 accounts), sample
  accounts/spend/policy, `expected-report.json` golden.
- `tools/feature-sunset-clock/README.md` — usage, policy format, privacy guarantees.

## Acceptance Criteria

- `scan` discovers exactly 9 flags with first-commit launch dates.
- Deadline = launch + default unless PR `Deadline:` override.
- Verdicts: adoption ≥ threshold before deadline → keep (counts in quarter);
  expired below threshold with enough exposure → sunset-candidate; otherwise
  insufficient-exposure.
- Only post-launch fix-pattern commits touching flag files count as failure demand.
- Sunset candidates ranked by carrying cost desc, ties by lower ARR; requesters-who-
  used require both issue link and usage events.
- `judge` on fixtures as of 2026-12-22 deep-equals golden `expected-report.json`.
- All formats contain no people (authors/committers/reviewers/names/emails stripped).
- Git log + usage alone produce a valid report; `check` exits 2 only when exceeded.
- Offline UI renders embedded demo with no external resources.
- `node --test tools/feature-sunset-clock/tests/*.test.mjs` passes; protected
  root/editor files unchanged.
