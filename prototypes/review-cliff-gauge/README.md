# Review Cliff Gauge

Issue: https://github.com/kesor/islo-hackathon/issues/7

Review Cliff Gauge makes the review queue's utilization cliff visible. It compares an Allen–Cunneen wait estimate with observed first-review time, estimates a sustainable arrival rate for a four-hour target, and translates waiting into customer-days. The offline prototype uses synthetic, pooled sample data and lets teams explore batch size, re-review reduction, and capacity without singling out individuals.

## Use

Open `index.html` in a browser; no server or network connection is needed. Choose one of three sample queues and use the keyboard-accessible sliders to explore a combined scenario. The curve, rope, customer impact, and model-fit explanation update immediately. Reset restores the lever defaults. Customer-days use an eight-hour working day; savings are illustrative and scale with the modeled wait reduction. The split slider is a simplified variability assumption, not a PR-level simulation.

## CRT causal mapping

U1a/U1b and E2/E3: review requests and variable batch sizes load a shared constraint. R2 and U14: as utilization approaches capacity, wait grows nonlinearly and more work accumulates. U2/U5 and E40: the rope caps starts at the sustainable rate; smaller batches, fewer repeat rounds, and additional effective capacity reduce pressure. C19/C26: shorter waits return customer-linked work sooner; a model misfit calls attention to hidden routing or unobserved queues rather than blaming people. Little's Law provides a pooled WIP cross-check.

## Production version

A production tool would ingest PR timelines, working calendars and customer references; derive arrival and service variability from review sessions; handle fractional effective capacity; compute observed WIP and customer/failure-demand ledgers; and validate predictions against real first-review waits. It would provide fixture-backed CLI exports, privacy-preserving identity handling, and tests for model math and data quality. The prototype deliberately does not ingest or retain real review data.
