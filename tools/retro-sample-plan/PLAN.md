# Implementation Claim & Plan: `retro-sample-plan`

- **Issue:** #148 (https://github.com/kesor/islo-hackathon/issues/148)
- **Title:** [micro-tool] retro-sample-plan: Retrospective Sample Plan: seeded, reproducible sample of low-tier merges and the minimum n that backs an automated-gate claim
- **Branch Mutex:** `tool/retro-sample-plan`
- **Claimed At:** 2026-12-31T21:20:37Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Retrospective Sample Plan

**Title:** Retrospective Sample Plan: seeded, reproducible sample of low-tier merges and the minimum n that backs an automated-gate claim  
**CRT:** R1, R3, R7, U6, E14, E11

## TOC mechanism and customer value

Senior reviewer capacity is relieved from one uniform gate only when the low-tier sample is reproducible and sized in advance. Deterministic default-deny tiering and seeded hash ranking prevent mis-tiering/manual selection; cap retrospective work at n checks (zero-failure bound). Report customer-linked feature versus failure-demand repairs in sample.

## Inputs and CLI

History JSONL first-parent merge records `{sha,merged_at,changed_files:[{path,added,deleted}],customer_link?,is_repair?}`; rules JSON `{version,rules:[{id,glob,tier}],default_tier:"high"}`; optional outcomes JSONL `{sha,outcome}` where clean|escape|repair_needed. Require seed, confidence default .95, tolerable default .05, ISO window, fixed `as_of`. Fixture directory contains small history (~40), rules, expected receipt, zero/one escape outcomes and expected bounds.

`node tools/retro-sample-plan/src/cli.mjs --history <file> --rules <file> --seed <s> [--window-start ISO --window-end ISO] [--confidence .95] [--tolerable .05] [--as-of ISO] [--outcomes <file>] [--html <out.html>]`. Receipt includes schema, rules/history SHA-256, seed/window, frame totals/by-tier, confidence/tolerable, required_n, selected count, verdict, SHA/tier/rule sample, receipt hash; no identities. With outcomes report sampled/escapes/repairs, one-sided Clopper-Pearson upper bound (binomial CDF bisection/log factorials), meets_tolerable. Exit 0 valid sample/census, 2 insufficient frame or outcome bound exceeds tolerance, 1 invalid input. Node stdlib only.

## UI and acceptance

Self-contained `tools/retro-sample-plan/ui/index.html` loads receipt; shows frame, required n and verdict; keyboard checklist (j/k, 1/2/3 outcomes), live bound, outcomes JSONL export, receipt hash, no names. Criteria: byte-identical receipt; seed changes sample/hash not frame; .95/.05 gives n=59; low frame triggers census, insufficient claimed census exits 2; unmatched path defaults high; tier=max changed-file risk; rules edits change hashes; zero escapes n=59 upper bound within 1e-4 of .0491; privacy; customer/repair counts distinct; offline UI export roundtrip.

