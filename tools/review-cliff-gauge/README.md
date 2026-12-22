# Review Cliff Gauge

Review Cliff Gauge models how quickly a shared review queue slows as demand approaches effective capacity. It compares the modeled wait with observed first-review delay, calculates a sustainable release pace for a wait SLO, and estimates the customer queue time that different changes could free up.

## Run

Use Node 20 or later. The CLI, model, and tests use the standard library. Open [index.html](index.html) from disk for the offline dashboard. Choose a sample, paste timeline JSON, or import it with the file chooser or by dropping the file on the page. The sliders compare splitting large PRs, reducing repeat reviews, and adding effective review capacity.

```sh
node tools/review-cliff-gauge/cli.mjs --demo
node tools/review-cliff-gauge/cli.mjs --demo --json
node --test tools/review-cliff-gauge/test.mjs
```

Export from GitHub with an authenticated `gh`, or from GitLab with `glab`.

```sh
tools/review-cliff-gauge/scripts/export-timelines.sh github OWNER/REPO 2026-10-01 > timelines.json
tools/review-cliff-gauge/scripts/export-timelines.sh gitlab GROUP/PROJECT 2026-10-01 > timelines.json
node tools/review-cliff-gauge/cli.mjs timelines.json --window 2026-10-01..2026-12-22 \
  --working-hours 'Mon-Fri 09:00-18:00 UTC' --slo-hours 4 --changelog CHANGELOG.md \
  --format json --html review-queue.html
```

The exporter paginates repository and PR/MR activity. Its optional start date filters by PR/MR update time and preserves the full timeline for each included item. GitHub uses issue timeline events, review submissions, and inline comments. GitLab uses state events, discussion notes, closing issues, and the diff supplied by the API. GitLab derives review requests, approvals, and draft transitions from English system notes. If a PR/MR is non-draft and the export has no review request or draft transition, the exporter uses opening time as the observed ready-for-review proxy. Imported timelines can omit that proxy when opening time is unsuitable.

`--help` lists all options. Pass `-` as the input path to read stdin. `--format` accepts `json`, `md`, and `csv`. `--html` embeds an interactive report for the supplied dataset. The default calendar is Monday through Friday, 09:00–18:00 UTC. Custom calendars accept a weekday range or comma-separated day names followed by one daily working interval in UTC. Without `--window`, the dates of the first and last supplied events or PR openings set the inclusive window. CLI exit `1` indicates an exact `--fail-on on-cliff` or `--fail-on at-knee` match, and `2` indicates an input or option error.

Optional merge-time fallback for archival exports:

```sh
git log --format='%cI%x09%s' > merge-log.tsv
node tools/review-cliff-gauge/cli.mjs timelines.json --git-log merge-log.tsv
```

The fallback recognizes merge subjects with `Merge pull request #N`, `Merge merge request !N`, or a trailing `(#N)` or `(!N)`.

## Timeline format

Supply a JSON array of PRs/MRs with stable positive integer `number` values, UTC or offset ISO 8601 dates, `labels`, `additions`, `deletions`, `body`, and an opaque `author_hash`. Each `events` entry has `type`, `at`, and `actor_hash` when known. Recognized events include `review_requested`, `ready_for_review`, `commented`, `reviewed`, `approved`, `changes_requested`, `converted_to_draft`, `reopened`, `merged`, and `closed`. Supply `is_bot` or `actor_type` for bot actions when available. PRs with no observed opportunity to enter review are excluded from arrivals.

`linked_issues` can carry `{ "number": 123, "labels": ["customer"] }` on a PR. Qualified closing references can include `project` on the issue metadata. The equivalent top-level format is `{ "pull_requests": [...], "issues": [...] }`. An exporter can mark issues resolved by the PR/MR with `closes: true`. Changelog references such as `#123`, `!123`, and PR/MR links also identify customer-linked work. `--customer-ref-regex` matches PR titles and bodies. Labels like `customer`, `support`, and `feature-request` identify value demand. Bug, revert, hotfix, regression labels, and conventional fix/revert/hotfix titles take priority and count as failure demand. Unclassified queue hours remain visible.

The exporter salts and hashes actor IDs, and each analysis independently salts and hashes actors on read with SHA-256. The salt is temporary. The model uses actor equality to exclude self-review and estimate pooled service and availability. Reports include aggregate metrics and scenario estimates without raw text, actor identities, or actor hashes. The browser processes imported files locally.

## How the calculations work

