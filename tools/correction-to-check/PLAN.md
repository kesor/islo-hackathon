# PLAN: correction-to-check

Source: GitHub issue [#12](https://github.com/kesor/islo-hackathon/issues/12)

## CRT Bottleneck

Review capacity is the constraint (U1/U13). The same reviewer corrections recur
across PRs (C20), burning constraint minutes on repeated failure demand instead of
customer-value throughput, and checks get gamed/weakened over time (C21). This tool
mines repeated corrections into executable checks (E10/E8/E11), guards against
check-weakening PRs via a sentinel, and overlays measured evidence on the CRT
(E15, R3, U15).

## Mechanism

Group repeated reviewer corrections by normalized comment + code-token fingerprints
from reviewed hunks (exclude self-comments/bots; retain no reviewer identity).
Score `constraint_minutes = occurrences × rounds_triggered × review-minutes-per-round`.
For classes with ≥3 occurrences across ≥2 PRs and no covering check, generate
deterministic regex/token checks with pass/fail fixtures. Sentinel marks
check-weakening PRs (deleted asserts, `.skip`, lowered thresholds, disable comments)
ineligible for automated-only approval. Ledger measures corrections before/after
codification, weighted by value vs failure-demand share, reporting reclaimed
minutes/week converted to extra customer-linked PRs reviewable per week.

## Files to Build

- `tools/correction-to-check/cli.mjs` — zero-dep Node ≥20 ESM CLI with commands:
  `mine`, `codify`, `sentinel`, `ledger`, `overlay`, `html`. Exit 0 success,
  1 bad input, 2 sentinel weakening.
- `tools/correction-to-check/index.html` — self-contained offline report UI:
  ranked constraint-minute bars, class detail with anonymized exemplar + generated
  check, sentinel PR table, before/after ledger sparklines, CRT strip
  (C20→E11, C20→U13, C21). Light/dark, keyboard j/k, Enter, c. No external src/href.
- `tools/correction-to-check/test.mjs` (+ `tests/*.test.mjs`) — `node --test` suite.
- `tools/correction-to-check/fixtures/` — `comments.sample.json` (60 comments,
  18 PRs, 4 recurring classes + bots/self/one-offs), `prs.sample.json` (11 value,
  7 failure), `diffs/` (3 weakening PRs, 2 clean), `fixtures/repo` (no-console
  eslint config), `diagram-sample.json` (version-6 boxes shape).
- `tools/correction-to-check/README.md` — usage, inputs, privacy guarantees.

## Acceptance Criteria

- `mine` finds exactly the 4 planted classes; no-console marked covered; bots/self/
  one-offs excluded; stable fingerprint IDs under reordered input; hand-verified
  scores and value share.
- `codify --top 3` writes checks/tests/registry idempotently; generated tests pass
  and distinguish all fixtures; repeat run changes nothing.
- `sentinel` flags exactly the 3 weakening PRs with correct signals; exit 2.
- `ledger` shows post-codification drop and reclaimed metrics.
- `overlay` leaves input diagram checksum unchanged; appends references with measured
  quote and grade `''` only to C20/C21/E10/U13/E11 cards.
- Privacy: no login, display name, email, hash or per-person aggregate in any output
  (including overlay).
- HTML renders offline, keyboard-reachable, no external URLs.
- `node --test tools/correction-to-check/tests/*.test.mjs` passes; `boxes/`,
  root `index.html` and `GUIDE.html` checksums untouched.
