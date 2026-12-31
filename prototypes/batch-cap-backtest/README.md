# Batch Cap Backtest

Issue: https://github.com/kesor/islo-hackathon/issues/146

Batch Cap Backtest explores whether limiting change size at the review constraint could reduce review-slot demand and waiting without reducing customer-linked completions. It compares a synthetic merged-history baseline with pre-registered candidate caps, and shows customer lead time and value versus failure demand as guardrails against mistaking deferred work for improvement.

Open `index.html` in a browser. Select a sample and a registered cap, or load a local JSON array with the fields described in the issue. The replay runs locally; the header identifies the input hash, caps, and 30-day window. Controls work with the keyboard. The model uses two FIFO review slots per day, charges each capped slice one slot, and charges baseline changes one slot per 250 lines plus an illustrative friction slot per 350 lines. Slices are assumed ready together; observed post-first-action integration duration is held constant. These assumptions make the example exploratory, not a historical causal estimate. The verdict checks customer-linked and value-linked completions before treating freed slots as a gain; a failure-majority input is conservatively flagged as failure-only.

The CRT causal path is: large batches at the review drum consume scarce slots (R20/R21), increasing queues and first-review waits (E40); smaller batches may release capacity (U2/U5), but only help customers if linked changes continue to clear and lead time improves (U1/E11). Failure demand is tracked separately so a change in its mix cannot conceal lost value throughput.

A production version would pre-register caps and windows outside the UI, validate and hash inputs robustly, use calibrated review-slot and slice-arrival assumptions, handle censoring and review calendars, provide deterministic CLI and fixtures, and test sensitivity and throughput across windows before recommending the smallest qualifying cap. It would avoid identity data and keep customer-linked data appropriately protected.
