# Agent Copy Amplifier: how far a workaround spreads through agent-authored commits, and the review failure demand it creates

**Slug:** `agent-copy-amplifier`  
**CRT nodes:** C20, E10, E11, U13

## Mechanism and value
Each workaround is a constraint-consuming source. Agent commits copy it, and each corrected copy consumes review capacity (failure demand). Rank signatures by corrected copies so effort targets removing the source pattern. Report failure-demand units separately from value throughput so copied defects can be compared with customer-linked merges.

## Inputs and CLI
JSON: `signatures[{id,label,pattern}]`, `commits[{sha,date,message,author_kind?,added_lines[{text}]}]`, `corrections[{signature_id,sha}]`; fixture `fixtures/sample.json`. Derive `author_kind` from Co-Authored-By Claude or Generated with Claude Code trailers. Names are neither read nor output.

`node bin/amplify.mjs <input.json> [--format json|text]`. Text is TSV: signature, source, agent_copies, human_copies, amplification, failure_units. JSON schema `agent-copy-amplifier/v1` with totals, `agent_copy_correction_rate`, rows. Exit 2 on usage error.

## UI and privacy
Planned, not built: self-contained HTML loads JSON and charts failure_demand_units per signature with amplification labels and headline agent_copy_correction_rate. No external scripts. No names or per-person metrics.

## Acceptance
- `node --test test/` passes (4 tests); sample sleep-retry: source 1, agent copies 1, corrected 1, amplification 1.
- Sample any-cast: source b2, agent copies 1, human copies 1, amplification 2, corrected agent copy 1.
- Commit order does not change output; signatures without source matches omitted; missing id/pattern throws.
- Output has no per-person fields; author_kind only.
