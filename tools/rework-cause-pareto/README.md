# Rework Cause Pareto

Find recorded causes of non-landing starts that consume review attention. E15 (incomplete review input) drives U13 (review iterations); E7 and E8 describe the cognitive cost of rebuilding context. Goldratt's first two focusing steps suggest identifying the dominant recorded cause and exploiting the review constraint by preventing that rework. Landings are shown alongside failure-demand starts: a landing is only a throughput proxy, so connect it to a customer request or outcome before calling it customer value. This tool does not measure individuals or recommend adding review capacity.

## Run

Node 18 or newer; no dependencies. From the repository root:

```sh
node tools/rework-cause-pareto/cli.mjs --demo
node tools/rework-cause-pareto/bin/rework-cause-pareto.mjs --items tracker.jsonl --causes causes.json --from 2026-01-01 --to 2026-01-31 --format json > report.json
node --test tools/rework-cause-pareto/test.mjs
```

Open `ui/index.html` (or `index.html`) directly and load the generated JSON report; the viewer also includes an example. `--format md|html` renders a text report; `--html path` additionally writes an HTML report. `--top N` limits displayed cause rows but not the leading-cause projection or denominator. `--strict` returns status 2 if more than 20% of non-landing starts are unclassified; invalid inputs return 1. `--help` lists options. JSON is the default; `--json` explicitly selects it.

## Data and interpretation

Each JSONL line is an item with `item_id`, `owner_area`, `starts` (objects with `started_at`, `outcome`), `reviews` (objects with `at`, `verdict`, `reason_text`, optional nonnegative `review_duration_s`) and `landed_at` (timestamp or null). Other fields, including person fields, are ignored. Use team or product area names, not people, for `owner_area`. The catalog is `{ "version": 1, "causes": [{ "code": "...", "pattern": "...", "description": "..." }] }`; patterns are case-insensitive JavaScript regular expressions, and the first catalog rule matching any associated review wins. No review text is emitted. A start without a matching review is unclassified.

The window includes the entire UTC `--to` day for date-only inputs; timestamps use an exclusive upper bound. Starts are counted by start time, landings by landing time, so a window can include starts and landings of different items. Starts after landing are excluded. Outcomes `landed` and `merged` are landing starts; all other nonempty outcomes count as non-landing starts. A review belongs to the most recent start from that start inclusive to the next start or landing exclusive, even if the review falls outside the reporting window. Multiple reviews contribute their recorded duration, including reviews with zero or missing durations; missing durations are treated as zero, so reported hours are a lower bound. Counts and recorded hours are attributed once per non-landing start. First-start yield is the fraction of window landings whose earliest recorded start has a landing outcome. Shares and ratios are rounded to two decimal places. The two halves warning compares the most frequent cause in each half, including unclassified; ties use alphabetical order.

The relief projection removes every start attributed to the largest cause and its recorded review time, holding landings constant. This is a scenario, not evidence that the cause is removable or that all recorded time will be recovered. Review durations are optional, classification depends on source text and rule order, and incomplete histories can distort both yield and attribution. Validate the leading cause with the team and check customer outcomes before acting.
