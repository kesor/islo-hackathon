# Implementation Claim & Plan: `freeze-set-robustness`

- **Issue:** #218 (https://github.com/kesor/islo-hackathon/issues/218)
- **Title:** [micro-tool] freeze-set-robustness: Freeze Set Robustness: which WIP to freeze is stable under ranking noise, and which is a coin flip
- **Branch Mutex:** `tool/freeze-set-robustness`
- **Claimed At:** 2026-12-31T22:13:48Z
- **Claimed By Run:** `01a2ce2a-3f7a-70e8-a99f-3d61621f8d65`

## Specification

# Freeze Set Robustness: which WIP to freeze is stable under ranking noise, and which is a coin flip

- **CRT:** R20, R21, E40, U2, U5
- **Constraint:** CCPM ranks open work, freezes about the bottom 25%, and releases at constraint pace. Seeded perturbations of ranking weights measure each item's bottom-fraction freeze rate. Stable core is frozen; contested items form noise band. Report merged constraint throughput/week and rope ceiling at buffer depth. Flag batch-spiral candidates where lines changed rise with review wait.
- **Customer value:** Customer-linked items are protected from stable core unless `kit_complete:false`; report customer-linked share of merged-window throughput before/after freeze.
- **Input:** WIP JSON array `{id,kind:'pr'|'branch',opened_at,last_activity_at,kit_complete,customer_links,lines_changed,review_wait_hours,area}`; merged array `{id,merged_at,customer_links,lines_changed,tier}`. Reject author/assignee fields. Fixtures: `wip-small.json`, `wip-tie.json`, `merged-window.json`, `wip-with-author-field.json`.
- **CLI:** `node tools/freeze-set-robustness/src/cli.mjs --wip FILE --merged FILE --now ISO [--fraction 0.25] [--perturbations 500] [--seed 7] [--weights FILE] [--format json|text|html] [--out FILE]`. Node built-ins only; no network. Exit 0 ok, 2 invalid, 3 empty WIP.
- **Output:** `freeze_count`, `stable_core`, `noise_band` (freeze rate 0.1–0.9), `keep_set`, `noise_band_share`, `pace_per_week`, customer-linked share before/after, seed, perturbations. Ties by ascending id; identical inputs/seed byte-identical.
- **UI:** `ui/index.html`, self-contained, loads CLI JSON; stable core/noise band (sorted by freeze rate)/keep set; fraction slider recomputes client view from embedded perturbation counts; amber badge if noise share >0.3; keyboard Tab rows, Enter expands score. No author fields.
- **Acceptance:** stable core rate >=0.9 and noise band 0.1<rate<0.9; deterministic stdout; ascending-id ties; author field exit 2 names field; linked-item protection unless incomplete kit; output has no author/assignee/owner/user keys; noise share = noise slots/freeze count to 4 decimals; built-in-only `node --test`.

