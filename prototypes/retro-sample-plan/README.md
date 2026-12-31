# Retrospective Sample Plan

Issue: https://github.com/kesor/islo-hackathon/issues/148

This prototype sizes and draws a reproducible retrospective review of low-tier merges, then tracks outcomes against a one-sided confidence bound. It makes the capacity tradeoff visible: senior reviewers check a fixed sample rather than every low-risk merge, while a default-high classification and an evidence threshold protect the automated-gate claim.

## Use

Open `index.html` in a modern browser, including offline. The synthetic history is classified and sampled on load. Change the seed, confidence, or tolerable rate and select **Generate sample** to reset and redraw. Mark outcomes in the checklist, or use `j`/`k` to move and `1`/`2`/`3` for clean, escape, and repair needed when focus is outside a control. Export reviewed outcomes as JSONL. The plan fingerprint identifies the configuration and selected sample; it does not include outcomes. Customer-linked features exclude repairs, while the repair count includes all repair-flagged merges.

## CRT causal mapping

- **R1 / R3:** Uniform senior review consumes scarce capacity; limiting review to a pre-sized low-tier sample releases capacity for higher-risk work.
- **R7 / U6:** A deterministic, default-high file classification and seeded ranking prevent reviewers from hand-picking an unrepresentative low-risk sample.
- **E14 / E11:** A confidence bound ties the automated-gate claim to observed escapes, while separate customer-linked feature and repair counts show the mix of value and failure demand.

## Production would add

A Node CLI and real first-parent history/rules ingestion, canonical receipt and source hashes, fixed as-of/window validation, receipt import and outcome roundtrip, independently verified statistical and reproducibility tests, explicit exit codes, and robust handling of large histories and malformed inputs. This standalone demo uses a synthetic frame and is not a production receipt generator.
