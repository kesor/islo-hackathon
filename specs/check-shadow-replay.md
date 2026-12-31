# Check Shadow Replay: does a proposed codified check catch the corrections it claims to, without flagging clean code?

- **Slug:** `check-shadow-replay`
- **CRT:** C20, C21, E10, E11

## TOC mechanism and customer value

An executable check protects the constraint. If it fires on clean code, agents copy the workaround it was meant to stop and review failure demand rises at the human gate. Replay the rule over merged history before adoption, subordinating the check to the review constraint rather than adding unvalidated inventory. Fewer repeated review corrections and false-positive failure-demand comments return capacity to customer-value changes.

## Inputs

Diffs: `[{pr,merged_at,author_kind:human|agent,files:[{path,added_lines:[{line,text}]}]}]`. Reviews: `[{pr,path,line,kind:correction|style|praise,at}]`. Rules: `[{id,description,glob,pattern (regex),message}]`. Fixtures include a rule matching all corrections, one over-firing on clean agent code, and one with no matches.

## CLI and output

`node tools/check-shadow-replay/src/cli.mjs --diffs <file> --reviews <file> --rules <file> [--window-lines 3] [--since <date>] [--format json|md]`. Per rule: caught_corrections, total_corrections, recall, flagged_lines, flagged_lines_without_comment, false_positive_rate, agent_flagged_share, verdict. Thresholds printed in output: codify if recall >=0.6 and FPR <=0.2; narrow if recall >=0.6 and FPR >0.2; reject otherwise. Exit 0 ok, 2 invalid input naming field. Key by rule id and PR number; emit no author field.

## HTML

`tools/check-shadow-replay/index.html`: self-contained, no external scripts. Rule table sorted by verdict and recall-vs-false-positive scatter in inline SVG with threshold lines. Keyboard navigable; works over file://.

## Acceptance

Rule matching every correction and no false positives has recall 1.0, verdict codify; rule matching clean code on every PR is reject. Line 10 correction caught by flag line 12 at window 3, not window 1. No author-keyed field. Invalid regex exits 2 naming rule id. Empty reviews returns recall null and reject reason `no_corrections`, no division error. JSON deterministic; HTML makes no network requests.
