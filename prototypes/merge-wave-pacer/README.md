# Merge Wave Pacer

Issue: https://github.com/kesor/islo-hackathon/issues/102

Merge Wave Pacer illustrates how bursts of ready-for-review work can overwhelm a review constraint and obscure customer value. It groups repository events into time windows, highlights arrival or merged-line waves, distinguishes customer-linked work from failure demand, and suggests a start-permit ceiling based on smooth-window arrivals when a wave is detected.

## Use the prototype

Open `index.html` in a browser; it works offline. Choose one of the embedded scenarios, change the window, surge threshold or marker regular expressions, or choose/drop a JSON array of PR events. Each event needs `id`, `branch`, `title`, `opened_at`, `ready_at`, `merged_at`, and a nonnegative numeric `lines_changed`; optional `author_hash` is used with the ID to deduplicate. Dates are grouped in UTC. The chart has a text alternative below it, and controls are keyboard accessible. All processing stays in the browser.

A wave has arrivals in the top decile and above the median, or merged lines above the selected multiple of the median of up to four preceding windows. At least four windows are needed for a verdict. Failure markers on more than half of wave lines produce a rework-wave verdict; otherwise a wave gets a ceiling equal to the rounded median smooth-window arrivals. Marker categories can overlap. The dashed ceiling uses the chart's right-hand arrival scale; bars use the left-hand merged-line scale.

## CRT causal mapping

R20 and R21 describe work arriving unevenly at the review constraint; the wave view makes that variation visible. E40 is the resulting pressure on review flow. A start-permit rope targets that upstream release rate rather than selecting individual work to freeze, addressing U2 and U5 while the customer-linked split shows whether the work flowing through the constraint is associated with customer value. A failure-dominated wave directs attention to rework causes instead of prescribing a ceiling.

## Production would add

A production implementation would ingest validated repository events and a clearly marked degraded git-log fallback, support durable settings and reproducible reports/CLI exports, use tested wave and deduplication rules, handle larger histories, and verify behavior against the issue's fixtures and accessibility requirements. It would retain repository-level privacy and avoid individual rankings.
