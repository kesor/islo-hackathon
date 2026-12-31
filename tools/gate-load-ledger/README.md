# Gate Load Ledger

Compare request-to-approval elapsed hours across blast-radius tiers, change volume, customer linkage and subsequent repairs. This measures elapsed gate time, **not reviewer effort**; overlapping requests and waiting time can inflate the total. It measures queues, never people.

## Run

Requires Node.js; no packages or network access.

```sh
node tools/gate-load-ledger/cli.mjs --demo
node tools/gate-load-ledger/cli.mjs --demo --json > report.json
node tools/gate-load-ledger/cli.mjs --changes changes.jsonl --policy tier-policy.json --repair-window-days 30 --json > report.json
node --test tools/gate-load-ledger/test.mjs
```

`gate-load-ledger.mjs` is an equivalent entry point. Open `index.html` locally and choose a generated JSON report to explore it offline. Invalid input or usage exits 2; success exits 0. JSON and text identify schema `gate-load-ledger/v1`.

## Export contract

Transform existing GitHub or GitLab pull/merge request exports into one JSON object per merged change, with `id` (unique string or number), `merged_at` (timestamp), `paths` (nonempty array of changed path strings), `requested_at`, `approved_at` (timestamps), `customer_linked` (boolean), and optional `repairs` (the original change's id). Use null or omit `approved_at` for an ungated change; it contributes zero hours. A gated change must have a request and approval timestamp, in order and no later than merge. Customer linkage should come from existing issue, support or changelog links; absence is treated as not linked. `repairs` comes from existing machine-readable issue or PR links, not a new form. Unknown fields are ignored; fields named author, reviewer, approver, assignee or login are counted recursively and never included in the report. The report contains only aggregates. Keep raw exports private.

The policy fixture defines ordered `tiers` from lowest to highest, `default_tier`, `path_rules` with `prefix` and `tier`, `repair_window_days` and `low_tier_repair_rate_ceiling`. For each path the longest prefix wins (ties take the highest tier); the highest matched tier across paths wins. With no match, use the default. The CLI window overrides the policy window. A repair is counted against its original tier when its merge occurs from the original merge through the inclusive window. The repair rate is distinct original changes with at least one qualifying repair divided by original changes (rows without a `repairs` link); zero denominators report zero. Missing or out-of-window links do not count. The first tier triggers `low-tier-leaks-repairs` when its rate exceeds the ceiling.

Gate-hour share divides tier hours by all gate hours; change share divides tier changes by all changes. Load ratio is gate-hour share divided by change share. Customer share is customer-linked tier gate hours divided by all gate hours; `customer_share_of_tier_hours` supplies the within-tier fraction. Zero denominators yield zero. Rates are observational: incomplete links, unmatured windows, timestamp quality and tier policy affect results. Use sufficiently mature cohorts before changing gates.

## Theory of Constraints

R1/R3/R7's uniform gate allocates the scarce human approval constraint across unlike changes. Comparing load and repair leakage can guide sampled low-tier gates while retaining high-tier review, rather than treating rubber-stamping (U6) as capacity. Repairs are an incomplete signal for E14's unreviewed post-approval conflict changes and E11's defect escape, not proof of their causes. Customer-linked hours connect constraint use to customer value; PR counts alone do not establish throughput or revenue. Validate any policy change against customer outcomes and repair evidence.
