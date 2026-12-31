# Agent Copy Amplifier

Issue: https://github.com/kesor/islo-hackathon/issues/105

Agent Copy Amplifier makes the review demand created when workaround patterns spread visible. It ranks signatures by corrected copies and compares that failure demand with customer-linked merges as a separate measure of value throughput, helping teams decide which source pattern to remove first without tracking individuals.

## Use the prototype

Open `index.html` in a browser. The embedded dataset loads immediately; select a source in the capacity-loop panel to explore the maximum observed copies and correction units that source removal might have avoided. Use **Load JSON** to analyze a local file with `signatures`, `commits`, and `corrections` arrays as described in the issue. Patterns are literal text matches in added lines; the earliest matching commit (date, then SHA) is the source. A commit's explicit `author_kind` is used when present; otherwise Claude co-author or Claude Code generation trailers identify agent commits. Optional numeric `customer_linked_merges` supplies the aggregate value card. **Reset sample** restores the example. Data stays in the browser.

## CRT causal mapping

- **C20:** A workaround consumes constrained capacity at its source.
- **E10 → E11:** Agent-authored commits can reproduce the workaround, amplifying the pattern; corrections then draw review capacity into failure demand.
- **U13:** Capacity spent correcting copies competes with work that can deliver customer value. Customer-linked merges are shown separately, not inferred from correction counts.

The source-removal control illustrates an upper bound based on observed copies; it is not a causal forecast or a claim that all copies were preventable.

## Production version

Connect to version-control and correction evidence, support richer signature matching and source provenance, validate input and classification, handle ambiguous corrections and time windows, and calculate customer-linked throughput from an agreed data source. Add privacy safeguards, access controls, and validation against real review workflows.
