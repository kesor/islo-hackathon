# Implementation Claim & Plan: `rope-release-replay`

- **Issue:** #243 (https://github.com/kesor/islo-hackathon/issues/243)
- **Title:** [micro-tool] rope-release-replay: Rope Release Replay: would pacing new starts to the review constraint's completion rate have shortened merged-history review waits, and how much work would it have held back?
- **Branch Mutex:** `tool/rope-release-replay`
- **Claimed At:** 2026-12-31T22:37:13Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# Rope Release Replay: would pacing new starts to the review constraint's completion rate have shortened merged-history review waits, and how much work would it have held back?

- **Slug:** `rope-release-replay`
- **CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism and customer value

Replay Goldratt focusing steps against merged history. Measure approval capacity from event log; derive buffer B = arrival rate to review × target wait. FIFO single queue with c lanes uses observed first-touch-to-approval service. Compare as-observed (B=infinity; fidelity check) with rope sweep. Report review wait, drum rate, WIP, staged starts and start delay. Recommend smallest B preserving observed drum rate within preregistered tolerance and p90 near sweep floor. Hash preregistration. Customer-linked drum rate must hold or rope fails.

## Inputs and fixtures

JSONL PR {id, opened_at, first_touch_at, approved_at|null, merged_at|null, changed_lines, area?, request_id?}; UTC. Reject author/login/assignee/reviewer/user fields. Synthetic fixture 40 PR/8 weeks/3 areas, no-approval censoring and default prereg (lanes, tolerance, B range, window). No real repo data.

## CLI contract

node tools/rope-release-replay/cli.mjs analyze --events <jsonl> --prereg <json> [--format text|json] [--html <file>]. Exit 0 complete; 2 invalid/rejected/prereg mismatch; 3 fidelity failure. JSON keys prereg_sha256, fidelity, observed, sweep rows: B, median/p90 wait hours, merged and customer-linked per-week rates, max/mean WIP, staged starts, start-delay p90. Optional prereg hash detects changed values.

## HTML UI

Single standalone HTML, loads JSONL or CLI JSON, no network. Weekly cumulative flow, B sweep aligned wait/rate panels, sweep table and prereg hash. Accessible slider/table/file inputs, visible focus, units, light/dark CSS, color plus dash cues; area/week only.

## Acceptance tests

Golden output/hash, fidelity, conservation of offered=admitted+staged, Little's Law steady-state gap <=10%, B=1 max WIP 1, censoring excludes unapproved, privacy rejected/output hashed IDs, prereg hash mismatch, built-in imports only. README compares #146, #198, #191, #164, #218, #231.

