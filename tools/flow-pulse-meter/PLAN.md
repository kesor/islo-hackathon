# Implementation Claim & Plan: `flow-pulse-meter`

- **Issue:** #30 (https://github.com/kesor/islo-hackathon/issues/30)
- **Title:** [micro-tool] flow-pulse-meter: Flow Pulse Meter — Queue Wait and Throughput Snapshot
- **Branch Mutex:** `tool/flow-pulse-meter`
- **Claimed At:** 2026-12-27T15:55:33Z
- **Claimed By Run:** `run_f02fdb6acb3c40ca9f89ea8bd1fb94fe`

## Specification

# Flow Pulse Meter: Queue Wait and Throughput Snapshot

- **Slug:** `flow-pulse-meter`
- **Title:** Flow Pulse Meter — Queue Wait and Throughput Snapshot
- **CRT Nodes:** `U1`, `E2`, `E15`

## Mechanism

A zero-dependency micro-tool that measures queue wait time and throughput from pull request event JSON without scoring individuals. It computes Little's Law WIP, median/p75 queue wait, throughput per week, and prints a deterministic before/after bottleneck view.

## Deliverables

- `tools/flow-pulse-meter/cli.mjs` supporting `--demo`, `--json`, `--help`, and file input.
- `tools/flow-pulse-meter/fixtures/` with realistic PR event sample data.
- `tools/flow-pulse-meter/index.html` self-contained interactive UI with inline CSS/JS and embedded demo data.
- `tools/flow-pulse-meter/test.mjs` node:test suite covering math, edge cases, CLI, and absence of per-person metrics.
- `tools/flow-pulse-meter/README.md` documenting CRT nodes, usage, and CLI/UI behavior.

Never publish author logins or emails. Do not modify protected paths (`boxes/`, `boxes-and-arrows.html`, `index.html`, `GUIDE.html`).

