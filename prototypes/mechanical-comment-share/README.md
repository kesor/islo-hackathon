# Mechanical Comment Share

Issue: https://github.com/kesor/islo-hackathon/issues/118

Mechanical Comment Share makes the review attention constraint visible by separating mechanical feedback already covered by repository checks from uncovered candidates for automation. It places those comments alongside design and correctness work and compares customer-linked and unlinked pull requests, so teams can consider where recovered attention might be better spent.

## Use the prototype

Open `index.html` locally in a browser. The anonymous embedded sample represents 60 comments across 14 merged PRs from January through June 2025. Change the configured checks, window, minimum category size, or codification date to update the report; clear the date to hide the before/after comparison. The date comparison uses monthly buckets and assigns each bucket according to its first day. The interface supports keyboard controls and the system light/dark preference. No data is uploaded.

## CRT causal mapping

- **C20 / C21:** Review attention is limited, and mechanical feedback competes with substantive review.
- **E10 / U10:** Feedback already covered by configured checks signals avoidable failure demand; uncovered mechanical categories suggest candidates for checks.
- **U1:** More reliable checks can create an opportunity to focus on customer-linked design and correctness. This is a proposed causal path, not a measured outcome; throughput should be assessed using cleared customer-linked PRs, not comment counts.

## Production version

A production tool would ingest and validate comment and PR JSON locally, scan only known repository configuration files, and classify comments with a versioned, precision-tested lexicon. It would resolve tracker references in PR bodies and linked issues, provide deterministic JSON/Markdown/HTML reports, suppress small categories, and support exact-date comparisons and configurable windows. It would include fixtures, permutation and privacy tests, explicit coverage caveats, and no individual identities. Comment counts are only a proxy for attention, and before/after comparisons are observational rather than controlled.
