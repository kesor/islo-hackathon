# Customer Value & Failure Demand Ledger

The ledger traces landed changes through Git release tags to customer requests, feature hypotheses, and validated outcomes. It also reports recorded CI, review, and AI spend. It uses existing Git history and exported issue or PR data, with no filing or individual scoring.

## Run it

Requires Node.js 20+ and Git for repository mode. Run from the repository root.

```sh
node tools/value-vs-failure-ledger/cli.mjs --demo
node tools/value-vs-failure-ledger/cli.mjs --git-repo . --ref main --tag-pattern 'v*' --json > ledger.json
node tools/value-vs-failure-ledger/cli.mjs --help
node --test tools/value-vs-failure-ledger/test.mjs
```

Open [index.html](./index.html) directly in a browser. It includes both demo scenarios and runs offline. **Open ledger JSON** accepts one or more files produced by `--json`. Select a scenario to see its releases and landings, and filter the landings by release or demand. Use Tab to move between controls, Enter or Space to select a scenario, and arrow keys in the native filters.

## Source data

- `--git-repo` reads the first-parent history of `--ref` (default `HEAD`). Use the integration branch for a merged-work report. A first-parent change represents one landing. The analyzer reads branch commit messages as evidence for their merge and combines landings that carry the same PR or MR reference into one row attributed to its first landing.
- Recognized PR references include GitHub merge subjects, squash subjects ending in `(#123)` or `(!123)`, GitLab’s generated merge note, and `Pull-Request` or `Merge-Request` trailers. Issue evidence can come from issue URLs and `#123` references in commit or PR bodies. Same-project URLs and local references resolve to the same key when the project is known.
- Release tags on the selected first-parent history serve as shipment evidence. A landing belongs to the next applicable tag in that history, including a tag on the landing itself. Tags on the same commit share a release bucket. Later landings appear as **Unreleased**. Narrow tag selection with `--tag-pattern 'v*'` or a release prefix such as `'production/*'`.
- `--as-of YYYY-MM-DD` selects the reporting date. Git mode defaults to the current UTC day. Demo mode defaults to the fixture date. Annotated tags use the tagger day and lightweight tags use the target commit day. A shallow checkout produces a partial-history flag. The report uses locally available refs, objects, and tags.
- `--metadata <file>` joins existing tracker exports offline. It accepts `issues` and `pullRequests` objects keyed by local reference or full issue/PR URL. Records can supply `title`, `body`, `labels` as strings or objects with a `name`, and an optional `observedAt` date. Set the top-level `project` to a value such as `github.com/example/payments` to override the project inferred from `origin`. Undated metadata is treated as available on the reporting date. Use dated snapshots for historical reporting.

For example, export existing GitHub issue and PR bodies and labels from a checkout with authenticated `gh`. Choose the export limit for the history you are reporting on.

```sh
gh issue list --state all --limit 1000 --json number,title,body,labels > issues.json
gh pr list --state merged --limit 1000 --json number,title,body,labels > pull-requests.json
node -e '
  const fs = require("node:fs");
  const keyed = path => Object.fromEntries(
    JSON.parse(fs.readFileSync(path, "utf8")).map(({ number, ...record }) => ["#" + number, record])
  );
  console.log(JSON.stringify({ issues: keyed("issues.json"), pullRequests: keyed("pull-requests.json") }));
' > metadata.json
node tools/value-vs-failure-ledger/cli.mjs --git-repo . --ref main --metadata metadata.json --json > ledger.json
```

## Classification and metrics

Each landing receives one classification. Failure evidence takes precedence when a landing mixes restoration and new work.

