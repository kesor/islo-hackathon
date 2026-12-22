# Feature Sunset Clock

Use release history and account-level telemetry to see which shipped feature flags reached adoption by their deadline and which still cost the team money to carry. The CLI runs on Node.js 20+ with Git for live scans. Open `index.html` directly for an offline dashboard with an embedded demo, report import by file or drop, adoption timelines, a cost/adoption scatterplot, and a Markdown list of sunset candidates.

## Try the demo

Run these commands from the repository root.

```sh
node tools/feature-sunset-clock/cli.mjs --demo
node tools/feature-sunset-clock/cli.mjs --demo --json
node tools/feature-sunset-clock/cli.mjs --help
node --test tools/feature-sunset-clock/test.mjs
```

The demo analyzes 140 commits, nine flags, 30 PRs with 12 linked issues, and six months of telemetry across 400 sample accounts. Use `j` and `k` to select a feature, Enter to open details, `/` to search, and `s` to toggle the sunset filter.

## Run on your data

Run these commands from `tools/feature-sunset-clock/`. Either `cli.mjs` or `sunset-clock.mjs` accepts the same commands.

```sh
node cli.mjs scan --repo /path/to/repo --policy sunset-policy.json --out features.json
node cli.mjs judge --features features.json --usage usage.ndjson --as-of 2026-12-22 --out report.json
node cli.mjs report --in report.json --format md
node cli.mjs check --in report.json --max-expired-unadopted 3
```

`scan` walks the checked-out branch's first-parent history in release order, including changes introduced by merges. It reads added lines for flag declarations and uses the first matching commit and its UTC committer date as the launch proxy. Scan the release branch when release and development branches differ. `--since YYYY-MM-DD` limits the output cohort by launch date after discovery. File renames carry forward the declaration path. A later commit counts as failure demand for a flag when the fix pattern matches its subject and it touches a known declaration file. A commit counts once per touched flag. Changed lines are additions plus deletions in the flag files touched by the commit.

`judge` needs a scan and usage file. It uses the current UTC date when `--as-of` is omitted. `report` accepts `--format md|json|csv` or the `--json` alias. Commands that produce reports write to stdout unless you provide `--out`. `check` returns exit code 2 when the sunset-candidate count exceeds the supplied limit. An equal count returns 0. Input errors return 1.

Reproduce the offline report with the supplied exports.

```sh
node cli.mjs scan --log fixtures/sample-repo-log.txt --policy fixtures/sample-policy.json --out features.json
node cli.mjs judge --features features.json --usage fixtures/sample-usage.ndjson \
  --prs fixtures/sample-prs.json --accounts fixtures/sample-accounts.csv \
  --spend fixtures/sample-spend.csv --as-of 2026-12-22 --out report.json
```

The sample log comes from `git log --reverse --first-parent --diff-merges=first-parent --format=%x00%x1e%H%x00%cI%x00%s%x00 --numstat -z --patch --unified=0 --no-color --no-ext-diff --no-textconv --find-renames --`. The fixture represents NUL and record separators as `␀` and `␞` for readability. `--log` accepts either form.

## Data exports

| Export | Format | Fields |
| --- | --- | --- |
| Usage | CSV or NDJSON | `account_id`, `timestamp`, and `flag_key` or `event`. With `flag_key`, use `event` or `kind` to mark `exposed` or `adopted`. Rows with a flag key and no event kind count as adoption. |
| PRs and linked issues, optional | JSON | An array of PRs or an object with `pull_requests` and `issues`. A PR supplies `merge_commit_sha` or `commits`, plus `body` and optional `linked_issues` or `support_links`. An issue supplies `number`, `id` or `url`, and `requesting_accounts`. An embedded link object can also carry `requesting_accounts`. |
| Accounts, optional | CSV | `account_id`, `arr`, and optional `segment`. Use the same opaque account identifier as telemetry. A blank ARR is treated as zero. |
| Spend, optional | CSV | `date`, `ci_minutes`, and `ai_review_cost`. Use one currency for ARR, spend and the policy rates. The browser displays USD. |

