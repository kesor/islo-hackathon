# Tier Policy Shift Replay

Replay a proposed review tier policy over merged changes. A uniform approval gate (R1/R3/R6/R7) can overload the review constraint (E2) and invite rubber stamps (U6). This tool shows where policy changes move work and changed lines, and flags policy edits that grade themselves lower. It helps protect review capacity for higher-risk changes and customer value while making potential escapes (E14/E11) visible. Value demand and failure demand are reported separately; PR volume is not a customer outcome.

## Run

Node.js 18+; no installation or network needed.

```sh
node tools/tier-policy-shift-replay/cli.mjs --demo
node tools/tier-policy-shift-replay/src/cli.mjs --changes changes.jsonl --old old.json --new proposed.json --out report.json --html report.html --fail-on self-downgrade
node --test tools/tier-policy-shift-replay/test.mjs
```

Open `ui/index.html` (or `index.html`) directly and select a generated report, or open the self-contained HTML produced by `--html`. `--json` prints JSON even with `--out`; `--help` lists options. `--since` and `--until` are inclusive ISO timestamps. Exit 0 means no selected failure condition, 1 means invalid input or I/O error, and 2 means the selected condition was detected. `--fail-on auth-downgrade` detects file-level reductions on paths containing an `auth`, `authentication`, or `authorization` path component or filename stem. It is a naming heuristic, not a security review.

## Data and policy

Each JSONL line is a merged change with `id`, ISO `merged_at`, nonempty `files` (`path`, nonnegative integer `added` and `deleted`), `linked_issue_ids`, `demand_kind` (`value-demand` or `failure-demand`), `approval_groups` (group labels mapped to nonnegative counts), and boolean `policy_file_touched`. Extract these from existing change and issue artifacts; demand labels are supplied by the source pipeline, not inferred or verified here. Do not use personal labels for approval groups. Identifiers and paths should be repository artifacts, not person identifiers.

A policy has ordered `rules` with `glob` and `tier`, `default_tier`, `policy_path_globs`, and `low_tier_requires` (group minimum counts). Supported globs are `*` within a path segment, `**` across segments, and `?` for one non-slash character. First match wins per file; unmatched files use the required default (use `standard` as the fail-safe). A change takes its highest file tier; a low change missing any group minimum becomes standard. All its changed lines count at that change tier, not independently by file. A policy change is identified by its flag or either policy's path globs; self-downgrade compares its complete old and proposed change tiers. If no policy change is present, the verdict cannot assess the proposed policy's own PR. Include that change in the input and selected period to evaluate it. Auth downgrade flags individual matching paths even if another file keeps the overall change tier high.

Reports include SHA-256 hashes of exact input bytes, sorted changes, transition matrices, line totals and verdicts. They exclude author, reviewer, approver, issue and approval-group fields. Input `id` is retained as provided; ensure it is a change identifier rather than a person's name. These are retrospective estimates; they do not prove approval, customer outcomes, or actual reviewer effort.
