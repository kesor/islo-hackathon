# Queue discipline inversions

Measure whether an area's first-touch queue serves older waiting PRs first. This is a queue policy signal, not a measure of individuals. In the CRT, unowned queues (R2) contribute to review starvation (U1a), review delays and congestion (E2/E3), and misattribution to people (U14). First touch does not measure review iteration time (U1b). Subordinating work release and review service to the constraint can protect customer-value flow; priority classes expose whether value work is bypassed for expedited or failure demand. The data does not establish customer linkage or the cause of any delay.

## Run

Requires Node.js (standard library only):

```sh
node tools/queue-discipline-inversions/cli.mjs --demo
node tools/queue-discipline-inversions/src/cli.mjs prs.json --min-pairs 5 --breach-rate 0.2 --json
node --test tools/queue-discipline-inversions/test.mjs
```

Use `--help` for syntax. A produced report exits 0; invalid arguments or input exit 2. Open `index.html` locally to load a JSON file or the sample, adjust thresholds, and view the same area report without network access. Generate input from existing PR and review events; no manual review form is required. First touch must be the first non-author human action, determined upstream.

Input is `{ "prs": [{ "id": 1, "area": "payments", "opened_at": "2026-01-01T00:00:00Z", "first_touch_at": "2026-01-01T03:00:00Z", "priority": "value" }] }`. Times require ISO timestamps with seconds and a timezone; `first_touch_at` may be null. Priority is `expedite`, `failure`, or `value`. Supply no author, login, assignee, or reviewer fields. Extra fields are ignored and output contains aggregate area data only. Area labels should not contain names.

## Rules and interpretation

Within an area, each pair of touched PRs with distinct opening times is comparable if the younger opened no later than the older's first touch. Simultaneous openings have no established order; simultaneous touches are not inversions. Open PRs count as waiting but never enter a pair. An inversion occurs when the younger is touched earlier. An inversion is justified only when the younger has strictly higher priority: expedite > failure > value. This is a policy assumption, not evidence that the specific work warranted priority.

For each unjustified inversion, head-of-line hours are the older first-touch time minus the younger first-touch time; justified inversions add zero. The sum is **pairwise exposure**, potentially counting overlapping time multiple times. It is not a causal estimate of recoverable hours: parallel review, capacity, and other legitimate reasons are not observed. The unjustified rate is unjustified inversions divided by comparable pairs (zero when there are none). Fewer than `minPairs` yields `insufficient-data`; otherwise a rate strictly above `breachRate` yields `discipline-breach`, and all other rates yield `order-holds`. Defaults are 5 and 0.2. Small samples and missing or incorrect priority classifications can change conclusions.
