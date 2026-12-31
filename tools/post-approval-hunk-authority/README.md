# Post-Approval Hunk Authority

A zero-dependency receipt and re-review rope for merged lines that lack review evidence. R1/R3/R7's uniform gate can treat an approval as authority over a later tree; rubber-stamping (U6) and hand conflict resolution after approval (E14) can allow defects to escape (E11). The rope concentrates scarce reviewer capacity on those lines, protecting customer outcomes rather than maximizing PR counts. Compare tiers and repositories to identify policy-level patterns; this tool does not score people.

## Run

Requires Node.js 18 or newer. No packages or network are needed.

```sh
node tools/post-approval-hunk-authority/cli.mjs --demo
node tools/post-approval-hunk-authority/bin/hunk-authority.mjs --input evidence.json --max-unseen-share 0.05 --html receipt.html
node --test tools/post-approval-hunk-authority/test.mjs
node --test tools/post-approval-hunk-authority/test
```

The CLI emits JSON to stdout by default (`--json` is accepted). `--html` additionally writes a self-contained report; or open `index.html` and load a receipt JSON. Use arrow keys while the tier list has focus, and Enter to expand its rope. The dashed line is the ceiling, measured against merged lines. Exit 0 means success, 1 invalid input or file error, and 2 a tier exceeds the ceiling. The input SHA-256 hashes the exact input bytes, including ignored fields; no author fields are rendered or emitted. Do not share the original input if it contains private metadata.

## Evidence contract

Input is an array or `{ "merge_requests": [...] }`. Each request supplies `id`, `repo`, `tier`, ISO `approved_at`, `approved_tree` as an array of line ranges (or `{ "hunks": [...] }`), a nonempty `merged_tree` identifier, `merged_hunks`, `base_advanced_hunks`, and `conflict_regions`. Each range has `path`, inclusive 1-based `start` and `end`; conflict ranges additionally have `resolution` (`hand` or `mechanical`). See fixtures. Provide coordinates in the **merged tree** for all ranges: an upstream integration must derive and map them from review snapshots, diffs and conflict evidence. Approved ranges must represent lines whose content was actually reviewed and still matches; matching coordinates alone do not prove matching content. Base-carried ranges likewise require content evidence. A missing or inaccurate evidence range can misclassify lines. Mechanical conflict regions alone do not prove a line was carried or reviewed. Deletions and binary changes are outside this line-based model. The CLI does not obtain git snapshots, infer provenance, or trace subsequent repairs/reverts; connect the rope to later repair evidence externally before interpreting failure demand.

Within merged hunks, hand conflict regions take precedence, then base-carried ranges, then approved ranges; remaining lines are unexplained. Overlaps count once. Approved counts are unique supplied approved lines; reviewed, carried, hand-resolved and unexplained partition merged lines. Unseen share is (hand-resolved + unexplained) / merged, or zero for an empty denominator. Rope entries contain only hand-resolved or unexplained lines. Repository and tier identifiers should not contain personal information.
