# Review Bounce-Cause Pareto

Issue: https://github.com/kesor/islo-hackathon/issues/8

This prototype uses illustrative review-round evidence to identify avoidable bounces, rank missing full-kit elements by frequency or customer waiting time, and suggest checklist items. It compares outcomes around a gate date so a team can see whether better-prepared work is relieving the review constraint and improving customer flow.

Open `index.html` in a browser, including directly from the filesystem. Choose a review period and switch between bounce count and customer days to reorder the Pareto and its checklist. Inspect the evidence and before/after cause bars, then copy the proposed checklist. All data is embedded sample data; PR links are illustrative references.

CRT mapping: E15, U13, E7 and E8 describe work arriving without the information needed for review and cycling back through the constraint. U15 and C19 capture the resulting rework and customer waiting. U14 is the desired improvement: derive a full kit from evidence, reduce avoidable returns, and monitor starts per landing and first-round approval alongside customer delay. Genuine design work is distinct from avoidable failure demand.

A production version would ingest and anonymize PR timelines and tracker events locally; classify diff evidence before comment fallbacks; link customer issues; calculate review spans, actual waiting time and gate comparisons with sample sizes; and export deterministic reports and a checklist template. It would validate attribution and offer configurable gate dates and classifications rather than using this fixed demonstration dataset.
