# Freeze Base Drift Exposure

Freeze Base Drift estimates how much default-branch activity touches frozen PR files and identifies shared files with active PRs. It supports a conversation about which work to pause, not a prediction of merge conflicts or a measure of people.

CCPM's stop-starting/start-finishing policy addresses unpaced starts (R20/R21) and excess PR inventory (E40). Ranking the least-ready quarter for a possible freeze can reduce batches (U2/U5) and pressure on review queues (U1), while visible collisions give the end-to-end queue an owner (C11). Customer links and failure labels show whether exposed frozen work relates to customer demand or rework. These are signals, not proof of customer value; the two categories can overlap.

## Use

Requires Node.js, with no packages to install.

```sh
node tools/freeze-base-drift/cli.mjs --demo
node tools/freeze-base-drift/cli.mjs --demo --json
node tools/freeze-base-drift/bin/freeze-base-drift.mjs --prs open.json --history history.json --format json --out report.json
node tools/freeze-base-drift/cli.mjs --prs open.json --repo /path/to/repo --format text
node --test tools/freeze-base-drift/test.mjs
```

Open `index.html` directly in a browser for the included example, or choose PR, history and optional config JSON files. The slider recomputes the report locally. No data leaves the browser. CLI formats are `json`, `text`, and a static `html` report. Exit codes: 0 success, 2 invalid input or missing base, 3 fewer than four non-draft PRs.

## Data and interpretation

PR input is an array of objects containing `number`, `is_draft`, `created_at`, `head_sha`, `base_sha`, `files` (objects with `path`, `added`, `deleted`), string `labels`, and `kit_fields` (`intent`, `verification`, `blast_radius`). Kit values count when true or a non-empty string. Optional `customer_link` and `body` are strings. The caller supplies the actual merge base as `base_sha`; the tool does not infer it. Dates are ISO strings. Only open PRs should be supplied.

History is an array ordered **newest first** on the default branch's first-parent chain. Each entry has `sha`, `committed_at`, string-array `files`, and string-array `labels`. Include each PR's base; commits after it are examined, and the base itself is excluded. Merge file lists must describe changes against the first parent. `--repo` reads the checked-out HEAD's first-parent history and first-parent diffs, including merge commits; it does not fetch, switch branches, or infer PR bases. Git commit labels are unavailable and exported as empty arrays. A base absent from that chain is an error.

Configuration is a JSON object. Defaults: `freeze_fraction: 0.25`, `freeze_weeks: 4`, `customer_link_pattern: "customer"` (case-insensitive JavaScript regex), `failure_labels: ["revert", "hotfix", "fix", "defect"]`, and `now: "2026-12-31T00:00:00Z"`. `now` is validated for reproducibility; the fixed `freeze_weeks` is the denominator, not an inferred freeze duration. The UI slider supports 10–50%; CLI fractions support 0–1.

PRs rank by more complete kit, non-draft, smaller total added plus deleted lines, then lower PR number. The last `floor(fraction × PR count)` are candidates. Every row shows distinct commits touching at least one PR file and the union of touched paths; collision pairs compare candidate files with active files. Totals sum drift across frozen PRs, so the same commit can contribute to multiple PRs and to both demand buckets. Labels match failure labels case-insensitively and exactly. Customer linkage matches the configured pattern against the link, body, and labels. Neither signal classifies unlabeled work automatically.

The example has 60 first-parent entries over roughly six weeks, 12 PRs and 3 drafts. With the default policy, PRs 10, 11, and 12 freeze. Their respective drift counts are 29, 15, and 29; customer-linked and failure-demand totals are 29 and 15, and there are 10 frozen/active pairs. This arithmetic independently checks the expected JSON fixture.
