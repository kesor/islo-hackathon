# Mechanical Comment Share

Review attention is a constraint (U1). Repeated style and formatting comments (E10, U10) may indicate failure demand that consumes that capacity. C20/C21 suggest codifying recurring corrections into checks to prevent propagation; this report compares mechanical categories with coarse evidence of configured checks. Teams can redirect recovered attention toward customer-linked design and correctness work. Measure resulting throughput using cleared customer-linked PRs and actual customer outcomes, never comment counts or individuals.

## Use

Requires Node.js 18 or later, with no dependencies or network access.

```sh
node tools/mechanical-comment-share/cli.mjs --demo
node tools/mechanical-comment-share/cli.mjs --demo --format html --out report.html
node tools/mechanical-comment-share/cli.mjs --comments comments.json --prs prs.json --config . --lexicon tools/mechanical-comment-share/fixtures/lexicon.json --codified-on 2026-11-15 --window-days 90 --min-n 5 --format json --out report.json
node --test tools/mechanical-comment-share/test.mjs
```

Open `index.html` directly and select a JSON report, or open a generated HTML report directly. Files stay local. `--demo` uses the included 60 comments and 14 PRs; `--json` selects JSON. Formats are JSON (default), Markdown and HTML. Exit codes: 0 success, 2 arguments or unreadable input, 3 malformed JSON or schema violation. Schema errors report only the first array index, never identifiers.

Comments are a JSON array of objects with `id`, `pr_iid`, `created_at`, `author_is_bot`, `body`, `path` (string or null) and `thread_id`. PRs are an array with `iid`, `merged_at` (date or null), `body` and string-array `labels`. Export existing data; no manual categorization is required. PR IDs must match, and PR IDs must be unique. Tracker references such as `#123`, `ABC-123`, or `issues/123` in PR bodies or labels mark a PR as linked; references within linked issue bodies are not available in this input schema. This heuristic does not establish customer value.

The window ends at the latest comment timestamp, includes that timestamp and excludes the boundary exactly `window-days` earlier. Before/after uses the supplied date in UTC, with that date in the after group. Merged PR counts include only PRs with a selected comment and a merge timestamp in the window. Categories use the first matching expression in the versioned lexicon; bot classification takes priority. The 100 labelled examples in `fixtures/precision-100.json` are synthetic smoke examples, not an independent estimate of real-world precision. Validate the lexicon against representative, independently labelled review comments before operational decisions.

Only known configuration filenames in the supplied directory are read. Configuration presence is a coarse indication, not proof a specific rule is enabled, runs on the changed file, or covers a comment. Bot comments are treated as uncovered. Uncovered means a candidate for investigation, not necessarily automatable. `min-n` suppresses category names and individual counts below the threshold in the category table and monthly trend; aggregate totals and splits remain visible and are not a formal privacy guarantee. No names, bodies, paths, or per-reviewer views are emitted. Comments are a proxy for attention, not time. Before/after is observational and cannot establish causality.
