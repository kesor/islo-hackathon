# Batch-Spiral Probe

Does a longer queue wait on one pull request predict a larger next PR from the same author? Batch-Spiral Probe estimates the pooled association, checks for a separate upper size regime, measures scope added during review, and proposes a drum-buffer-rope release policy when the spiral is supported.

## Run it

Use Node.js 20 or later. Installation and npm dependencies are unnecessary.

```sh
node tools/batch-spiral-probe/cli.mjs --demo
node tools/batch-spiral-probe/cli.mjs --help
node --test tools/batch-spiral-probe/test.mjs
```

```sh
node tools/batch-spiral-probe/cli.mjs \
  --prs prs.json --changelog CHANGELOG.md --agent-pattern '\[bot\]$' \
  --min-pairs 30 --bootstrap 1000 --seed 42 --json --out report.json
```

Choose `--format md` for Markdown, `--format json` or `--json` for JSON, and `--format html` for a standalone dashboard with the report embedded. Open [index.html](index.html) directly for the bundled sample. Use **Open report** or drop the exported JSON onto the page to load another result. Keys **1–5** focus the analysis panels, and **?** opens help. The file runs offline.

The CLI exits **2** for `spiral_confirmed`, **0** for `no_spiral` or `inconclusive`, and **1** for an input or output error. It writes the report before exiting with 2. A successful `--demo` exits 0 so the example can run as a smoke test.

## Inputs

Pass a JSON array of PRs or an object with a `prs` array. Use one repository and a consistent observation window. Include all PRs in that window, including PRs without review or size data, so missing rows cannot silently change which PR preceded which. Dates are ISO 8601 with time zones. Monthly series group PRs by UTC creation month.

| Signal | GitHub export fields |
| --- | --- |
| PR identity and chronology | `number`, `created_at`, `user.login`, and optional `merged_at` and `closed_at` |
| Review start | Earliest valid `review_requested` or `ready_for_review` timeline event, or explicit `review_requested_at` or `ready_at` |
| First review action | Submitted human review or review comment in `reviews` or `timeline`, or an already-qualified `first_non_author_review_at` timestamp |
| Diff size | `additions` plus `deletions`; `changed_files` is accepted as metadata |
| Paths at review request | Optional `original_paths` snapshot or full pre-request commit path history |
| Scope after the request | `commits` with `sha`, commit time, and `paths` or GitHub commit `files` |

REST event fields and corresponding GraphQL camelCase fields are supported. The fixtures show the standalone JSON shape. Existing exports can be used directly. The optional example below collects timeline, diff and commit data from GitHub using the authenticated `gh` CLI and Node. Set `repo` to the repository to analyze.

```sh
repo=OWNER/REPOSITORY node --input-type=module > prs.json <<'JS'
import { execFileSync } from 'node:child_process';

const api = (...args) => JSON.parse(execFileSync('gh', ['api', ...args], {
  encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
}));
const pages = path => api('--paginate', '--slurp', path);
const root = 'repos/' + process.env.repo;
const summaries = pages(root + '/pulls?state=all&per_page=100').flat();
const records = summaries.map(({ number }) => {
  const pr = api(root + '/pulls/' + number);
  const timeline = pages(root + '/issues/' + number + '/timeline?per_page=100').flat();
  const history = pages(root + '/pulls/' + number + '/commits?per_page=100').flat();
  // GitHub caps the PR commits endpoint at 250. Use a fuller Git export for those PRs.
  const commits = history.length < 250 ? history.map(({ sha }) => {
    const parts = pages(root + '/commits/' + sha + '?per_page=100');
    const files = parts.flatMap(part => part.files ?? []);
    return {
      sha, timestamp: parts[0].commit.committer.date,
      paths: files.length < 3000 ? files.flatMap(file => [file.filename, file.previous_filename].filter(Boolean)) : null
    };
  }) : [];
  return { ...pr, timeline, commits };
});
console.log(JSON.stringify(records));
JS
```

Use the optional `--git-log` to fill missing line counts or linked commit paths. The CLI matches merge SHAs, conventional squash subjects ending in `(#123)`, merge subjects beginning with `Merge pull request #123`, or the PR's explicit commit SHAs. Summed per-commit numstat counts measure churn and can exceed the final net PR diff.

```sh
git log --format='commit %H%nDate: %aI%nSubject: %s' --diff-merges=first-parent --numstat > numstat.txt
```

For `--changelog`, supply dated Markdown release headings such as `## [1.4.0] - 2026-06-12` and top-level entries. Unreleased entries and sections such as Internal, CI, and Dependencies are skipped. Release JSON accepts an array (or `releases`/`months` array) containing records with `month`, `date`, or `published_at` and a `count`, an `entries` array, or a Markdown `body`. Drafts, prereleases, and entries explicitly tagged `customer_facing: false` are excluded. GitHub Releases JSON can be used when it contains customer-facing release notes. Months between the first and last dated records with no entries count as zero. Supply complete calendar months to compare release and PR volumes reliably.

