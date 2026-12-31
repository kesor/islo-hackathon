# Uncodified Correction Backlog: reviewer minutes spent re-making corrections that no check blocks yet

## CRT nodes
C20, E10, E11, U13

## TOC mechanism
Review attention is the constraint. Repeated mechanical corrections without a codifying lint, type, or test rule are failure demand consuming constraint minutes. Rank categories by uncodified-repeat reviewer minutes, not PR counts. Recommend the category with largest backlog as the next check (ties by id). Never rank people or measure author activity.

## Customer value link
Each reviewer minute returned by codifying the top category becomes capacity for value-demand PRs. Report uncodified-repeat share of review minutes per window. Overlay sidecar carries that share onto CRT claims (E10, C20, E11) for validation against repository data.

## Inputs and fixtures
Review comments JSON array `{pr, created_at, path, body}` from existing GitHub/GitLab APIs; drop author/login/reviewer keys at load. Merges array `{pr, merged_at, paths}`. `config/categories.json`: ordered `{id, label, mechanical, pattern, codify_paths, minutes_per_comment}` rules; first match wins, unmatched comments are `design` and excluded from backlog. Default minutes per comment is 4 and reported as an assumption.

Fixtures: `basic/` (three mechanical categories, one codified mid-window, one never codified, one design-only); `no-merges/` (all repeats remain uncodified); `author-fields/` (author/login keys never emitted); `empty/` (zero totals and null codify_next).

## CLI contract
`node tools/uncodified-correction-backlog/cli.mjs --comments <file> --merges <file> --rules <file> [--since YYYY-MM-DD] [--until YYYY-MM-DD] [--min-repeats 2] [--format text|json] [--overlay <path>]`. Zero dependencies, network-free, read-only. `uncodified_repeat` means mechanical category occurrence at/above threshold by comment time with no merge touching its codify paths at or before that time. Backlog minutes = repeat count × category minutes; share = backlog minutes / all in-window review minutes (including design at default 4). `codify_next` is highest backlog minutes, ties by id, null if zero. Exit 0 success, 2 invalid input.

## JSON and overlay
JSON: `window` (`since`, `until`), assumptions (`minutes_per_comment_default:4`), totals (`comments`, `mechanical_comments`, `uncodified_repeat_comments`, `review_minutes`, `backlog_minutes`, `share_of_review_minutes`), category rows (`id`, `label`, `mechanical`, `comments`, `uncodified_repeats`, `first_codifying_merge_at`, `backlog_minutes`, `share_of_backlog`), and `codify_next`.

`--overlay` writes `{kind:'crt-metric-overlay', version:1, source:'uncodified-correction-backlog', window, annotations:[{node:'E10',metric:'share_of_review_minutes_mechanical',value:number},{node:'C20',metric:'uncodified_repeat_comments',value:int},{node:'E11',metric:'backlog_minutes',value:number}]}`. Never writes into `boxes/`, `index.html`, `GUIDE.html`, or diagram JSON.

## HTML UI
`tools/uncodified-correction-backlog/index.html`: standalone inline CSS/JS, works from `file://`; three file pickers (comments, merges, rules) and optional drop zone; same computation as CLI via inline copy of `lib/backlog.mjs`. Live `since`/`until` inputs. Show share and backlog headline, category bars sorted by backlog with repeats and first codifying merge, `codify_next` callout, and downloadable overlay. Keyboard operable, respects color scheme, no per-person output; bar labels include values.

## Acceptance tests
- Basic fixture returns expected `codify_next`; comments after codification have zero uncodified repeats. No-merges counts repeats from threshold and codification dates remain null.
- Merge exactly at comment time counts as codified; design/unmatched comments never enter backlog.
- Author-fields output contains none of author/login/reviewer strings; empty fixture exits 0 with zero totals, empty categories, null codify_next.
- Bad JSON, missing file, invalid regex, or bad date exits 2 with stderr message and no stack trace.
- Overlay is valid JSON with required kind and three annotations; protected artifacts remain byte-identical.
- Share is in [0,1] and equals category backlog sum / review minutes; tests run with `node --test tools/uncodified-correction-backlog/test/*.test.mjs` without npm dependencies; HTML computation matches CLI on basic fixture.

## Distinction
Distinct from #298 agent-origin-correction-share (origin of corrections), #246 variant-escape-census (recurrence after check exists), #221 check-backtest-replay (tests a proposed check), #233/#234 rebase churn and suppressions, and #257 general rework causes. Tracked list was truncated at #201, so later items were not checked.
