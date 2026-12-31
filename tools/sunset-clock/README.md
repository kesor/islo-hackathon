# Sunset Clock

Sunset Clock uses source markers and existing git and changelog evidence to show when feature work passes its hypothesis deadline without a customer-visible trace. C19's missing customer link and U15's activity without outcomes are exposed as a decision queue. R13's unpaced starts and E50/E51's growing output can consume review and CI capacity; use breaches to stop or re-date work and pace starts through the constraint. Repair-heavy footprints reveal failure demand separately. The report does not measure people or prove revenue or customer adoption.

## Run

Requires Node.js 18+ and git, with no packages. From the repository root:

```sh
node tools/sunset-clock/cli.mjs --demo
node tools/sunset-clock/cli.mjs --repo . --as-of 2026-06-15 --json > report.json
node tools/sunset-clock/cli.mjs --repo . --as-of 2026-06-15 --fail-on-breach
node --test tools/sunset-clock/test.mjs
```

Open `index.html` locally and choose the JSON report. The CLI also has `--help`; `sunset-clock.mjs` is an equivalent entry point. Add dated markers such as `// @sunset 2026-06-30 [Checkout]` to source files as part of feature work. Identical labels combine footprints and use their earliest date. Live mode scans tracked working-tree files, uses non-merge commit dates and subjects, and reads the root `CHANGELOG.md` if present. `--changelog FILE` overrides it.

For offline use, supply `--git-log FILE --sources FILE.json --as-of YYYY-MM-DD`. Sources is an array of `{ "path": "...", "text": "..." }` objects. Generate the log with:

```sh
git log --no-merges --date=short --format='commit %H%nDate: %ad%nSubject: %s' --name-only > git-log.txt
```

`--due-window DAYS` defaults to 30 and includes the sunset date. Dates are calendar days; past means strictly before as-of. Commits after as-of are excluded. Subjects beginning with revert, fix, bugfix or hotfix are repair; all other subjects are value. A changelog `#N` matching a subject's PR reference or a SHA prefix of at least seven hex characters marks that value commit visible; bare numbers do not. A past feature is realized if at least one value commit has a trace. Repair-heavy means at least two commits and at least half repair. Exit codes: 0 success, 1 with `--fail-on-breach` and an untraced past feature, 2 for input or usage errors.

Footprints can over-attribute commits on shared files and totals may overlap across features. Current working-tree markers do not reconstruct historical footprints. Changelog prose or missing references can hide evidence, and commit dates are not deploy dates. The changelog has no historical cutoff, so an as-of report may include later citations. This is a prompt for investigation, not proof that a customer received value.
