# Shipped Defect Dwell

Issue: https://github.com/kesor/islo-hackathon/issues/147

Shipped Defect Dwell compares customer-exposed defect days with customer-linked value commits on the same release cadence. It follows each defect from the first release containing its origin to the first release containing its fix, making visible when release integrity may be consuming the capacity that could deliver customer value.

## Use

Open `index.html` in a browser; no server or network is needed. Adjust the as-of date or threshold to update the cards, release bars, timelines, and accessible tables. Expand **Try your own data** to edit or load JSON and select **Apply data**. The sample shows the supported shape: commits with unique `sha` and optional `customer: true`, releases with `tag`, `date`, and `shas`, and defects with `id`, `origin`, and optional `fix`. The prototype rejects author, email, or name keys and unknown SHAs. A known origin that has not shipped is excluded from exposure; a fix that has not shipped remains open. Defect days are elapsed days between release dates, clipped at as-of; the release ledger allocates those days to release intervals. A defect is live at a release if it has shipped but its fix has not yet shipped.

## CRT causal mapping

- **C19 / U15:** Releases are the customer-visible drum beat; defects that cross that boundary become customer exposure.
- **R13:** A defect remains exposed until a release containing its fix, not merely until the fix is committed.
- **E50 / E51:** Increasing live defects and dwell alongside flat customer-linked value suggest flow is being consumed by repair, making release integrity a constraint on customer value. This is a signal to investigate, not proof of causation.

## Production follow-through

A production version would ingest commit NDJSON and release JSON directly, derive origins from fixes or a privacy-preserving blame extractor, handle reverts, provide deterministic JSON and CLI reports, and validate edge cases with golden fixtures and automated tests. It would also support larger histories, richer filtering, and consistent reporting of unknown origins and unreleased fixes.
