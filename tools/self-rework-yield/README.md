# Self-Rework Yield

This tool estimates how much self-rework enters the review window. E15 (incomplete review kits) creates U13 (review iterations); each iteration consumes scarce review capacity through context rebuilding (E7, E8), contributing to queue wait U1. Teams can use the aggregate signal to explore whether letting work settle before requesting review protects that capacity. It does not score people or establish why a change happened.

Declared issue links split the results into customer-linked and other PRs, allowing teams to compare reviewer-visible rework near customer demand with other work. A link is a proxy for declared demand, not proof of delivered customer value or failure demand. Use this alongside actual customer outcomes.

## Run

Requires Node.js 18 or later; no packages or network. Open `index.html` directly for a local interactive report; choose a timeline JSON file or the example. The file remains in the browser.

```sh
node tools/self-rework-yield/cli.mjs --demo
node tools/self-rework-yield/cli.mjs --help
node tools/self-rework-yield/cli.mjs analyze --pr-timeline timeline.json --format json
node tools/self-rework-yield/cli.mjs analyze --pr-timeline timeline.json --format html --window 30 --out report.html
node --test tools/self-rework-yield/test.mjs
```

`--json` is an alias for JSON output, including with `--demo`. `--format` defaults to JSON; `--out` writes a report rather than stdout. Invalid input and options exit 2 with a JSON path and approximate source line. HTML reports contain only aggregated results and PR/repository identifiers, not the raw timeline.

## Input

Supply a JSON object with a `prs` array, built automatically from existing forge events, issue links, and per-commit `git log -p` exports. The fixtures show the complete format. Each PR requires:

- `id`: string or number; `repository`: nonempty string.
- `issue_links`: array of declared issue link strings, empty if none.
- `review_events`: array of `{ "type": "review_requested", "timestamp": "2026-01-02T00:00:00Z" }` objects. Other event types, including `changes_requested`, are accepted but do not move the first request boundary.
- `commits`: array of `{ "timestamp": "2026-01-01T00:00:00Z", "patch": "diff --git ..." }` objects. `patch` is the complete text of the commit's unified git diff, including `---`, `+++`, and hunk headers and context. Generate patches against each commit's first parent, in the same linear PR history. Include all PR commits even when selecting a window. Empty patches are valid. Binary patches and renames are rejected; use a complete linear text-only history. Quoted or otherwise ambiguous git paths are not supported. Input fields such as author, login, and email are ignored during parsing and never included in results.

Timestamps must be parseable date strings, preferably ISO 8601 with timezone. Commits are ordered by timestamp (input order breaks ties). The earliest `review_requested` timestamp is the boundary; commits at that time are post-request. With no request, all commits are pre-request and reviewed commits are zero. This is a time-window proxy: it does not prove a reviewer actually saw a commit or that a change request caused rework.

## Measures

The analyzer tracks the line positions introduced in earlier patches of the same PR, including shifts from insertions and deletions. A commit is a self-rework commit if it removes at least one tracked line. Editing only base lines is not self-rework. `pre_request` and `post_request` count such commits before and at/after the first request. `reviewed_commits` counts all commits at/after that request; `yield_at_review` is `1 - post_request / reviewed_commits`, or 1 if the denominator is zero. A rework commit can include other changes; no attempt is made to infer intent or line similarity.

The repo summary reports post-request rework commits, their share of reviewed commits, the share of PRs with declared issue links, and separate linked/other counts and shares. With `--window N`, only commits and events at or after the latest input timestamp minus N days are counted or used to select PRs; older commits still establish line provenance and older review requests still define the boundary. This data-relative window makes repeat runs reproducible. The window is inclusive. Missing review events, incomplete histories, reordered commits, rebases, merges, and timestamp ties can limit accuracy; input must represent a consistent linear history.
