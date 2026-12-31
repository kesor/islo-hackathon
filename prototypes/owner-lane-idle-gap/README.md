# Owner Lane Idle Gap

Issue: https://github.com/kesor/islo-hackathon/issues/144

Owner Lane Idle Gap compares queued review demand with idle approver capacity by CODEOWNERS lane. It prioritizes gaps by idle hours multiplied by the share of queued work linked to customers, helping teams find routing-policy constraints and protect valuable work without tracking individuals.

## Use the prototype

Open `index.html` directly in a browser. The embedded 48-hour sample has four queued checkout PRs, no human first touches, and a 48-hour idle gap. Select a lane to inspect its flow and recommendation; change the intervention threshold to see when action is suggested. Import a local JSON report using the picker or drag and drop; reset restores the sample. The report needs a positive `window_hours` (or `from` and `to` timestamps) and a non-empty `lanes` array. Each lane needs `lane`, `arrivals`, `first_touches`, `avg_queue_depth_L`, `idle_approver_hours`, `idle_gap_hours`, and `customer_linked_queue_share` (0–1). Optional `path` and numeric `queue_sparkline` entries enrich the table. Data stays in the browser.

## CRT causal mapping

U1a/U1b: review demand accumulates and first touch is delayed. R2: routing through a narrow owner lane creates a reinforcing queue even when pool capacity is idle. U14: customer-linked work waits behind that constraint. C11: expose the lane-level idle gap and subordinate starts or routing to the constraint. Rank by gap × customer-linked share so customer value guides the next intervention. The suggested re-route, widen-pool, or hold-starts action is a threshold-gated prompt for investigation, not an automated policy change.

## Production version

Ingest PR exports, CODEOWNERS and pre-aggregated lane activity; apply last-match ownership, exclude bot touches and draft intervals, calculate queue time and Little’s Law consistently over the selected window, and derive idle capacity and customer linkage from auditable inputs. Add schema validation, privacy safeguards, robust edge-case handling, automated tests, and accessible reporting across real historical windows.