For example, `{"account_id":"acct-12","flag_key":"saved-views","kind":"exposed","timestamp":"2026-08-31T19:00:00Z"}` adds one exposed account. An `adopted` event for that account adds it to the numerator. Give each feature an adoption event that represents actual use. The numerator and denominator count each account once. Adoption implies exposure, and dates and timestamps are grouped on UTC days. Events before launch or after the report date fall outside the observation window.

The tool automatically uses `Hypothesis:`, `Metric:`, and a valid `Deadline: YYYY-MM-DD` when they already exist in the introducing PR. `Metric:` describes the outcome that the adoption telemetry represents. When teams export a requester link, the report shows how many of those accounts went on to use the flag. It reports ARR touched as the sum of ARR for distinct adopting accounts, deduplicated across features for the team total. Git author, committer, and reviewer metadata stay out of reports. PR annotations retain their product text after removing email addresses, mentions, and known identities from the export. Keep annotations focused on feature outcomes. Account identifiers are used internally for joins and deduplication, with aggregates in the report.

## Policy and interpretation

- **Launch and deadline.** By default a feature has 90 days to reach 10% adoption among at least 20 distinct exposed accounts. Set `default_deadline_days`, `adoption_threshold`, `min_exposed_accounts`, and `grace_days` in the policy. The deadline day is included. The demo policy grants seven days of grace.
- **Flag and fix detection.** `flag_patterns` are case-insensitive regexes with a named `key` capture or the first capture holding the flag key. The supplied patterns recognize calls such as `defineFlag("saved-views")`, quoted `flag_key` declarations, and `FEATURE_FLAG_...` assignments. The optional `flag_path_pattern` scopes discovery to application and configuration files. The default skips test, fixture, documentation, and example directories. Set it to a project-specific pattern or `null` to match all paths. `fix_subject_pattern` matches post-launch fixes, hotfixes, regressions, and reverts by default.
- **Verdicts.** A feature that reaches the target by the deadline earns **keep**. A feature that reaches it late and still meets it as of the report date also earns **keep**, with a late-adoption reason. Other features show **clock running** through the deadline, **extend** through any policy grace period, then **insufficient exposure** below the exposure floor or **sunset candidate** when enough accounts were exposed and adoption fell short. Only sunset candidates increment the expired-unadopted count.
- **Carrying cost.** Daily CI minutes and AI-review cost are split across the flags with post-launch touches on that day, in proportion to the number of commit/flag touches. Dates with no eligible touches stay unattributed. Carrying cost is the allocated AI-review cost plus allocated minutes times `ci_cost_per_minute` plus counted failure-demand commits times `failure_demand_cost_per_commit`. The default rate assumptions are 0.10 per CI minute and 100 per failure-demand commit. Use your own estimates or set either rate to zero. A shared fix spans multiple features, so per-feature fix counts can overlap. Rank uses estimated cost descending, then lower ARR touched.
- **Quarterly adoption throughput.** Count launches in their launch quarter and first on-time threshold crossings in the quarter they occur. This measures features reaching use, so the two counts in a quarter can refer to different feature cohorts. ARR touched describes the existing recurring revenue associated with adopting accounts. Use renewal, expansion, and truly variable costs to assess financial Throughput.

## Theory of Constraints and the Current Reality Tree

**C19** describes the gap between the ticket and the customer or business outcome. Exposure, adoption by a deadline, and linked requesting accounts give the team a way to observe that outcome after release. The time-limited hypothesis comes from the [Future Reality Tree candidates](../../research/frt-candidates.md).

**R13** describes judging a team by local output. **E40 → E51 → E52** follows overproduction into customer attention and lower satisfaction after use. The clock makes shipped features that remain unused visible as inventory. A sunset decision can reduce product complexity and release maintenance capacity. Low exposure has its own verdict because adoption requires customers to see the feature first.

**E50** captures rising operating expense as PR activity grows. The carrying-cost estimate shows where CI, AI review, and failure-demand fixes consume capacity after launch. **C46 → U15** connects the ability to sell releases to Goldratt's Throughput, revenue from sales minus truly variable costs. On-time account adoption and use by customers who requested the capability provide observable evidence of customer value. Bringing those signals to prioritization helps pace releases to the capacity of product, go-to-market, and customers. See the [Current Reality Tree](../../index.html) and the [Guide](../../GUIDE.html).
