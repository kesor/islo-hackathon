# Implementation Claim & Plan: `agent-origin-correction-share`

- **Issue:** #298 (https://github.com/kesor/islo-hackathon/issues/298)
- **Title:** [micro-tool] agent-origin-correction-share: Agent-Origin Correction Share: what share of forced review-round corrections originates in agent-authored hunks, and did it fall after the codifying check merged?
- **Branch Mutex:** `tool/agent-origin-correction-share`
- **Claimed At:** 2026-12-31T23:24:18Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# Agent-Origin Correction Share

**Slug:** `agent-origin-correction-share`  
**Title:** Agent-Origin Correction Share: what share of forced review-round corrections originates in agent-authored hunks, and did it fall after the codifying check merged?  
**CRT nodes:** C20, C21, E10, E11, U13, R3

## TOC mechanism

Review is the constraint. Change-request rounds are failure demand consuming constraint hours. Attribute each correction commit to agent or human origin via trailers and split before/after the first merged check codifying the same pattern key. Report uncodified agent-origin pattern clusters ranked by rounds so codification targets the largest failure demand first. No individual is scored.

## Customer value

Review rounds removed from the constraint return capacity to value-demand changes that reach customers. Report beside surviving (merged, non-reverted) value PRs per window so a falling failure share is read as freed capacity.

## Inputs and CLI

Primary input: events JSON (PRs, rounds, commits with origin and pattern_keys, checks_codified). Optional git adapter: git log plus `reviews.json` side file; origin from configurable agent trailer regex.

Fixtures: `events-clean` (share falls after check); `events-no-codification` (verdict `no_check_codified`); `events-thin` (`insufficient_sample`); `events-reverted` (reverted excluded from surviving count); `events-human-only` (`not_agent_origin`).

`node tools/agent-origin-correction-share/src/cli.mjs`, modes `--events <file>` or `--git <repo> --reviews <file>`. Options: `--window-days` (30), `--min-prs` (10), `--agent-trailer-regex`, `--html <out>`, `--json`. Exit 0 ok; 2 bad input; 3 insufficient sample (JSON still printed).

## HTML UI

Single self-contained HTML. Verdict pill, before/after share bars, uncodified-cluster table (keyboard-focusable rows), surviving-PR sparkline, inline JSON data, no network references, origin-class legend only.

## Acceptance tests

- `node --test` passes with zero dependencies. Clean fixture yields `reduced` with share_after < share_before; no-codification yields `no_check_codified` with clusters ranked by rounds; thin yields `insufficient_sample` and exit 3.
- Reverted PRs are excluded from surviving count. Human-only yields share 0 and `not_agent_origin`.
- Output/HTML have no author, login, email, or name fields. Git adapter matches events-file verdict on a temporary repo.
- HTML has no http(s) or `script src` references. Malformed input exits 2 naming failing field. boxes/, index.html, and GUIDE.html unchanged.

