# Suppression Accretion Ledger

Checks buffer the review constraint. Exemptions spend that buffer: C20 spreads copied workarounds, C21 can leave checks ineffective, and E10/E11 allow defects to escape, ultimately obscuring customer throughput (U15). This report shows the stock and flow of matching exemptions, not individual performance and never blocks a merge.

```sh
node tools/suppression-accretion-ledger/cli.mjs --demo
node tools/suppression-accretion-ledger/bin/sal.mjs --repo . --since 2026-01-01 --until 2026-12-31 --window month --format json > ledger.json
node --test tools/suppression-accretion-ledger/test.mjs
```

Open `index.html` or `ui/index.html` directly and load the JSON file, or use its example. Both work offline. `--help` lists options; `--json` selects JSON, and `--format md` gives a compact Markdown table. `--log` reads a standard newest-first `git log -p --unified=0 --date=iso-strict` file. A repository is needed for release attribution and exposure. `--owner-map` accepts CODEOWNERS-style patterns and area labels; the last match wins, and unmatched files are `unowned`. Use team/area labels rather than individual names. `--agent-marker` overrides the case-insensitive trailer regex. `--patterns` accepts a JSON array of `{ "id", "language_glob", "regex", "kind" }`; `*` as the language glob matches all files, and other globs are repository-relative. Invalid input exits 2; empty logs or no matches exit 3.

Stock is the count of matching changed lines accumulated from reachable history; additions and removals before `--since` establish opening stock. Multiple matching patterns count separately. Line identity uses file, pattern and trimmed text; renames, copied identical lines, merges, binary files and non-line-local configurations can limit accuracy. Defaults cover common ESLint and TypeScript directives, noqa, selected path excludes and allow-failure flags, not every possible check. Add local patterns to match your checks. Missing reason and scope are heuristic indicators, not proof. Fix/revert failure demand is inferred from commit subjects and same-file changes, not confirmed customer defects.

Each addition is linked to the first date-ordered reachable tag whose commit contains it. For each tag, active matching lines in its exact tree are multiplied by the time until the next tag or analysis end, in days. This is a release exposure proxy, not proof of deployment or customer use; overlapping release branches and tag dates can distort it. Tags use their target commit dates, not annotated tag creation dates. Without tags exposure is zero. Month windows are UTC; release windows end at tag commit times. The final release is measured to `--until` or the current time. `net_erosion_rate` is net additions per reported window, and reason coverage is the fraction of additions with a detected reason. The tool only reads local artifacts and needs Node.js and Git, with no npm dependencies or network access.
