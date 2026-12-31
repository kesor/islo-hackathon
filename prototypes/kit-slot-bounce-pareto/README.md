# Kit Slot Bounce Pareto

Issue: https://github.com/kesor/islo-hackathon/issues/114

Kit Slot Bounce Pareto makes review-loop capacity visible by attributing synthetic pull request round-hours to the pre-review kit element that caused the bounce. A ranked Pareto shows where to improve the kit first, while a pre-registered before/after comparison estimates the intent template change against a control slot. Customer-linked and unlinked effort are shown separately; unlinked hours do not imply customer value.

## Use the prototype

Open `index.html` directly in a modern browser. Filter by period and customer linkage to explore the Pareto and capacity split. Change the minimum sample per intervention arm to 15 to see an inconclusive verdict, or select the empty dataset to see the empty state. The intervention comparison always uses the complete selected dataset so that the treatment and control arms remain comparable. The 80 PRs and the change are illustrative; all processing is local and there are no network calls.

## CRT causal mapping

- **E15 / U13:** Missing or unclear kit context drives review bounces and consumes constrained review capacity.
- **E7 / E8:** The Pareto points to the kit slot consuming the most round-hours; a targeted template change is compared with a control slot to test whether the bottleneck moved.
- Customer linkage separates capacity associated with customer-linked PRs from unlinked work, without asserting that unlinked work produces customer value or that correlation proves causation.

## Production version

Ingest real PR exports and review/commit timestamps; validate schemas with actionable errors; configure and audit attribution rules; account for unclassified and suppressed hours; and provide a deterministic CLI and privacy-safe exports. Preregister the intervention, control, outcome, minimum sample, and decision threshold, then check assumptions and uncertainty before drawing causal conclusions.
