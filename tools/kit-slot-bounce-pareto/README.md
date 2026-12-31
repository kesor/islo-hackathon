# Kit Slot Bounce Pareto

Review requests for missing intent, verification, and blast radius consume the review constraint. E15 (incomplete kits) produces U13 (review bounces); each restart adds E7/E8 context rebuilding. This tool aggregates elapsed review round-hours by matched kit slot to help teams improve the largest source of avoidable rework. It measures queues, not individuals. Hours on customer-linked and unlinked PRs are reported separately: a link is evidence of a reference, not proof of customer value, and no value is inferred from unlinked work. Use customer outcomes to validate throughput.

## Run

Node 18+; no dependencies. Open `index.html` directly for the offline demo or choose local JSON files. Nothing is uploaded. The CLI accepts the same data:

```sh
node tools/kit-slot-bounce-pareto/cli.mjs --demo
node tools/kit-slot-bounce-pareto/cli.mjs --demo --json
node tools/kit-slot-bounce-pareto/bin/kit-slot-pareto.mjs --input prs.json --rules tools/kit-slot-bounce-pareto/rules/kit-slots.json --intervention intervention.json --format md --now 2026-12-31T00:00:00Z
node --test tools/kit-slot-bounce-pareto/test.mjs
```

`--intervention`, `--format` (json, the default, or md), and `--now` are optional; `--now` fixes the observation cutoff for reproducibility. Invalid input exits 2 with a field and PR index for PR schema errors. Empty arrays are valid.

## Data and interpretation

The input is a JSON array of PR objects, each with `body` (or GitLab `description`), `reviews`, and `commits`. A review has `state`, `body`, and `submittedAt` (or `submitted_at` / `created_at`); a commit has `committedDate` (or `committed_date` / `created_at`). GitHub CLI exports can supply these fields using `gh pr list --json body,reviews,commits` (use an appropriate limit and state). GitLab exports require collecting review and commit events from its API and mapping them into this shape; GitLab notes alone do not identify a changes-requested state. This preparation uses existing artifacts, not manual forms. For each `CHANGES_REQUESTED` review, elapsed wall-clock hours to the first strictly later commit at or before the cutoff are counted; unfinished rounds are excluded. Multiple requests before a commit each form a round and can overlap, so hours are elapsed round-hours, not reviewer labor hours. Each round goes to the first rule whose case-insensitive literal phrase appears in the review body. Unmatched rounds and slots with fewer than five distinct PRs are unclassified; their hours remain in the denominator. The final unclassified bucket completes the cumulative share when present.

A PR is customer-linked when its body contains a URL, `#number`, or `customer`, `request`, or `issue` followed by `#number`. This deliberately broad proxy is not verification of a customer outcome. No identifiers or raw review text are output.

Register the intervention date, treated slot, control slots, minimum distinct PRs per slot per period, and minimum change in hours before comparing. For each slot, the mean is total attributed round-hours divided by distinct PRs with that slot in that period. Difference-in-differences is the treated after-minus-before change minus the equally weighted average control change. The treated verdict is `moved` when this is negative and reaches the threshold; control verdicts indicate whether their own absolute change reaches the threshold. If any period/slot misses `min_n`, all verdicts are `inconclusive`. This is descriptive, not causal proof: selection, overlapping rounds, seasonality, and changing PR mix can bias the comparison. `fixtures/intervention.json` demonstrates the registration format. The synthetic 80-PR fixture plants a reduced intent round after the change.
