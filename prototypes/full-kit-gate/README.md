# Full-Kit Gate

Issue: https://github.com/kesor/islo-hackathon/issues/19

Full-Kit Gate checks a review packet before it enters the human review buffer. It binds evidence to the current commit, couples changed behavior to test evidence, and requires a trace to customer intent. A rolled throughput yield receipt makes the compounding cost of incomplete stages visible, so teams can focus improvement where packets most often fail.

## Use the prototype

Open `index.html` in any modern browser; it works offline. Toggle the packet checks to see the hold, ready, and low-risk advisory states. Use **Complete sample packet** or **Reset sample** to change the fixture. Choose an improvement in the historical ledger to see its effect on the multiplicative yield and lowest-yield stage. All figures are illustrative aggregate sample data; the yield scenario is independent of the current packet.

## CRT causal mapping

The reviewer is the constraint: incomplete packets consume scarce review capacity in rework and requeueing (E15, U13, E7, E8, U1b). A deterministic upstream full-kit check subordinates release to that constraint, while an advisory tier avoids creating a new bottleneck (E40). Linking intent connects review capacity to a customer outcome (C19). Stage yields multiply, so preventing a cause at a weak stage improves flow; inspecting the finished series alone does not. The receipt reports packet and aggregate flow, never individual performance.

## Production version

A production gate would ingest PR metadata and diffs, CI check runs, a fenced kit block, repository policy, and an identity-free stage ledger. It would validate evidence against the exact head SHA and timestamps, map test changes to production changes, handle protected paths and risk tiers, issue a reproducible receipt, and integrate with the review workflow. It would also calibrate yield and avoided-bounce estimates against observed outcomes, with accessibility, security, and edge-case tests.
