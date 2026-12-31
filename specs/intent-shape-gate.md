# Intent-Shape Gate: does each change's declared intent match its diff shape, and do mismatched changes return for rework more often?

**Slug:** `intent-shape-gate`  
**CRT nodes:** E15, U13, E7, E8, GUIDE s7 rolled throughput yield

## TOC mechanism

Review is the constraint. Changes whose declared intent does not match their diff shape consume constraint time on avoidable reading and return as fix-ups. The gate exposes that avoidable share as a rolled-throughput-yield figure per queue and per week, so freeze and pacing decisions use measured rework. It does not block merges or route work.

## Customer value link

Separates intent-matched changes that land without a second pass (value demand) from mismatched changes that come back as fix-ups (failure demand). Reports the share of merged change needing no second pass beside gross merge count.

## Inputs and fixtures

- **source:** Local git repository or a git log --numstat export; read-only; no network.
- **derivation:** {'intent': "Conventional-commit prefix; unprefixed subjects counted as 'unstated'.", 'diff_shape': 'Executable-surface added lines plus a new-behaviour flag from added function/class/branch tokens.', 'test_delta': 'Whether the change touches test-pattern paths.', 'rework': 'Later commit within a window (default 14 days) touching the same files with fix/revert/rework/follow-up subject; counted once per original change.'}
- **mismatch_rule:** Declared table: (intent in refactor/chore/docs/test/perf AND new behaviour AND no test delta) OR (unstated AND new behaviour).
- **fixtures:** ['tools/intent-shape-gate/fixtures/tiny-repo.sh (12 deterministic commits)', 'fixtures/numstat-export.txt', 'fixtures/expected-report.json']

## CLI contract

- **runtime:** Zero-dependency Node.js .mjs with node --test; usable as a library.
- **command:** node tools/intent-shape-gate/bin/intent-shape-gate.mjs --repo <path> [--since <iso>] [--until <iso>] [--window-days 14] [--format json|text] [--from-numstat <file>]
- **exit_codes:** {'0': 'report written', '2': 'invalid arguments', '3': 'not a git repo and no --from-numstat'}
- **output_json:** {'period': '{since,until}', 'changes_total': 'int', 'intent_counts': 'object', 'matched_changes': 'int', 'mismatched_changes': 'int', 'rework_rate_matched': 'float with Wilson 95% interval', 'rework_rate_mismatched': 'float with Wilson 95% interval', 'rolled_first_pass_yield': 'float', 'unstated_count': 'int, reported separately', 'weekly': '[{week,changes,mismatched,rework}]', 'limits': ['Depends on conventional-commit adoption', 'Rework is a proxy', 'Counts changes only; no author fields']}

## HTML UI

- **file:** tools/intent-shape-gate/ui/index.html
- **constraints:** Self-contained HTML/CSS/JS, no external scripts or build, works over file://, loads JSON via file input or drag-and-drop.
- **views:** ['Two-bar rework comparison with Wilson whiskers', 'Stacked weekly bars with rework overlay', 'Table of mismatched changes without author column']
- **accessibility:** Keyboard focusable; text summary above chart; hatching as well as colour.

## Acceptance tests

- Fixture commits classify to expected intent and mismatch flag
- Refactor adding a function without test change is mismatched; with test change is matched
- Unprefixed subjects appear only under unstated
- Rework counted once per original change
- Day-14 fix-up counts, day-15 does not
- Wilson interval finite in [0,1] for n=0 and n=1
- JSON output has no author/email/login field
- --from-numstat output equals live git output on fixture
- Exit 3 on non-git directory without --from-numstat
- HTML UI renders golden report with no console errors or external requests
