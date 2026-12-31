# Hypothesis Sunset Ledger

**CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism

Shipped-but-unverdicted hypotheses past their sunset date keep occupying the review constraint and WIP through upkeep commits. The ledger makes that expired surface a visible, measurable queue, so sunset decisions happen before more changes land on dead surface. Relief comes from subordinating new starts on expired flags to the sunset decision, not from reviewing faster.

## Customer value link

Each hypothesis carries a success metric and a verdict (`validated`, `refuted`, or none). Released value counts as customer value only when it has a verdict before its sunset date. Upkeep on expired, unverdicted surface is reported as failure demand or dead-value rework, separating validated throughput from output never tested.

## Inputs and fixtures

- Register `hypotheses.json`: array of `{key, hypothesis, success_metric, sunset (YYYY-MM-DD), verdict? (validated|refuted|null), verdict_date?}`.
- Read git history with `child_process.execFileSync`: `git log -S<key> --format=%H%x09%cs%x09%s` and `git log --name-only` for files touched after sunset. No author fields are read.
- Fixture `tools/hypothesis-sunset-ledger/fixtures/hypotheses.json`: three entries (validated before sunset, expired unverdicted, refuted and still present).
- Tests create a temporary git repo with scripted commits on known dates.

## CLI contract

```text
node tools/hypothesis-sunset-ledger/bin/hsl.mjs --register <hypotheses.json> --repo <git-dir> --as-of <YYYY-MM-DD> [--format json|md]
```

Exit 0: ok. Exit 1: usage error. Exit 2: register invalid or git unavailable.

JSON fields: `as_of`; `hypotheses[]` containing `key`, `introduced` (date|null), `sunset`, `verdict`, `status` (`validated_in_time | expired_unverdicted | expired_refuted | active | unregistered`), `days_overdue`, `upkeep_commits_after_sunset`, `failure_demand_commits`, `dead_value_rework_commits`; `summary` containing `expired_unverdicted_share`, `upkeep_on_expired_share`, and `unregistered_flag_keys`.

## HTML UI

`tools/hypothesis-sunset-ledger/index.html`: single self-contained HTML/CSS/JS file with no external scripts. Accept CLI JSON by file picker or pasted JSON. Show a table sorted with most overdue expired-unverdicted hypotheses first; stacked bar per hypothesis splitting upkeep into failure demand and dead-value rework; headline tiles for expired-unverdicted share and upkeep-on-expired share. Keyboard navigable; no author or person columns.

## Acceptance tests

1. Hypothesis validated before sunset reports `validated_in_time` and `days_overdue` 0.
2. No verdict with as-of after sunset reports `expired_unverdicted` and days overdue equal to as-of minus sunset.
3. Post-sunset commit touching the flag's files with subject `fix: ...` increments failure demand and upkeep counts.
4. Post-sunset non-fix commit increments dead-value rework, not failure demand.
5. Flag key in code history but absent from register appears in `unregistered_flag_keys`.
6. Same `--as-of` yields identical output across runs; no output field contains an author name or email.
7. CLI exits 2 with clear message if required register field is missing or repo is not a git directory.
8. No network calls; reads nothing outside `--repo` and `--register`.