## How to read the results

- **Elasticity and inference.** T1 is elapsed clock time from the first recorded review request or ready event to the first eligible non-author human review action. Pair each PR with the immediately preceding PR from that author. The preceding review must have occurred by the next PR's creation, so still-waiting or unobserved prior PRs exclude the pair and may underrepresent the longest waits. Zero waits use a one-minute floor for logarithms. Zero-size PRs cannot be log outcomes. Demean natural log size and log wait within each contributor, then fit one pooled slope. For small changes, 0.35 means 10% more prior wait corresponds to about 3.5% more next-PR size. The seeded percentile bootstrap resamples whole contributor clusters, retaining the serial dependence of pairs. A positive lower 95% limit yields `spiral_confirmed`. When the lower limit is nonpositive and the upper limit is at most 0.10, the report returns `no_spiral`. All other cases, including insufficient pairs, are `inconclusive`. Fixed effects control for stable differences within the sample. Time-varying workload, work mix, and staffing can still explain the relationship.
- **Size regimes.** A two-lognormal mixture is fit on positive PR sizes and compared with a single lognormal by BIC. The `agent_tail` diagnosis requires a supported, separated minority component with a mean of 180–300 lines and a 5–40% share. This pattern matches the reported upper-size regime without identifying its origin. `--agent-pattern` only adds an optional aggregate tagging statistic within the fitted tail. It does not select PRs or change the model. `both` means there is also a confirmed wait–size association.
- **Scope creep.** A PR counts once if a commit strictly after the review request touches any top-level path absent from the original scope. A snapshot is preferable. With complete commit metadata, the union of paths touched on or before the request approximates original scope and can include paths later reverted. The denominator includes PRs with sufficient timestamp and path evidence. The final PR file list alone cannot establish original scope.
- **Release targets.** The earliest month with sufficient positive size data and paired T1 evidence is the baseline. For a confirmed spiral, the ceiling is the smaller of the baseline 75th percentile and 110% of its median, rounded down. The fitted elasticity and the baseline's geometric mean prior wait set a target for keeping predicted next-PR size near the baseline median. The target is capped at the observed median wait. Projected lead-time days are median queue hours saved divided by 24, per PR. The release band on the scatter uses pooled log centers to show the absolute targets in centered coordinates.
- **Overproduction.** The flag compares averages over the first and last up to three disjoint, reportable PR months. It fires when monthly median size and PR volume rise while covered customer-facing entries stay flat or decline. The changelog is a throughput proxy. Revenue, adoption and defect or rework demand require other outcome signals.

Login keys are normalized and represented by keyed hashes local to each analysis run. They are used for pairing, fixed effects, cluster resampling, and suppression. Input logins, hashes, paths, PR identifiers and per-person metrics are absent from the JSON, Markdown, and HTML reports. Each released PR aggregate, histogram bin, or scatter bin needs contributions from at least five authors. An unavailable aggregate is represented by `null` or an empty series.

## CRT and customer value

**U1 / U1a → U5 → U2** is the review-wait hypothesis. A longer wait for first review may encourage larger next batches. Larger changes add reviewer setup and context reconstruction (**E7, E8**) and increase defect risk (**E11**). The separate size regime tests the plausibility of the parallel **C2 → U2** agent-output explanation. [CRT research, branch 2](../../research/branches.md#2-what-drives-pr-size)

Unpaced starts and local output incentives (**R20, R21**) can create work faster than review can absorb it. The drum is first-review capacity, the T1 target defines the buffer, and the new-PR ceiling constrains release into the queue. When PR size and volume rise alongside flat customer-facing release entries (**E40, U15**), the queue can grow while customer value stands still. The probe estimates review days that could return to customer-facing work and makes it possible to verify the outcome against actual releases. [Future Reality Tree candidates](../../research/frt-candidates.md) · [Throughput vs. PRs](../../research/notes-throughput-vs-prs.md)

## Fixtures

| Fixture | Expected result |
| --- | --- |
| `spiral.json` | 400 PRs and a planted elasticity around 0.35. Confirms the spiral and flags overproduction with the sample changelog. |
| `agent-tail.json` | Stable median and a minority size regime near 240 lines. Diagnoses an agent-like tail. |
| `healthy.json` | Short T1, flat size and scope creep under 5%. Reports no spiral and neither diagnosis. |
| `CHANGELOG.sample.md` | Two customer-facing entries per month across the sample window. |
