# Fix-Origin Attribution

Failure demand consumes the same review and release capacity as new value. This report connects fixes to earlier changes and groups the resulting work by origin size or risk tier, so teams can investigate upstream causes rather than treating more PRs as throughput. C19 and U15 describe the missing connection between engineering output and customer outcomes; R13, E50 and E51 describe local output incentives and inventory. This tool makes the failure portion of that flow visible; it does not measure revenue or prove customer outcomes.

## Run

Requires Git, Node.js and Bash (Bash is needed only for the demo fixture). No packages or network are needed.

```sh
node tools/fix-origin-attribution/cli.mjs --demo
node tools/fix-origin-attribution/cli.mjs --demo --json > report.json
node tools/fix-origin-attribution/bin/fix-origin-attribution.mjs --repo /path/to/repo --since v1.0 --until HEAD --cohort tier --json > report.json
node --test tools/fix-origin-attribution/test.mjs
```

Open `index.html` locally and select the JSON file. It stays in your browser. The command accepts `--cohort size|tier`, `--json`, and `--help`; invalid arguments or refs return a nonzero status.

## Interpretation

The interval is `(since, until]` along the first-parent history; `since` must be on that chain. Each first-parent commit represents one release slot, not necessarily one PR. Tags starting with `v` followed by a digit or `release/` close releases at commits on that chain; remaining commits are unreleased. Multiple tags at one commit share a release. First-parent merges are measured against their first parent. Changed lines are additions plus deletions, so a rewrite counts twice; binary files are counted separately and add no lines. Release shares use these line totals or slot counts.

Subjects starting with fix, bugfix, repair or revert, conventional-commit forms such as `fix(scope):`, and `Type: fix` or `Demand: failure` trailers mark failure. Git's `This reverts commit …` message attributes a revert directly to the reverted commit. Other fixes use porcelain blame on deleted lines in the first parent. All other commits are provisionally value, including unlinked maintenance: inspect commit messages or release notes before treating this as customer-validated value. Attribution indicates where a line last changed, not proof that it introduced a defect. Fixes with no resolvable deleted lines appear under unknown origin. Lines attributed outside the window are retained in the out-of-window origin bucket. Renames, unusual quoted paths, binary files, additions-only fixes and squash or merge histories can limit attribution. No identity fields are emitted.

Size cohorts use changed lines of the origin: small 0–50, medium 51–240, large 241+. Tier cohorts use the origin's `Tier:` or `Risk-Tier:` commit trailer and otherwise show unknown tier. This uses existing history; nobody needs to fill in a form. Each fix's lines and slot are split across origin cohorts in proportion to blamed deleted lines (reverts go directly to their target). A cohort's failure line share is attributed failure lines divided by its value lines plus attributed failure lines. Fractional allocations are expected. Out-of-window and unknown buckets have no value denominator, so a 100% share there is not a defect rate. This cohort ranking is directional and cannot establish causality or compare people.

The deterministic synthetic fixture includes an in-window feature and fix, a revert and a fix to an older line. Its expected JSON is pinned in `fixtures/expected.json`.
