# Forgotten Companion Sentinel

Review time is a constraint. When a change reaches review without a historically associated companion, reviewers may have to request another round (E15 → U13), rebuild context (E7/E8), and miss defects (E11). This tool surfaces candidates before review using existing history, with no personal scoring or extra filing. A candidate is a prompt for judgment, not a requirement: co-change is not causation. Fewer avoidable review loops can protect capacity for customer-value delivery instead of accumulating PR inventory (U15).

## Run

Node.js is the only dependency. From the repository root:

```sh
node tools/co-change-sentinel/cli.mjs --demo
node tools/co-change-sentinel/cli.mjs check --history tools/co-change-sentinel/fixtures/history.json --pr tools/co-change-sentinel/fixtures/pr-omitted.json --json
node tools/co-change-sentinel/cli.mjs calibrate --repo . --json
node --test tools/co-change-sentinel/test.mjs
```

Open `index.html` directly in a browser, choose history and PR JSON files, and analyze, or use the built-in sample. Everything stays local. The HTML embeds the same engine as `core.js`; update the embedded copy when changing the engine. The suite checks they match.

`check` accepts exactly one of `--history FILE` and `--repo PATH`, and requires `--pr FILE`. `calibrate` accepts either history source. Both accept `--min-support N`, `--min-confidence X`, and `--json`. Defaults are support 3, confidence 0.5, five partners per file, and a 14-day fix window. `--help` prints usage. Check exits 1 when there are omissions, 0 when complete; reports and demo exit 0; invalid input exits 2.

History is a JSON array of `{ "sha": "...", "date": "ISO date", "subject": "...", "files": ["..."] }`; PR input is `{ "id": "...", "changed_files": ["..."], "merged_at": "optional" }`. PR metadata other than ID and paths is ignored. Git mode obtains commit hashes, commit dates, subjects, and file paths using `git log` without reading author fields. Merge commits are ordinary commits, and no PR-level history is inferred. Files are deduplicated; commits with over 40 distinct files are excluded from every calculation. History should represent merged changes if the escaped-demand denominator is to represent merged changes.

## Interpretation

For each touched file, support counts commits also containing a partner; confidence divides support by commits containing the touched file. Rules meeting both inclusive thresholds are ordered by confidence, support, then path, and limited to five per touched file. Omitted partners are deduplicated; `touched_by` lists their triggering files and confidence/support describe the strongest triggering rule. The receipt's `complete` and `omitted_count` describe one PR; aggregate the fraction of complete receipts across PRs to obtain rolled throughput yield.

Calibration removes each multi-file commit from training, withholds each file in turn, and checks whether rules from the remaining visible files predict it. Catch rate is caught withheld files divided by all withheld files; zero cases gives zero. `rules_never_fired` lists full-history rules that never predicted their partner in these trials. This is a retrospective diagnostic, not a measured false-positive rate. Leave-one-out and escaped-demand analysis can be expensive on large histories.

Escaped demand is the fraction of non-fix historical commits with at least one attribution. A later subject containing the whole word `fix`, `hotfix`, or `revert` within 14 days must touch both a file in the producing commit and an absent partner predicted using only history before that commit. `attributions` names the producer, follow-up, partner, and shared triggering files; multiple attributions for a producer count once in the numerator. This heuristic can over-attribute unrelated changes or miss fixes with different wording, and it is not proof of customer impact. The UI links each producing commit to its local attribution detail; the receipt exposes hashes for lookup in your own repository.
