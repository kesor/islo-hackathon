# Bounce State Clock

Issue: https://github.com/kesor/islo-hackathon/issues/113

Bounce State Clock shows which side of the review loop holds work after first touch: authors making requested fixes or reviewers waiting to re-review. Aggregated state days, bounce rounds, and customer-linked wait reveal the constraint and help teams select a policy lever without naming people. This prototype uses illustrative weekly completed-cohort data.

Open `index.html` directly in a browser. Select a week or use `j` and `k`; toggle the three chart states with the legend or `1`, `2`, and `3`; use the customer-linked button or `f` to filter. The verdict, histogram, and Little's Law table follow the selected week and scope. Hidden chart states do not change the verdict. Open loops are counted separately and excluded from cycle time; draft and post-approval idle time are excluded.

**CRT causal mapping:** U1a and U1b describe work waiting on either side of the review exchange; E2 and E3 connect repeated handoffs and fix-up demand to longer loops. U13 and R2 motivate showing which queue dominates so teams can target feedback quality or re-review capacity. U14 connects that improvement to customer-linked delay. The dashboard makes this chain visible through side shares, rounds, fix-up pushes, and customer loop-days.

A production version would ingest and validate PR timeline events, derive state transitions and customer references, exclude configured bots and same-tree pushes, clip time to reporting windows, pause draft intervals, and censor unfinished loops. It would calculate cohort and flow metrics from real data, support configurable policies and time ranges, and preserve aggregate-only privacy.
