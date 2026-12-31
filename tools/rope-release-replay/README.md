# Rope Release Replay

R20/R21 unpaced starts feed E40 inventory; large batches and waiting reinforce U2/U5. This tool asks whether limiting work admitted to the review constraint could reduce review queue wait while maintaining the observed approval, merged, and customer-linked merged rates. A linked request is a proxy for customer value, not proof of an outcome or revenue. No people are scored and no manual filing is required: provide exported machine-readable events.

## Run

Requires Node.js 18 or later; no packages or network. `node tools/rope-release-replay/cli.mjs --demo` runs the entirely synthetic fixture. `--demo --json` emits JSON. Or:

```
node tools/rope-release-replay/cli.mjs analyze --events events.jsonl --prereg prereg.json --format json --html report.html
node --test tools/rope-release-replay/test.mjs
```

Open `index.html` locally and select events JSONL and prereg JSON, or select the CLI JSON. The exported report embeds results and works offline. Browser local-file SHA-256 requires Web Crypto support (normally available on localhost and file URLs). The interface never uploads data.

## Input and preregistration

One JSON object per line: `id`, `opened_at`, `first_touch_at`, `approved_at`, `merged_at`, `changed_lines`, and optional `area`, `request_id`. Timestamps must be UTC ISO timestamps ending in Z. First touch and approval may be null for censored items; approval requires a first touch and merge requires approval. IDs must be unique; unknown fields, including person fields, are rejected. Output contains aggregate data only: no raw IDs, request IDs, or people. Unapproved items are excluded from the replay and explicitly counted as censored, so results cannot describe their waiting times. All input history before window end supplies warm-up, including starts before the window; include complete history of relevant in-flight work.

See `fixtures/prereg.json`: lanes, inclusive integer `b_min`/`b_max`, `target_wait_hours`, `rate_tolerance` (fraction), `wait_tolerance_hours` (additive distance from sweep's p90 floor), `fidelity_wait_tolerance_hours`, and half-open UTC `window_start`/`window_end`. SHA-256 covers recursively key-sorted compact JSON of the preregistration, excluding optional `prereg_sha256`. Set that field to a previously recorded hash to reject changed values. Preregister before inspecting the sweep. Target buffer is arrival rate per hour × target wait, reported without rounding; the chosen integer B comes from the sweep.

## Model and interpretation

Opened time is the offered start/review arrival proxy; admission is delayed until an approval frees one of B slots. B includes active service and admitted waiting work. FIFO fixed lanes process each admitted PR for its historical first-touch-to-approval duration. Historical approval-to-merge lag is carried forward. Window rates count completions in the window; `offered = admitted + staged_starts` counts window offers, admitted before the window ends versus still staged. Start delay p90 covers admitted window offers only; review wait percentiles cover first touches in the window. WIP integrates admitted-to-approval occupancy over the window. Weekly cumulative charts include warm-up activity and can show staged work beyond the window. The sweep's wait and rate curves share B but have different units; read the table for exact values.

The unlimited-buffer simulation is checked against actual p90 wait (absolute preregistered tolerance) and observed approval, merged, and linked rates (relative tolerance, with a one-completion-per-window floor). If fidelity fails, exit 3 and no recommendation is made; bad input or hash mismatch exits 2. Success exits 0. The smallest B within `wait_tolerance_hours` of the sweep floor is recommended only if all three rates remain at least `(1-rate_tolerance)` of observed. Zero observed linked throughput is not evidence of customer impact; establish linkage before drawing customer-value conclusions.

This is a counterfactual, not a causal estimate: fixed service times, fixed lanes, FIFO and unchanged merge lags omit changing staffing, priorities, parallel work and rework. Censoring creates selection bias; short windows, missing warm-up and insufficient linked work can mislead. A passing baseline checks limited aggregate fidelity, not individual historical timing or causal validity. Start delay moves work upstream and should be weighed alongside review wait. Avoid interpreting the tool as a forecast or developer performance measure.

## Related tools

[#146](https://github.com/kesor/islo-hackathon/issues/146) replays a diff-size cap; [#198](https://github.com/kesor/islo-hackathon/issues/198) charts constraint buffer fever; [#191](https://github.com/kesor/islo-hackathon/issues/191) counts starts per landing; [#164](https://github.com/kesor/islo-hackathon/issues/164) measures review capacity stranded by freezes; [#218](https://github.com/kesor/islo-hackathon/issues/218) tests freeze-set robustness; and [#231](https://github.com/kesor/islo-hackathon/issues/231) watches constraint migration. This tool instead replays a FIFO admission limit against observed completion and linked throughput.
