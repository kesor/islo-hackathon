# Correction-to-Check Codifier

Issue: https://github.com/kesor/islo-hackathon/issues/12

Repeated review corrections consume scarce reviewer capacity. This prototype groups representative recurring corrections, ranks their constraint minutes, proposes checks for uncovered patterns, flags changes that weaken checks, and estimates how reclaimed review time could be spent on customer-linked pull requests. All data is illustrative and stays in the browser.

## Use

Open `index.html` in a modern browser; no server or network is required. Select a ranked pattern to see an anonymized example, diff, proposed check and pass/fail fixtures. Choose **Codify this pattern** to change its local status. Select a sentinel PR to inspect its sample diff, and use the theme button for light or dark mode. Keyboard shortcuts: `j`/`k` select a pattern, `Enter` moves to its detail, and `c` codifies it. Buttons and PR links are also keyboard reachable with Tab. State resets on reload.

## CRT mapping

- **C20 → E11:** repeated corrections occupy review capacity; codifying uncovered patterns can reduce repeated manual review.
- **C20 → U13:** reclaimed time, weighted by customer-linked demand, represents potential capacity for more value PRs. The ledger is an illustrative estimate, not a causal measurement.
- **C21:** sentinel signals route check-weakening changes to human review to prevent gaming the improvement.

## Production version

A production implementation would ingest and anonymize real GitHub/GitLab exports, fingerprint corrections and hunks, detect existing coverage, generate and test executable checks, persist a registry and weekly ledger, scan PR diffs for weakening, and append measured evidence to a copied CRT diagram. It would validate fixtures, privacy, idempotence and review-routing behavior rather than simulating those operations in the browser.
