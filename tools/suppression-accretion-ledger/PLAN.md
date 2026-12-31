# Implementation Claim & Plan: `suppression-accretion-ledger`

- **Issue:** #234 (https://github.com/kesor/islo-hackathon/issues/234)
- **Title:** [micro-tool] suppression-accretion-ledger: Suppression Accretion Ledger: how much of the codified check net is quietly switched off, and how fast agent changes add exemptions
- **Branch Mutex:** `tool/suppression-accretion-ledger`
- **Claimed At:** 2026-12-31T22:28:59Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# Suppression Accretion Ledger: how much of the codified check net is quietly switched off, and how fast agent changes add exemptions

- **Slug:** `suppression-accretion-ledger`
- **CRT nodes:** C20, C21, E10, E11, U15

## TOC mechanism
Each codified check is a control buffer on review. Inline suppressions, path excludes, and allow-failure flags remove buffer without review. Stock is active suppressions at window boundary; flow is additions minus removals per window, split by agent-authored versus human commit. Show where buffer is spent; exemptions should include reason and scope. Report only; never block merges.

## Customer value link
Join each suppression addition to the first release tag containing it. Report customer-exposed suppression-days per release and fixes/reverts in the same file as failure demand, tying lost buffer to shipped value.

## Inputs and fixtures
Local Git repo via `git log -p --unified=0` and `git tag`; no network. Optional `suppression-patterns.json` entries (`id`, `language_glob`, `regex`, `kind`); `--agent-marker` regex defaults to Co-Authored-By agent trailer; optional owner map in CODEOWNERS style. Fixtures: mini-repo bundle text, git-log sample, expected ledger JSON.

## CLI contract
`node tools/suppression-accretion-ledger/bin/sal.mjs --repo <path> [--since] [--until] [--window release|month] [--owner-map] [--patterns] [--agent-marker] [--format json|md] [--log <file>]`

Per-window: `window_id`, `window_end`, active stock, adds/removes, agent adds, adds without reason/scope, customer-exposed suppression-days. Per-area: owner area, stock, adds/removes per window. Headline: stock trend, agent share of adds, reason coverage ratio, net erosion rate. Exit 0 success, 2 bad args/unreadable input, 3 no patterns matched/empty log. No per-author output, merge blocking, network, or npm packages.

## HTML UI
Self-contained `tools/suppression-accretion-ledger/ui/index.html`, no dependencies, file:// support. Stock line with agent/human flow stacked; owner-area table sorted by stock; release strip with suppression-day bars. No names or avatars; keyboard navigable; 4.5:1 label contrast; no network requests.

## Acceptance tests
- Fixture yields exactly 3 inline adds, 1 removal, 1 path-exclude add, matching expected JSON.
- Add/removal in same window net stock to zero and count one each.
- Trailer-matched commit increments agent adds; output has no author email.
- Suppression without reason increments missing-reason count.
- Revert reintroducing suppression counts as add and is listed under reintroduced.
- Customer-exposed suppression-days is zero when no tagged release has active suppression.
- Owner-map area totals equal global totals; unmatched path is `unowned`.
- Malformed pattern exits 2 naming entry ID; empty log exits 3.
- UI test finds no http(s) URLs outside comments; scoped tests and `node --check` pass, zero dependencies.

