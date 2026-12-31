# Implementation Claim & Plan: `flag-sunset-carry`

- **Issue:** #259 (https://github.com/kesor/islo-hackathon/issues/259)
- **Title:** [micro-tool] flag-sunset-carry: Flag Sunset Carry Ledger
- **Branch Mutex:** `tool/flag-sunset-carry`
- **Claimed At:** 2026-12-31T22:45:31Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Flag Sunset Carry Ledger

Slug: `flag-sunset-carry`  
CRT: C19, U15, R13, E50, E51

## Purpose and mechanism

Conditional code past its declared sunset is value-stream inventory. Classify detected flags as retired, carried within sunset, carried past sunset, or carried undeclared. Count rework commits still touching each carried gated path after sunset and rank by carry cost. This supports constraint-queue freeze/retirement decisions. Split commits touching paths into value and failure-demand commits (`fix`, `revert`, `hotfix`, `rollback`); no revenue claim.

## Inputs and CLI

Local git repo read-only (`git log`/`git show`). Config JSON has `detect: [{name, regex}]` with name in capture group 1, `sunset_regex`, optional rework subject regex (default `^(fix|revert|hotfix)\\b|\\brollback\\b`), `scan_globs`, `area_depth`. Required reproducible `--as-of YYYY-MM-DD`.

`node tools/flag-sunset-carry/bin/flag-sunset-carry.mjs --repo <path> --config <file> --as-of <date> [--format json|text|html] [--out <file>]`

Node stdlib; git called using argument arrays. Output flags include name, status, introduced_on, sunset_on, days_past_sunset, areas, value_commits_total, value_commits_after_sunset, rework_commits_after_sunset, carry_cost; totals and notes. Sort carry_cost descending then name; never emit author/committer identities. Status rules follow presence at HEAD and comparison of as-of to sunset. Carry cost is days past sunset (days since introduction if undeclared) times post-sunset rework commits. Introduction is earliest commit adding detector match.

## Fixture and UI

Fixture builder creates temp git repo with fixed dates: alpha (retired), beta (two post-sunset fixes), gamma (undeclared), delta (future sunset); expected report is golden. Inline standalone HTML loads CLI JSON by file, drop, or paste; status summary, ranked expandable keyboard table, labeled stacked bar for past-sunset value/rework commits; accessible/light/dark and works file://.

## Acceptance

Fixture as-of 2026-05-01 equals expected bytes; alpha retired/cost 0; beta past sunset with two rework commits and cost formula; gamma undeclared with age from introduction; delta within sunset/cost 0 and changes status after 2027-01-15; no identity fields; unrelated rework path counts nowhere; stable alphabetical tie break; bad config/repo/date exits 2 with stderr and no stdout stack trace; offline `node --check` and `node --test tools/flag-sunset-carry/tests/*.test.mjs`; changes stay inside tool directory.

