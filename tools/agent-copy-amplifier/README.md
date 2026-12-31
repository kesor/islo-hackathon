# Agent Copy Amplifier

Find recurring workaround signatures and rank them by corrected copies, a proxy for review failure demand. Open `index.html` directly to explore the sample or load a local JSON file. No scripts, data, or dependencies are fetched from a server.

```sh
node tools/agent-copy-amplifier/cli.mjs --demo
node tools/agent-copy-amplifier/cli.mjs path/to/input.json --json
node tools/agent-copy-amplifier/bin/amplify.mjs path/to/input.json --format text
node --test tools/agent-copy-amplifier/test.mjs
```

Input is a JSON object like `fixtures/sample.json`: `signatures` contain unique `id`, optional `label`, and JavaScript regular expression `pattern`; `commits` contain unique `sha`, parseable `date`, `message`, optional `author_kind` (`agent` or `human`), and `added_lines` objects with `text`; `corrections` pair a `signature_id` and the SHA of the **copied commit** that was corrected. Supply these from existing commit diffs and review records, not a new filing workflow. A correction record is evidence supplied by the data source, not inferred from a later diff.

For each signature, commits with a matching added line are sorted by date then SHA. The first is the source; each subsequent matching commit is one copy, irrespective of how many lines match. A corrected copy contributes one failure-demand unit, including human copies; duplicate correction records count once and source corrections are excluded. Signatures without a match are omitted. Rows sort by failure units, then signature ID. An explicit author kind takes precedence; otherwise Claude co-author or Generated with Claude Code trailers identify agent commits, and other commits are classified as human. This is a limited attribution heuristic: missing agent trailers can undercount agent copies. Names are not read or output. TSV contains signature ID, source SHA and aggregate counts; JSON additionally includes labels, totals and the ratio of corrected agent copies to agent copies (`null` when the denominator is zero).

This measures pattern matches, not proven copying or hours of review; timestamps can differ from actual introduction order, overlapping signatures can count the same commit independently, and incomplete correction records undercount demand. Restrict input to a meaningful repository and period, review signatures and correction evidence, and treat the results as candidates for investigation.

In the CRT, existing workarounds can be copied by agents (C20), adding cognitive load (E10) and opportunities for escaped defects (E11); corrections consume review capacity and create iteration (U13). Removing or codifying the highest-demand source can protect the review constraint. Failure units are not customer-value throughput: compare them separately with independently measured customer-linked merges or outcomes to judge whether review capacity is moving customer value rather than rework.
