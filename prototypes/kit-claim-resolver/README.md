# Kit Claim Resolver

Issue: https://github.com/kesor/islo-hackathon/issues/101

Kit Claim Resolver checks the verification assertions in a pull request against its diff, CI record, and tracker before review. It highlights recurring dangling claims and separates customer-linked yield, helping teams repair the template or generating check instead of spending reviewer time re-deriving proof.

## Use the prototype

Open `index.html` in any browser; it works offline with embedded sample data. Filter the PR segment, change the yield target, sort the table, and select a PR or cause example to inspect claim receipts. Apply the simulated template fix to see how sourcing test counts from CI affects yield; reset to return to the original sample. PRs without checkable claims are explicitly unverifiable and excluded from the yield denominator.

## CRT causal mapping

- **E15 / U13:** Written kit assertions are easy to make but expensive for reviewers to verify; resolving them author-side removes that repeated proof work from the queue.
- **E7 / E8:** Ranked dangling causes expose upstream template or generating-check defects. Round-0 yield and the customer-linked slice show whether the repair improves trustworthy kits, including those tied to customer requests.

## Production additions

A production version would consume deterministic, versioned claim-resolution receipts from PR packet and tracker inputs, support loading exported JSON, and link examples to actual PRs. It would implement the fixed claim grammar, windowing, trust flags, CI freshness verdict consumption, and CLI ceiling behavior described in the issue, with tests and privacy checks. The simulation is illustrative and does not modify real PRs or CI records.
