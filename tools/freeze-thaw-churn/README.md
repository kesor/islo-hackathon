# Freeze Thaw Churn

This tool observes a Drum-Buffer-Rope freeze and counts frozen streams that restart, their outcomes, and new starts per constraint approval. R20/R21's unpaced release of work feeds excess inventory (E40) and larger batches (U2/U5); the rope ratio and thaw outcomes expose that flow. A merged thaw is a **proxy** for value-bearing throughput, not proof of customer delivery or benefit. Closed/abandoned thaws are wasted restarts; pending thaws have no observed terminal outcome. Compare merges to customer outcome evidence before claiming realized value.

## Run

Requires Node.js 18+; no dependencies.

```sh
node tools/freeze-thaw-churn/cli.mjs --demo
node tools/freeze-thaw-churn/cli.mjs path/to/input.json --json
node tools/freeze-thaw-churn/freeze-thaw-churn.mjs path/to/input.json --json
node --test tools/freeze-thaw-churn/test.mjs
python3 -m http.server
```

Open `http://localhost:8000/tools/freeze-thaw-churn/` and load the sample or an existing JSON export. Nothing is uploaded. Input should be derived from existing work and review event records; no person fields are needed.

## Input and interpretation

See `fixtures/sample-freeze.json`. `freeze.at` and unique `freeze.keys` identify the freeze and every key must have a corresponding unique stream. `until` is optional. The window includes both endpoints; without `until` all available later records are included. Supply timestamps with timezone offsets (the sample uses UTC). Invalid supplied timestamps fail validation. Each stream may have `opened_at`, `closed_at`, `state`, and `events` with `type` and `at`. A `push` or `reopen` in the window marks a frozen stream thawed. A thaw whose `closed_at` is in the window and whose state is `merged` is value; `closed` or `abandoned` is wasted; otherwise it is pending. An untouched frozen stream is held even if its state changes. Current state must describe the terminal event at `closed_at`; historical snapshots require state as of that time. The tool does not infer missing events.

Starts count non-frozen streams opened in the window; approvals count all `approval` events in the window. Input approvals must represent the named constraint; multiple approval events count separately. Ratio is starts divided by approvals; it is null when approvals are zero. `rope_breach` means starts exceed approvals, including positive starts with zero approvals. `wasted_thaws` marks any wasted outcome. These are descriptive signals, not causal proof or individual performance metrics.
