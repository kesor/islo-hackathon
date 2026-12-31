# Single-Route Review Wait

Measure first-touch queue wait by owning-pool routing options, without scoring people. U1a (wait for first human touch) is separated from U1b (review iteration); single-route fan-in can reveal the overloaded queue behind E2/E3 and R2, instead of blaming individuals (U14). A pool with high single-route wait is a drum candidate: consider changing ownership coverage or capacity; multi-route wait suggests an alternative eligible pool may absorb work. Ownership alone does not prove anyone is available or qualified, or that a routing change is safe.

## Run

Requires Node.js, no dependencies. From the repository root:

```sh
node tools/single-route-review-wait/cli.mjs --demo
node tools/single-route-review-wait/bin/srw.mjs --events events.json --codeowners CODEOWNERS --from 2026-01-01 --to 2026-01-31 --out report.json
node tools/single-route-review-wait/bin/srw.mjs --events events.json --codeowners CODEOWNERS --from 2026-01-01 --to 2026-01-31 --format html --out report.html
node --test tools/single-route-review-wait/test.mjs
```

`--json` is accepted; JSON is the default. Open `index.html` or `ui/index.html` locally and load or drop a report, or open the generated HTML. Tabs select pools; Enter pins details. Checkboxes filter the bars by demand. No data is sent over the network.

## Input and conventions

Events are a JSON array with the fields in `fixtures/small-two-pools.json`. Times must be parseable timestamps, pools must be team handles (`@org/team`), and IDs unique. Each PR includes `opened_at`, `merged_at` (null if open), `author_pool`, `changed_files`, `review_requests` (time and pool), `human_actions` (time, pool, actor_kind, action), and optional `request_id`. Extra identity fields are discarded. Set `is_author: true` on actions known to be by the author; without that flag the input must already omit author actions. Bot actions never end T1. Events may be exported from existing systems; no extra form is needed.

CODEOWNERS rules use last matching pattern per file, unioned across files. Team owners only. `*`, `**`, `?`, directory and anchored patterns are supported; unsupported bracket/negation/escape patterns and non-team owners are rejected rather than silently misclassified. A PR with one distinct owning pool is single-route, two or more multi-route, none unroutable. A partially unowned PR with at least one owner is counted by the union; inspect coverage separately. Requested pool receives the wait once, even if it is not an owner. Multi-route is potential absorbability, not evidence of available capacity.

The inclusive UTC date window selects PRs overlapping it for `prs_in_window`, and the first request within it for analysis (one observation per PR). `no_review_request` counts overlapping PRs with no request at all; those with requests only outside the window are not analyzed. `open_unmerged_in_window` counts PRs not merged before the exclusive window end. Wait ends at the first non-author human action after the selected request, merge, or window end, whichever comes first. The latter two are censored observations, not completed reviews. This is a descriptive restricted wait, not a survival estimate.

A request ID starting with `failure`, `defect`, `bug`, `incident`, or `rework` followed by a separator or end is failure demand; any other nonempty ID is value, and missing/empty is untraced. These conventions need to match the source labels; an ID is evidence of traceability, not proof of customer value (C19). Splitting single-route wait by these classes highlights whether scarce review capacity serves new customer outcomes or failure demand. The tool does not infer revenue.

Per pool λ is cohort requests per window day; W is median observed restricted T1; L is actual queue-time area divided by window length, equivalently λ × **mean** restricted T1 in days. Little's Law uses the mean, not the median: a 5% comparison to λ × median W holds only for sufficiently symmetric samples, including the hand-computed fixture. Window boundaries, censored waits, changing arrivals and nonstationarity limit inference. The optional cliff is the smallest arrival-time WIP level where at least two observations at/above and two below it show a median wait over twice and over one hour greater than below; it is exploratory, not a causal threshold. Ties are simultaneous; zero-duration waits do not contribute WIP. No cliff returns null. `drum` identifies the pool with most single-route wait, not a verified system constraint. Pool shares and demand toggles reflect wait hours, not counts.

Malformed input exits 2 without a report; no requests in the window exits 3. The HTML viewer is self-contained and offline. The tool does not recover absent identity or source demand semantics.
