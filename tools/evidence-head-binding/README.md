# Evidence head binding

A local, zero-dependency Node 18+ tool to count review requests whose latest preceding CI check belongs to the requested head, an earlier pushed head, or no known head. It does not inspect PR body claims or score people.

```sh
node tools/evidence-head-binding/cli.mjs --demo
node tools/evidence-head-binding/cli.mjs --timeline timeline.json --checks checks.json --codeowners CODEOWNERS --links links.json --format json --out report.json
node --test tools/evidence-head-binding/test.mjs
```

The equivalent entry point is `bin/evidence-head-binding.mjs`. `--help` lists options; `--json` selects JSON; formats are `json`, `text`, and standalone `html`. Open `index.html` locally and select or drop a JSON report. HTML output embeds the report. `--window-days N` selects requests in the N days ending at the latest timeline event, making repeated runs deterministic. Exits: 0 success, 2 invalid input, 1 internal error.

## Export format

All timestamps are parseable ISO timestamps with timezone. See `fixtures/` for examples. Timeline is an array of PR objects with `pr`, `events`, and optional `diffs`. Events are `push` with `sha`; `review_request` with `area`; `review` with `state` (`APPROVED` or `CHANGES_REQUESTED`); `label` with `label`; or `link` with `kind` (`issue` or `changelog`). Each has `timestamp`. CODEOWNERS is a text mapping of `/path-prefix Area` per line; areas must be non-person team/area names. The request's area must occur in this mapping. Checks are an array of `head_sha`, `name`, `conclusion`, and `completed_at`. Links is an optional array of `{ "pr": 1, "type": "issue" }` (or `changelog`). Diff entries are `{ "from": "old-sha", "to": "new-sha", "lines": 17 }`, with lines equal to additions plus deletions from a machine-generated comparison of those exact heads. Export these values from existing artifacts; the tool does not call git or the network.

A check counts as evidence regardless of conclusion: this measures binding, not CI success. A check strictly before the request must reference a head already pushed on that PR. A check on the requested head takes precedence; otherwise the most recently completed check on a previously pushed head is used. Ties resolve by SHA and check name. A request is bound if that head equals the current pushed head, stale if different, and unbound if no such check exists. Missing diff comparisons and unbound requests have unknown line counts, tracked separately; totals are measured lines only. The first review after a request, before another request, determines its first-pass outcome; unresolved requests are excluded from the approval denominator. Requests rather than PRs are counted, so repeated requests can count the same lines more than once.

A prior `fix`, `bug`, `revert`, `rework`, or `failure-demand` label marks failure demand. A prior issue/changelog link event or optional link export marks customer linkage. Exclusive `failure_demand`, `customer_linked`, and `other` buckets sum to all requests; failure takes precedence when both apply. `customer_all` includes every linked request, including failures, and powers the customer toggle. `demand_classes` reports first-pass approval and measured lines separately by exclusive demand bucket and evidence class. Labels and timeline links are evaluated as of the request; the separate links export is assumed valid for the whole PR. No identity fields are emitted.

## Why this matters

At the review constraint, evidence that no longer describes the head can turn incomplete verification (E15) into a review bounce (U13) and cognitive rebuilding (E7/E8). Compare first-pass approval and measured unverified lines by area and demand to assess whether requiring refreshed CI or withdrawing a request improves flow. Customer-linked and failure-demand views distinguish delayed customer outcomes from rework; counts are observational, not proof of causation.
