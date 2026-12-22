# Correction-to-Check Codifier: mine repeated review corrections into executable checks, guard against gamed checks, and overlay the evidence on the CRT

CRT: C20, C21, E10, E8, E11, U13, E15, R3, U15.

## Mechanism and value

Identify review capacity as constraint; group repeated reviewer corrections by normalized comment and code-token fingerprints from reviewed hunks. Exclude author self-comments and bots; retain no reviewer identity. Score constraint_minutes = occurrences × rounds_triggered × review-minutes-per-round (default 15). For classes with >=3 occurrences across >=2 PRs and no covering check, generate deterministic executable regex/token check over added diff lines with pass/fail fixtures. Sentinel marks check-weakening PRs ineligible for automated-only approval: deleted/loosened assertions, .skip/.only/xit, eslint-disable/ts-ignore, lowered thresholds or a check edited alongside code it covers. Ledger measures class corrections before/after codification. Weight by share on customer-linked/value PRs vs fix/revert/hotfix failure demand; report reclaimed minutes/week times value share, converted to extra customer-linked PRs reviewable per week at mean review minutes per PR. Label predominantly failure-demand classes 'prevents escape'.

## Inputs and commands

Node >=20 ESM, zero dependencies. --comments GitHub/GitLab export includes body, path, diff_hunk, pull number, in_reply_to, user.type, author-of-PR flag; hash/discard logins at load. --prs supplies number, labels, linked issues, title, merged_at, changes-requested rounds. --diffs contains <number>.diff. Optional --repo scans .eslintrc*, eslint.config.*, biome.json, ruff/flake8 configs, tests/**, checks/** for existing coverage. Optional --diagram is a boxes-and-arrows document.

`node tools/correction-to-check/cli.mjs <command> [flags]`:

- `mine --comments ... --prs ... [--repo ...] [--min-occurrences 3] [--min-prs 2] [--round-minutes 15] [--json|--md]`: ranked classes with stable fingerprint hash id, anonymized exemplar, occurrences, prs, rounds_triggered, constraint_minutes, value_share, status uncovered|covered|codified, suggested check kind regex|token|test.
- `codify --class <id>|--top N --out <dir>`: idempotently write checks/<id>.check.mjs, checks/<id>.test.mjs from observed pass/fail hunks and checks/registry.json; never overwrite existing checks.
- `sentinel --diffs <dir> [--checks <dir>] [--json]`: one PR row with C21 signals and clean|weakens-checks; exit 2 for any weakening.
- `ledger --comments ... --prs ... --registry checks/registry.json [--since ...]`: weekly class occurrences before/after, reclaimed minutes and extra value-demand PRs/week.
- `overlay --diagram diagram-*.json --report report.json --out diagram-<name>-c2c-overlay.json`: copy document, append source correction-to-check references with measured quote and grade '' only to cards with source.id C20/C21/E10/U13/E11; never mutate input.
- `html --report report.json --out report.html`: self-contained report.

Exit 0 success, 1 bad input, 2 sentinel weakening. No login, display name, email, hash or per-person aggregate in any output.

## UI and acceptance

Single offline report.html, no network, light/dark, keyboard j/k, Enter, c. Show ranked constraint-minute bars/status; class detail with anonymized exemplar, hunks, generated check and fixtures; sentinel PR table with line links; weekly before/after ledger sparklines and reclaimed hours to extra customer-linked PRs/week; CRT strip C20→E11, C20→U13 and C21 with overlay measurements.

Fixtures: comments.sample.json has 60 comments over 18 PRs and four recurring classes (shared retry helper vs hand-rolled loop; no console.log in src; await in forEach; magic timeout) plus bots/self/one-offs. prs.sample.json: 11 value, 7 failure. diffs include exactly three weakening PRs (deleted assert, new it.skip, lowered eslint max-lines) and two clean. fixtures/repo has no-console eslint config; diagram-sample.json matches version-6 boxes shape with target CRT cards.

Mine exactly four classes, no-console covered, exclude bots/self/one-offs, stable IDs even reordered input; verify score and value share by hand. codify --top 3 produces checks/tests/registry, tests pass and distinguish all fixtures, repeat changes nothing. Sentinel flags exactly three with correct signals and exits 2. Ledger shows post-codification drop and reclaimed metrics. Overlay parses, leaves original checksum unchanged, preserves version/nodes/links except appended target references. Privacy scan all formats including overlay. Offline keyboard-reachable HTML with no external src/href. Tests leave boxes/, root index.html and GUIDE.html checksums untouched.
