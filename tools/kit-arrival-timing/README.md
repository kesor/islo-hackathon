# Kit Arrival Timing

Reviewers are the drum: an incomplete kit at review request (E15) can trigger change requests and repeated starts (U13), while context rebuilding consumes scarce review capacity (E7/E8). First-pass yield measures whether the kit station supplies review ready work. Link landed PRs to customer requests to compare readiness and touches per customer-linked landing; untraced landings remain visible. These are flow signals, not people scores or proof of causation, revenue, or rework.

## Run

Requires Node.js 18 or newer; no dependencies. From the repository root:

```sh
node tools/kit-arrival-timing/cli.mjs --demo
node tools/kit-arrival-timing/cli.mjs analyze --events tools/kit-arrival-timing/fixtures/events-sample.json --format json
node tools/kit-arrival-timing/cli.mjs render --events tools/kit-arrival-timing/fixtures/events-sample.json --out /tmp/kit-timing.html
node --test tools/kit-arrival-timing/test.mjs
```

`--json` is accepted with `--demo`; `--help` describes options. Open `index.html` or `ui/index.html` directly for the sample or load an events JSON file. Render embeds the analysis and rules without external assets; file loading stays local. Arrow keys move between lanes; Enter opens the event list. The line marks first touch and dots mark first observed presence; missing dots mean not observed. A lane without a touch has no line.

## Input and interpretation

Input is a JSON array of PRs with `pr_id`, `opened_at`, nullable `landed_at` and `customer_request_id`, and `events`. Events require timestamp `at`, `type`, and boolean `is_author` and `is_human`. Supported types: `opened`, `body_edited`, `pushed`, `check_completed`, `review_requested`, `human_touch`, `approved`, `merged`, `released`. Optional `pr_body_sections` is an object of section names to text; `paths_changed` is the current list of changed paths. Optional `check_status`, `check_name`, `artifact_ref`, and `head_sha` are strings. Events are sorted by timestamp with input order breaking ties. Unknown fields, including actor identities, are discarded on load and never rendered or reported.

Intent and Blast radius sections are case-insensitive; a supplied section replaces its previous value. Test delta is a matching changed path or a successful check whose `check_name` contains `test`; verification requires an artifact reference on a successful check. A blast radius can also be inferred from a matching tier path. `kit-rules.json` defines JavaScript regular-expression strings for test paths and tier patterns; `--rules` selects another file of the same shape. A supplied paths list replaces the previous list. A push clears check evidence; a check with an explicit head differing from the current explicit head is ignored. When heads are omitted, chronological ordering is the available proxy, so the source must supply only checks for the current head. A new push should provide the complete current changed-path list.

The first request determines first-pass yield, using the kit state at that event. Only requested PRs enter that denominator. First touch means a non-author human `human_touch` or `approved` event. Late-element share is observed first arrivals strictly after first touch divided by four times the number of touched PRs; missing elements are not assumed late. Ranked counts use the same definition. Median hours includes only PRs whose first complete kit occurs strictly after first touch. Touches before completion count all qualifying touches while the current kit is incomplete, including touches on kits never completed. A new push can make an earlier complete kit incomplete again. Equal timestamps follow input order for state, while late comparisons are strict by timestamp.

Customer-linked landing metrics include landed PRs with nonblank `customer_request_id`; the readiness share denominator includes all such landings, including those without a request. Touches per landing includes all qualifying human touches on those PRs. `untraced_landings` lists landed PR IDs without a customer link. Null ratios indicate an empty denominator. Landings are identified by `landed_at`, not inferred from events. These measures describe the provided observation window; incomplete histories can undercount both late arrivals and touches.
