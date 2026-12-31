# Tested-tree binding receipt

An offline receipt for whether approval and passing CI covered what reached trunk. It reports merges, not people. R1/R3/R7 put scarce senior review behind a uniform gate; rubber-stamped approval (U6) cannot establish coverage. Changes introduced after approval (E14), including conflict resolution, can ship uninspected (E11). Detecting broken bindings sends that failure demand back for investigation and allows intact low-tier bindings to support a risk-based policy.

A cleared-verified merge has an intact binding; it is evidence of a verified change, not proof that a customer outcome or revenue occurred. Broken merges are unverified shipped inventory, not cleared value. Group receipts by release window to compare per-tier counts.

## Run

Node.js 18+ and Git are required; there are no npm dependencies.

```
node tools/tested-tree-binding/cli.mjs --demo
node tools/tested-tree-binding/bin/tested-tree-binding.mjs from-log tools/tested-tree-binding/fixtures/clean-ff.json --out report.json --html report.html
node tools/tested-tree-binding/cli.mjs from-git /path/to/repo --ci ci.json --approvals approvals.json --range base..head --out report.json
node tools/tested-tree-binding/cli.mjs check report.json --max-broken-share 0.05 --max-high-tier-broken 0
node --test tools/tested-tree-binding/test.mjs
```

Open `index.html` locally and drop a report, or open the generated HTML with its embedded report. `--json` prints the demo JSON; `--help` lists commands. `check` exits 1 if the **low-tier** broken fraction or high-tier broken count exceeds its threshold, 0 otherwise, and 2 for usage or input errors. Empty tiers have zero broken share.

## Input and assumptions

`from-log` takes an object with `merges` records: `merge_sha`, `base_sha`, `parents`, `approved_sha`, `tested_sha`, `tier`, `changed_paths`, `ci_passed`, and `post_approval_commits`. Optional `delta_paths`, `approved_is_ancestor`, and `merge_tree_covered` carry precomputed evidence. A merge commit requires `merge_tree_covered: true`, its second parent equal to the tested head, and matching approved and tested heads. This field asserts that the merge tree matches a clean automatic merge of the base and tested head; absent proof is broken. A fast-forward requires the merged SHA equal the approved and tested SHA. Inputs are trusted exports, not independently authenticated evidence. Include all changed paths and relevant post-approval commits; absent facts cannot establish their absence. Do not include personal data.

`from-git` uses a disposable shared clone to preserve the source repository. It walks first-parent commits in the range (default `HEAD` history), excluding root commits. JSON inputs are `{ "runs": [{ "merge_sha": "...", "tested_sha": "...", "ci_passed": true }] }` and `{ "approvals": [{ "merge_sha": "...", "approved_sha": "...", "tier": "low" }] }`; arrays are also accepted. Each record is keyed by the exact landed commit SHA; missing evidence is broken. Supply a range that matches the release and exports with one relevant record per merge. For merge commits, Git's clean automatic merge tree is compared with the committed merge tree; conflicts and differences are conservatively flagged. The Git version must support `merge-tree --write-tree`. A conflict lists the full changed-path set as potentially uncovered. Non-ancestor approvals are flagged. Git does not infer approval or CI from commit history.

Path policy is deliberately simple: paths under `security`, `auth`, `authentication`, `crypto`, `payments`, `billing`, `migrations`, or `.github/workflows` are high; documentation and test paths are low; other paths are standard. The effective tier is the higher of recorded and computed tiers. Adapt the policy to your own risk model before relying on a receipt.

`--window 30d` records a user-supplied label; it does not filter records or consult the clock. Provide an already bounded export or Git range. Reports are deterministic and sorted by merge SHA. A SHA binds Git objects under the repository's configured object format; this tool does not authenticate the underlying exports or establish customer value.