- **Arrivals and service.** The first request or ready event starts a PR’s T1 clock. Requests while it waits share one queue entry. A new request after a human response opens a repeat round. A completion, draft transition, or window boundary ends an unanswered wait. T2 runs from first human action to first approval. Within a round, a reviewer’s events on the PR form sessions separated by gaps over 30 elapsed minutes. Each session contributes at least 10 minutes, and service per round sums the session times. Working-time interarrival gaps and sampled round service times supply the squared coefficients of variation, `Ca²` and `Cs²`.
- **Capacity and wait.** Capacity `c` is the number of distinct reviewer-hour buckets with a human review action, divided by working hours in the window. Each reviewer contributes at most one unit per bucket across all PRs. Fractional buckets count for their scheduled fraction. This activity proxy estimates effective concurrent availability, while event sessions approximate effort. Parallel work and off-platform review can affect both estimates. Utilization is `ρ = λ × E[S] / c`. Allen–Cunneen estimates mean wait as `ErlangC(c, ρ) × E[S] / (c × (1 − ρ)) × (Ca² + Cs²) / 2`. The Erlang C term interpolates adjacent integer server counts at the same utilization for a fractional pool. For `c < 1` its single-server probability is used with the fractional service rate. The formula reduces to Kingman at `c = 1`.
- **Fit and cliff.** The model mean is compared with the observed first-round T1 median and reports the p85 alongside it. A T1/model ratio outside 0.65–1.35 yields `model-misfit`. The underlying utilization verdict stays available. The knee begins where `dWq/dρ > 3 × E[S]`. At 90% utilization the structural verdict is `on-cliff`. At or above 100% the model has no finite steady-state wait. Its JSON uses `null` and `state: "unstable"`. A thin or unanswered sample can yield `insufficient-data`; check the service sample and arrival counts when interpreting fit.
- **Rope and overproduction.** The solver finds the highest review-round rate that meets the target mean wait while keeping measured service, variability, and capacity fixed. The default target is four working hours. The observed mix of first starts and repeat rounds converts the limit to sustainable first starts per week. First starts above that rate are excess starts. The target is operational and can be adjusted to match the team’s service expectations. [Sadowski et al., Modern Code Review at Google (2018)](../../research/text/sadowski-2018-modern-code-review.txt)
- **Little’s Law.** `L = λ × Wq` predicts waiting round WIP. Observed WIP integrates each wait interval clipped to the analysis window, including carry-in and unfinished waits. `λ ×` observed mean round wait is a second cross-check using completed waits. A mismatch can arise from censoring, window boundaries, or an unstable queue.
- **Levers and customer-days.** Splitting PRs above 240 lines produces `ceil(lines / threshold)` pieces with an equal share of observed service and a 10-minute floor per piece. The mixture weights each piece separately and increases modeled arrivals by the piece multiplier. Cutting re-reviews removes a share of observed repeat arrivals. Added capacity changes `c`. Each scenario varies one lever, holding other baseline inputs fixed. Projected customer-days saved applies the scenario’s relative wait reduction to measured customer queue days. A day is one configured shift, and the ledger sums completed first waits. These projections assume the same routing and traffic mix, independent split pieces, and a finite baseline and scenario. They estimate a reduction in review delay on customer-linked work. Customer uptake, release timing, and revenue require their own measures.

## Current Reality Tree and customer value

| CRT links | What the gauge makes visible |
| --- | --- |
| U1a, E2, E3, R2, U14 | First-action wait, elevated utilization, and a shared queue-level release rate put the focus on review policy and availability. |
| U1b, U2, U5 | T2 and repeat rounds show iteration after first action. The size scenario estimates what smaller batches do to service variability and queue wait. |
| C26 | A large observed/model gap gives the team a reason to inspect how review requests enter the visible queue, including direct-message routing. |
| E40 | Starts above the sustainable rate add review inventory. The rope ties new starts to the capacity of the review constraint. |
| C19 | Customer-linked work gets a separate wait ledger. Failure-demand hours show avoidable rework competing for review capacity. |

If review is the constraint, the Theory of Constraints uses its capacity as the drum and the sustainable arrivals as the rope. Reducing review time on a customer-linked PR can bring delivery and validation forward. Verify the resulting change in lead time at release and customer validation, where the organization can connect flow to realized value. [Software Factory Guide, §6–7](../../GUIDE.html)

After changing `lib.mjs` or the sample fixtures, run `node tools/review-cliff-gauge/scripts/embed-dashboard.mjs` from the repository root. The test suite checks that the embedded model stays synchronized with the CLI.
