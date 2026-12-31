# Kit Retrofit Clock

Measure whether the intent, blast radius, and verification were present when review was first requested. In the Theory of Constraints, review is the constraint: incomplete kits (E15) create review rework (U13), forcing reviewers to rebuild context (E7/E8) and potentially increasing defect escape (E11). Arrival-complete yield shows how well upstream work protects scarce review capacity; it is not a measure of reviewer speed or individual performance. Demand classes help distinguish customer-linked work from failure demand, but do not themselves prove customer outcomes.

## Run

Requires Node.js 18 or newer; no dependencies or network access. Provide an externally exported JSON array of merge-request timeline records (see `fixtures/events.json`). No extra forms are needed.

```sh
node tools/kit-retrofit-clock/cli.mjs --demo
node tools/kit-retrofit-clock/bin/kit-retrofit-clock.mjs --events events.json --config tools/kit-retrofit-clock/fixtures/config.json --format json --html report.html
node --test tools/kit-retrofit-clock/test.mjs
```

`--json` is shorthand for `--format json`; `--sections Intent,Verification` changes the required headings; `--window-days N` limits requests to the N days ending at the latest recorded request. `--help` lists options. The self-contained `index.html` opens directly in a browser and accepts events and an optional config file. A generated report embeds the same aggregated JSON; load the events file to inspect revision timing. Only timestamps and completeness are shown in the timeline, not revision bodies or people.

Each event requires `iid`, `opened_at`, `first_review_request_at`, `labels`, `title`, `body_revisions`, `commits`, and `review_rounds`. Each revision requires `at` and `body`, each commit `sha` and `at`, and each round `at` and `state`. Timestamps are UTC ISO strings, or null where unknown. A null request means no request; a missing required field is an error. Other missing timestamps make requested records unknown. Extra fields, including people, are ignored. Events are snapshots, so an empty revision history is treated as incomplete. The latest body at or before request determines arrival completeness. Markdown headings or standalone section names begin sections; fenced code is ignored, and empty or placeholder-only content does not count.

Config maps `customer-linked value` and `failure-demand` to objects with `labels` and `title` regex strings or arrays, matched case-insensitively. Failure demand takes precedence when both match; unmatched records are unclassified. See the example config; no classification rules are assumed by default.

Yield is complete-on-arrival divided by known requested records; unknown and not-requested records are excluded and unknown counts are visible. Retrofitted lag is elapsed hours from request to the first complete revision. Percentiles use nearest rank. Rounds include all recorded round events at or after request and strictly before completion; for never-complete records they include all observed rounds after request. The window retains records with no request so their status remains visible. This is an observational estimate: missing or incomplete export history, timestamps, or ambiguous demand rules can change results.
