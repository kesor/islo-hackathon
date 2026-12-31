# Approval-Tier Receipt

Issue: https://github.com/kesor/islo-hackathon/issues/104

Approval-Tier Receipt compares the risk tier approved at the gate with the tier of the tree that actually merged. It makes escalations and missing stamps visible alongside customer outcome tags, so teams can distinguish shipped value from risk that the approval did not cover and see where the approval gate must do work again.

Open `index.html` in a browser, including directly over `file://`. Filter the merge table by status and use **Simulate Tier 3 re-approval** to see how a new approval changes coverage and the escalation queue. Reset the scenario to return to the embedded sample. The sample contains three covered merges, one rebase escalation, and one unstamped merge; no data leaves the page.

CRT mapping: R1 and R3 describe the approval constraint and the mismatch between the approved change and the shipped tree. R7 and U6 make the resulting control gap and gate rework visible as escalated failure demand. E14 and E11 connect the receipt to customer outcomes and to fixing the gate at its source rather than treating the approval label as proof of coverage.

A production version would read first-parent merge history and final diffs, review events and approval tier stamps, and classifier rules; calculate deterministic receipts with the specified CLI and exit codes; preserve privacy by excluding author fields; and link real customer-outcome tags to the relevant changes. The re-approval control here is an illustrative local simulation, not a real approval.
