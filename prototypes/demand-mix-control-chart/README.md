# Demand Mix Control Chart

Issue: https://github.com/kesor/islo-hackathon/issues/103

This prototype shows whether the weekly share of failure demand in merged work changes after a pre-registered intervention. It compares weekly repair shares with p-chart limits frozen from a stable pre-change baseline, checks an eight-week run rule, and shows how much value work lacks a customer-outcome link. The embedded data is illustrative and contains weekly aggregates only.

## Use

Open `index.html` in a browser; no server or network connection is needed. Choose a scenario and change date to explore a shift, normal variation, a thin baseline, or an unstable baseline. Hover over or keyboard-focus chart points for week, share, and count. The prototype requires eight baseline and eight post-change weeks; the change week is post-change. Three-sigma limits use the baseline pooled share and each week's volume. Baseline signals or a baseline share of zero or one block attribution. A control signal suggests investigation, not proof that the intervention caused it.

## CRT causal mapping

C19 and U15 describe the delivery-system pressure in which repair work competes with useful work. R13 is the response: distinguish failure from value demand and freeze the comparison before a change. E50 is the evidence of whether repair demand shifted beyond ordinary variation; E51 is the customer-value consequence, made visible through the share of value work without a `Customer-Outcome` trailer. A trailer links outcomes but does not change demand classification.

## Production version

A production tool would read non-merge Git history or history JSON, classify revert subjects, revert bodies and fix-prefixed subjects, parse outcome trailers, and bin UTC dates into ISO weeks. It would provide the specified CLI, deterministic fixtures, machine-readable results and standalone HTML exports, with validation, tests, and documented statistical assumptions. It would retain aggregate-only reporting and avoid displaying authors or commit IDs.