| Classification | Evidence |
| --- | --- |
| **Failure Demand** | A linked issue or PR label of `bug`, `defect`, `regression`, `incident`, or `failure-demand`. Also recognized are a Git revert, conventional `hotfix` or `revert` subjects, or an explicit `Regression-Of`, `Incident`, or `Demand: failure` trailer. |
| **Value Demand** | An existing `Customer-Request`, `Support-Ticket`, or `Hypothesis` reference. A linked issue with a `customer-request`, `feature-hypothesis`, or `value-demand` label, or a `Demand: value` trailer, uses that issue as the request key when it has no explicit request reference. |
| **Unlinked Inventory** | Landed work where the available evidence establishes neither category. A generic issue link or a conventional `fix:` subject alone is insufficient. |

- **Value-to-Failure ratio** divides Value Demand landings by Failure Demand landings. With zero Failure Demand it is undefined and exported as `null`.
- **Released customer requests** count distinct request keys on released Value Demand landings. **Shipped hypotheses** count distinct hypothesis keys separately. Each is credited to its first qualifying release in the available history.
- **Expired hypotheses** are open hypotheses as of a day after their deadline. `Hypothesis` supplies the stable key, `Hypothesis-Deadline` accepts `YYYY-MM-DD`, and `Hypothesis-Status` accepts `open`, `validated`, or `rejected`. Later observed evidence can update a deadline or status. The ledger can flag a hypothesis before shipment.
- **Validated outcomes** count distinct `Outcome-Ref` keys linked to released Value Demand. `Outcome-Status` accepts `pending`, `validated`, or `rejected`. Use the same key in later evidence to update an outcome. It stays attributed to the first qualifying release that carried the key, so the report describes release cohorts as observed at the reporting date.
- **Monetary Throughput** sums recorded `Sales-USD` minus `TVC-USD` (truly variable cost) for validated outcomes carrying both amounts on the latest observation. The report gives the number of outcomes with both amounts. Unknown amounts stay unknown.
- **Recorded cost** sums the available `CI-Cost-USD`, `Review-Cost-USD`, and `AI-Cost-USD` trailers from PR metadata or Git. The first available measurement per category and landing prevents a PR and its merge trailer from charging the same amount twice. Compare the observed USD subtotal and its coverage with Throughput. Include any genuinely sale-variable expense in upstream TVC accounting.
- Dollar fields accept nonnegative USD decimals with at most two fractional digits. A recorded zero contributes to coverage. Missing evidence is exported as `null`. Monetary Throughput itself can be negative when TVC exceeds sales.

Additional fields are recognized in the final trailer block of an existing commit, PR, or issue body. The following block illustrates a row emitted by source integrations.

```text
Closes: #31
Customer-Request: CRM-31
Hypothesis: export-usage
Hypothesis-Deadline: 2026-11-30
Hypothesis-Status: validated
Outcome-Ref: export-retention
Outcome-Status: validated
Sales-USD: 750
TVC-USD: 90
CI-Cost-USD: 4
Review-Cost-USD: 30
AI-Cost-USD: 6
```

## Current Reality Tree and Theory of Constraints

**C19** leaves the customer outcome invisible even when engineering can count every merge. Linking existing support, tracker, and outcome evidence gives a release-level answer to which requests shipped and which had observed results. The Value Demand and Failure Demand split follows John Seddon’s distinction between serving a need and restoring service after a defect. Both use shared delivery capacity.

**R13** and **R23** reward local output and encourage unpaced starts. The fixture deliberately gives the PR-inflation stream twice as many landings, with fewer released requests and validated outcomes. This makes the divergence behind **E40** and **E51** visible. Recorded CI, review, and AI spend exposes the operating cost of the same work (**E50**).

In Goldratt’s Theory of Constraints, Throughput (**U15**) is the rate the system generates money through sales. The ledger reports the observed sales contribution of release cohorts, using sales less truly variable cost. Customers answered and validated outcomes are separate signals for tracing that contribution back to shipped work. Use comparable reporting dates and cohorts when comparing scenarios. [CRT intervention and owner rationale](../../research/frt-candidates.md#count-the-customer-requests-answered-not-the-pull-requests-owner-20-december-2026) · [Throughput versus PR volume](../../research/notes-throughput-vs-prs.md)
