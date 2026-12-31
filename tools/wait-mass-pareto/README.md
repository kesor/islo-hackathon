# Wait Mass Pareto

Queue hours reveal a long tail that the median can hide. Little's Law relates average WIP to arrival rate times mean wait, provided the system is sufficiently stable and measurements use consistent boundaries. This report ranks shared segments by summed request-to-first-human-touch wait (T1), and compares that rank with the segment median. It exposes queue starvation (U1a), which can be obscured by later review iteration (U1b), review congestion (E2/E3), and an unowned end-to-end queue (R2). It directs attention to queue order, such as oldest waiting first, instead of blaming people (U14). Prioritizing customer-linked work at the constraint can improve customer-value delivery; failure demand and unlinked work remain visible rather than being assumed to be value.

## Run

```sh
node tools/wait-mass-pareto/cli.mjs --demo
node tools/wait-mass-pareto/bin/wait-mass-pareto.mjs --input prs.jsonl --by area --format json --out report.json
node --test tools/wait-mass-pareto/test.mjs
```

`--by area|size|link` defaults to area; size buckets are 0–50, 51–200, and 201+ changed lines. `--window-start` is inclusive and `--window-end` exclusive, both UTC ISO timestamps; the window selects by request time. `--json` aliases `--format json`; `--help` lists options. With no output path the report goes to stdout. All invalid input lines are listed on stderr, exit status 2, and no report is written. The empty window succeeds. If reviewed waits sum to zero, mass shares are zero (there is no mass to distribute).

Each nonblank JSONL line must contain `pr_ref` (opaque string), `area` (CODEOWNERS area or `unowned`), nonnegative integer `changed_lines`, `customer_link` (`value`, `failure`, or `none`), `requested_at`, `first_human_touch_at`, and `merged_at`. Timestamps are UTC ISO strings ending in Z; touch and merge may be null. Touch and merge cannot precede the request, and touch cannot follow merge. Null touch is counted as unreviewed even if merged. Only reviewed rows contribute hours. The tail includes every observation at or above nearest-rank P90, including ties. Ranks descend, with alphabetical tie breaks; differences of at least two are reported. `unlinked_and_open` counts all selected unlinked and unreviewed rows and their intersection. PR references and person fields are never copied to output; use non-personal area labels. Reports are aggregates, so a small segment may still reveal information through inference.

## Obtaining data

The tool itself is offline. For GitHub, an export pipeline can collect existing artifacts with `gh api --paginate 'repos/OWNER/REPO/pulls?state=all&per_page=100'` and `gh api --paginate 'repos/OWNER/REPO/pulls/NUMBER/reviews?per_page=100'`; request events and review comments can be collected via `gh api --paginate 'repos/OWNER/REPO/issues/NUMBER/timeline?per_page=100'` and `gh api --paginate 'repos/OWNER/REPO/pulls/NUMBER/comments?per_page=100'`. Map the earliest applicable review-request event and earliest subsequent non-author human review, review comment, or issue comment to the timestamps. Include issue comments from `gh api --paginate 'repos/OWNER/REPO/issues/NUMBER/comments?per_page=100'`. Exclude bots and author actions upstream using account metadata; omit all identities from JSONL. Use PR additions plus deletions for changed lines and existing CODEOWNERS mapping for area. Resolve tracker IDs already present in body or branch against existing tracker labels or issue type: explicit customer value becomes `value`, explicit defect/rework becomes `failure`, and absent or ambiguous matches become `none`. The API responses are raw material, not directly compatible JSONL: implement these organization-specific mappings in an export pipeline, including pagination, request/re-request and draft policy, and bot detection. Missing reliable first-touch data must remain null, not be guessed. No extra engineer filing is needed.

Open `index.html` directly in a browser. It starts with synthetic data; select or drop one or more CLI JSON reports (one for each grouping to switch among them). The bars show each segment's share and the line its cumulative share. Labels and the table provide the same data without relying on color.

## Related tools

- #100 First-Touch Clock derives human-only T1 and corrects draft clocks; this tool analyzes the resulting wait mass.
- #80 Blocked-Behind Chain separates dependency wait from reviewer queue wait; this tool ranks total T1.
- #92 Little's Law Trust Receipt checks whether flow measurements are trustworthy; this tool displays their distribution.
- #67 Nudge Ceiling Replay estimates the reach of stale-blocker nudges; this tool measures concentration.
- #144 Owner Lane Idle Gap compares queued demand with idle approver capacity; this tool compares segment wait mass.
- #114 Kit Slot Bounce Pareto analyzes missing full-kit slots in review bounce; this tool examines initial wait.
- #102 Merge Wave Pacer examines arrival bursts and a rope ceiling; this tool ranks accumulated wait.
- #95 Release Train Displacement measures value wait behind failure-demand merges; this tool segments first-touch wait by link.
