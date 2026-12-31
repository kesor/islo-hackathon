# Constraint Buffer Fever Chart

The review queue is a buffer in front of the first human action. This tool compares that queue with the trailing merge rate, so teams can pace release of new work at the constraint. It reports aggregate counts only; it never ranks work or people. The policy is a decision aid, not an automatic freeze.

## Run

Requires Node.js, no packages. Open `index.html` directly in a browser and select a JSONL export, or run:

```sh
node tools/constraint-buffer-fever/cli.mjs --demo
node tools/constraint-buffer-fever/bin/fever.mjs --events events.jsonl --as-of 2026-01-29T00:00:00Z --window-days 28 --target-buffer-days 3 --customer-threshold 0.3 --format json
node tools/constraint-buffer-fever/bin/fever.mjs --events events.jsonl --as-of 2026-01-29 --format html --out fever.html
node --test tools/constraint-buffer-fever/test.mjs
```

`--json` selects JSON, `--help` prints options, and `--demo` uses the included green fixture. `--out` writes instead of printing. Invalid arguments, files or data exit 2. HTML output embeds the input and options; keep the resulting file within the appropriate trust boundary. The browser displays UTC date and time; arrows move by one day. Its example uses the default policy; a CLI-generated HTML report retains the supplied policy.

## Data contract

One JSON object per PR, derived automatically from a gh/glab PR and review timeline export. Use `id`, UTC ISO `opened_at`, `review_requested_at`, `first_human_action_at`, `merged_at`, and boolean `closes_outcome`; timestamps after opening may be null. `area` is optional and ignored. Determine first human action from non-author human review/comment events, excluding bots, and derive `closes_outcome` from the platform's closing references to tracker/outcome issues. This normalized input is an integration contract: the tool does not itself fetch platform timelines or infer whether a linked issue represents a customer outcome. Include complete history for the selected windows and current open work; missing events distort the result. No author, reviewer, login or other extra fields are read or emitted. This format needs no additional manual filing.

As-of timestamps are inclusive; date-only means midnight UTC. A PR is open after opening and before merge, and queued after review request until first human action or merge. Unmerged closed PRs are not represented in this schema and must be excluded upstream. Merges in `(as_of - window_days, as_of]` determine the daily rate and linked share. Queue / rate gives buffer days. Penetration is buffer / target: below 0.5 is starve, above 2 is flood, and boundaries are green. In starve, release up to the whole-item deficit to the target queue (`floor(target * rate - queue)`); in flood, freeze `ceil(0.25 * open_items)` with no item ranking. With zero merges, buffer and penetration are null: a nonempty queue is flood (`no_throughput`); an empty queue is `empty`. Linked share is null without merges; its signal is true only when share strictly exceeds the threshold. Weekly points are overlapping trailing windows, not independent weekly totals.

## Why this matters

R20 and R21 describe uncontrolled starts and constraint pacing; E40 is excess PR inventory, while U2 and U5 capture the batching spiral as review waits grow. Drum-Buffer-Rope uses the review station as the drum and the queue as its buffer: release starts when starved, hold in green, and reduce WIP in flood. Linking merged work to outcome issues gives a customer-value proxy alongside flow rather than treating PR volume as throughput. A link does not prove a customer outcome or revenue, and absence of links may reflect incomplete integration.
