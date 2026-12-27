# Implementation Claim & Plan: `exemplar-quarantine`

- **Issue:** #exemplar-quarantine (https://github.com/kesor/islo-hackathon/issues/23)
- **Title:** [micro-tool] exemplar-quarantine: Exemplar Quarantine Radar — Quarantine the Workaround Before the Agent Copies It (CRT C20 → E10 → E11)
- **Branch Mutex:** `tool/exemplar-quarantine`
- **Claimed At:** 2026-12-27T15:35:30Z
- **Claimed By Run:** `run_2f8cf5e8ea1e41a284abd927c69c1558`

## Specification

# Exemplar Quarantine Radar — Quarantine the Workaround Before the Agent Copies It (CRT C20 → E10 → E11)

- **Slug:** `exemplar-quarantine`
- **Title:** Exemplar Quarantine Radar — Quarantine the Workaround Before the Agent Copies It (CRT C20 → E10 → E11)
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`

## TOC Mechanism & Causal Mapping

```json
{
  "identify_the_constraint": "Human reviewer attention at the review station (U1/T2). Empirical anchor: 52 of 55 multi-start tracker items bounced on review change requests (E15→U13); every repeated correction class consumes scarce constraint capacity.",
  "exploit_the_constraint": "Do not spend a reviewer round on a correction class a machine can catch — and that the repo currently teaches. Gate copies of unguarded exemplars at diff time, before review is requested (protects T1 from rework T2).",
  "subordinate_everything_else": "The gate is scoped to the repository's OWN measured exemplar corpus (derived from files, configs, guard tests, and `git log -p`) — zero manual filing, no new forms, no per-person data; agents receive an explicit quarantine manifest as input rather than implicit imitation.",
  "elevate_the_constraint": "Each quarantined exemplar is retired by one of three exits: (a) hand off a codify-check record to #12 so the class becomes machine-caught forever, (b) adopt the documented compliant alternative, (c) record a time-boxed `xq-allow` exception whose expiry (§decay clock) forces a fresh decision. Net exemplar compounding (E10) is driven negative.",
  "goldratt_principle": "Local optima trap / overproduction: shipping more agent PRs (E40, E51; 28x PR volume with flat revenue in notes-throughput-vs-prs.md) while the corpus keeps minting rework is local output, not Throughput. Five Focusing Steps applied at the corpus, not at people.",
  "measurement_neutrality": "Only patterns, directories (code surfaces), diffs, PRs, and shared outcomes are counted. `git log -p` Author/Date identity lines are explicitly dropped at parse time; no author, email, login, or username ever enters any output (enforced by acceptance test)."
}
```

## Customer Value Link

Shorter review round-trips (T2 down) keep PR batches smaller (rope/U2/U5), which cuts defect escape E11 and lets shipped change actually reach the changelog: the empirical U15 gap (CodeRabbit 28x PR volume vs. changelog peaking at 38/month and flat revenue growth) closes only when engineering output converts into validated, defect-light releases. Every quarantined exemplar is one less recurring customer-facing regression class and one less review cycle between a change and the customer outcome it serves.

## Inputs and Fixtures

```json
{
  "machine_readable_inputs": [
    {
      "input": "--repo <dir>",
      "format": "source tree; default include globs: **/*.{js,mjs,cjs,jsx,ts,tsx,py}; excluded: .git, node_modules, dist, build, coverage, *.md, *.min.*",
      "used_for": "exemplar census, per-directory surface, guard detection"
    },
    {
      "input": "--history <file>",
      "format": "raw output of `git log -p --since=12.weeks > history.patch` (commit sha + Date + unified diff hunks); Author lines are ignored and never echoed",
      "used_for": "introduced vs removed exemplar instances per week, net compounding rate, unguarded window"
    },
    {
      "input": "--diff <file>",
      "format": "unified diff (PR patch or `git diff origin/main...HEAD`); only `+` lines inside hunks are evaluated, with real new-file line numbers derived from @@ headers",
      "used_for": "the copy gate verdict, finding locations, copied_from lineage, remedies"
    },
    {
      "input": "--rules <file>",
      "format": "JSON: {patterns:[{id,title,regex,flags?,in_comment?,globs?,guard_rule_names?,guard_test_regex?,assertion_tokens?,alternative,remediation,eslint_selector?}]}; ids replace built-ins, new ids append",
      "used_for": "extending or narrowing the exemplar catalog"
    },
    {
      "input": "--diagram <file>",
      "format": "boxes-and-arrows diagram JSON (any file exposing nodes[].id, e.g. boxes/diagram-crt.json); only node ids are read for validation, the file is never mutated",
      "used_for": "validating CRT overlay target ids and reporting crt_nodes_missing"
    }
  ],
  "built_in_patterns": [
    {
      "id": "suppression-directive",
      "title": "Lint/type suppression directive",
      "regex": "eslint-disable(-next-line|-line)?|@ts-ignore|@ts-expect-error|#\\s*type:\\s*ignore|#\\s*noqa|//\\s*nolint",
      "in_comment": true,
      "globs": [
        "js",
        "mjs",
        "cjs",
        "jsx",
        "ts",
        "tsx",
        "py"
      ],
      "guard_rule_names": [
        "no-inline-config",
        "@typescript-eslint/ban-ts-comment"
      ],
      "guard_test_regex": "eslint-disable|@ts-ignore|@ts-expect-error|type:\\\\s*ignore|noqa",
      "alternative": "Fix the underlying diagnostic or add a justified config-level exception with an expiry.",
      "eslint_selector": "Program:has(Comment) > :matches(Program)"
    },
    {
      "id": "swallowed-error",
      "title": "Swallowed / empty error handler",
      "regex": "catch\\s*(\\([^)]*\\))?\\s*\\{\\s*\\}|\\.catch\\(\\s*\\(?[^)]*\\)?\\s*=>\\s*\\{\\s*\\}\\s*\\)|except[^:]*:\\s*pass",
      "in_comment": false,
      "guard_rule_names": [
        "no-empty",
        "no-empty-pattern"
      ],
      "guard_test_regex": "catch\\\\s*\\\\([^)]*\\\\)\\\\s*\\\\{\\\\s*\\\\}|except[^:]*:\\\\s*pass",
      "alternative": "Log with correlation id and rethrow, or narrow the catch to the expected error type.",
      "eslint_selector": "CatchClause > BlockStatement:not(:has(*))"
    },
    {
      "id": "unowned-todo",
      "title": "TODO/FIXME/HACK with no issue link or owner",
      "regex": "(TODO|FIXME|HACK)\\b(?![^\\n]*(?:\\(#\\d+\\)|#\\d+|owner=|until=\\d{4}-\\d{2}-\\d{2}))",
      "in_comment": true,
      "guard_rule_names": [],
      "guard_test_regex": "TODO|FIXME|HACK",
      "alternative": "Reference an issue (`TODO(#412): ...`) or attach `until=YYYY-MM-DD`.",
      "eslint_selector": "Program:has(Comment)"
    },
    {
      "id": "sleep-synchronization",
      "title": "Sleep / timer used as synchronization",
      "regex": "await\\s+new\\s+Promise\\s*\\([^)]*setTimeout|\\bsetTimeout\\(\\s*resolve|\\bsleep\\(\\s*\\d|time\\.sleep\\(\\s*\\d",
      "in_comment": false,
      "guard_rule_names": [
        "no-restricted-syntax",
        "no-restricted-globals"
      ],
      "guard_test_regex": "setTimeout\\\\(\\\\s*resolve|\\\\bsleep\\\\(\\\\s*\\\\d|time\\\\.sleep",
      "alternative": "Await the real signal (event, condition variable, promise-returning API, or clock-injected scheduler).",
      "eslint_selector": "CallExpression[callee.name='setTimeout']"
    },
    {
      "id": "loose-any",
      "title": "Escape-hatch `any` in typed code",
      "regex": ":\\s*any\\b|\\bas\\s+any\\b|<any>",
      "in_comment": false,
      "globs": [
        "ts",
        "tsx"
      ],
      "guard_rule_names": [
        "@typescript-eslint/no-explicit-any"
      ],
      "guard_test_regex": "@typescript-eslint/no-explicit-any|no-explicit-any",
      "alternative": "Model the boundary with `unknown` + a parse/schema function.",
      "eslint_selector": "TSAnyKeyword"
    }
  ],
  "guard_detection_rules": [
    "config: rule name present in package.json `eslintConfig.rules` or a `.eslintrc.json` rules object, or matched as an enabled rule line in `eslint.config.*`",
    "guard-test: file under `guards/**`, `tests/guards/**`, or matching `*guard*.test.*` whose content matches the pattern's guard_test_regex AND contains at least one assertion token (`assert`, `expect(`, `throw new`, `process.exit(1)`) — a mere mention without an assertion is NOT a guard (gamed-guard hygiene)",
    "ci-step: `.github/workflows/*.yml` or `ci.yml` with a `run:` line containing the guard_test_regex plus `grep` or `rg`"
  ],
  "exception_annotation": "Inline `xq-allow: <pattern-id> until=YYYY-MM-DD reason=\"...\"` (same line, or the comment line directly above). Recognised exceptions are counted separately from instances; expired ones surface as `expired_exceptions` (the decay clock).",
  "owning_metrics": "census → patterns[], directories[], compounding, totals; gate → verdict, findings, copied_from, remedies; overlay → xq.overlay.v1 sidecar; census --emit-check → CI step + eslint no-restricted-syntax selectors for teaching patterns only.",
  "fixtures": [
    {
      "path": "fixtures/sample-repo/package.json",
      "content": "eslintConfig.rules = {\"no-empty\":\"error\"} → guards swallowed-error only"
    },
    {
      "path": "fixtures/sample-repo/src/legacy/retry.js",
      "content": "line 1 `// eslint-disable-next-line no-console`; line 12 `await new Promise(r => setTimeout(r, 500));`"
    },
    {
      "path": "fixtures/sample-repo/src/legacy/sync.js",
      "content": "line 3 `// TODO: remove after migration`; line 7 `} catch (e) {}`"
    },
    {
      "path": "fixtures/sample-repo/src/api/client.ts",
      "content": "line 2 `// @ts-ignore`; line 8 `const payload: any = JSON.parse(raw)`"
    },
    {
      "path": "fixtures/sample-repo/src/payments/refund.ts",
      "content": "line 4 `// TODO(#412): idempotency key` (owned → not counted); line 11 `function parse(x: any)`"
    },
    {
      "path": "fixtures/sample-repo/src/agents/loop.ts",
      "content": "line 1 `// @ts-ignore`; line 6 `const cfg = opts as any;`; line 9 `// FIXME race when retry fires twice`; line 14 `.catch(() => {})`; line 20 `await new Promise(r => setTimeout(r, 250));`"
    },
    {
      "path": "fixtures/sample-repo/src/util/backoff.mjs",
      "content": "line 7 `await sleep(100)`"
    },
    {
      "path": "fixtures/sample-repo/src/util/sleep.mjs",
      "content": "line 5 `await sleep(2000); // xq-allow: sleep-synchronization until=2025-06-30 reason=\"legacy vendor throttle\"` → exception, expired at --now 2026-01-15"
    },
    {
      "path": "fixtures/sample-repo/tests/guards/no-empty-catch.test.mjs",
      "content": "scans sources for `catch (e) {}` and `assert.equal(hits.length, 0)` → valid guard for swallowed-error"
    },
    {
      "path": "fixtures/sample-repo/tests/guards/todo-note.test.mjs",
      "content": "comment-only mention of TODO with NO assertion token → must NOT be treated as a guard"
    },
    {
      "path": "fixtures/sample-repo/docs/notes.md",
      "content": "prose mentioning `eslint-disable` and `TODO` → excluded by include globs"
    },
    {
      "path": "fixtures/sample-history.patch",
      "content": "synthetic `git log -p` stream, 4 commits over 12 weeks, sha + Date + Author (author lines must be dropped), 9 exemplar lines added, 3 removed, 2 of them on already-guarded patterns → net +6, +0.5/wk, trend=compounding"
    },
    {
      "path": "fixtures/sample-diff-copy.patch",
      "content": "new file src/agents/newFlow.ts adding `// @ts-ignore` (suppression-directive → quarantine), `const v: any = x` (loose-any → quarantine), `} catch (e) {}` (swallowed-error, guarded → info)"
    },
    {
      "path": "fixtures/sample-diff-clean.patch",
      "content": "clean diff → verdict pass"
    },
    {
      "path": "fixtures/sample-diff-warn.patch",
      "content": "diff adding only an owned `// TODO(#77)` plus one guarded-pattern hit → verdict warn (info-level only) for --fail-on warn testing"
    },
    {
      "path": "fixtures/sample-diagram.json",
      "content": "minimal boxes-and-arrows CRT: nodes C20, C21, E10, E11, U13 with links C20→E10→U13→E11; plus fixtures/sample-diagram-missing-e11.json for the missing-node test"
    },
    {
      "path": "fixtures/exemplar-rules.json",
      "content": "example override adding a `console-log` pattern to prove catalog extensibility"
    }
  ],
  "golden_census_target": {
    "--now": "2026-01-15T00:00:00Z",
    "counts": {
      "suppression-directive": {
        "instances": 3,
        "files": 3,
        "guarded": false,
        "teaching": true
      },
      "swallowed-error": {
        "instances": 2,
        "files": 2,
        "guarded": true,
        "teaching": false
      },
      "unowned-todo": {
        "instances": 2,
        "files": 2,
        "guarded": false,
        "teaching": true
      },
      "sleep-synchronization": {
        "instances": 3,
        "files": 3,
        "guarded": false,
        "teaching": true,
        "exceptions": 1,
        "expired_exceptions": 1
      },
      "loose-any": {
        "instances": 3,
        "files": 3,
        "guarded": false,
        "teaching": true
      }
    },
    "totals": {
      "instances": 13,
      "teaching_patterns": 4,
      "expired_exceptions": 1
    },
    "compounding": {
      "window_weeks": 12,
      "introduced": 9,
      "removed": 3,
      "net": 6,
      "net_per_week": 0.5,
      "trend": "compounding"
    },
    "teaching_sort": "instances desc, then id asc; teaching := !guarded && instances >= --teach-instances (3) && files >= --teach-files (2)",
    "trend_rule": "net_per_week > 0.25 → compounding; < -0.25 → shrinking; otherwise flat"
  }
}
```

## CLI Contract

```json
{
  "entry": "node tools/exemplar-quarantine/cli.mjs <command> [flags]",
  "runtime": "Node.js >= 18 ESM, zero dependencies; core logic in core.mjs (pure functions) imported by cli.mjs and test.mjs; building blocks: walkTree, maskLiterals, scanText (patterns), detectGuards (config + guard-test + ci-step), parsePatchStream (git log -p), parseUnifiedDiff, census, gate, overlay, emitCheck",
  "subcommands": [
    {
      "name": "census",
      "usage": "census --repo <dir> [--history <git-log-p file>] [--rules <rules.json>] [--include <csv>] [--teach-files 2] [--teach-instances 3] [--window-weeks 12] [--now <ISO>] [--emit-check <file>] [--out <file>] [--json]",
      "emits": {
        "patterns": "[{id,title,instances,files,exceptions,expired_exceptions,guarded,guard_refs[],teaching,net_new_per_week,introduced_recent,removed_recent,alternative}]",
        "directories": "[{path,instances,patterns[],teaching_patterns[],expired_exceptions}]",
        "compounding": "{window_weeks,introduced,removed,net,net_per_week,trend}",
        "totals": "{files_scanned,instances,exceptions,teaching_patterns,unguarded_files}"
      },
      "human_summary": "header line (files scanned, totals) → TEACHING section (id, instances/files, no guard, net/week) → GUARDED section (id, guard_refs) → COMPOUNDING line with trend arrow → CRT overlay one-liner (C20=.., E10=..)",
      "exit_codes": {
        "0": "ok",
        "2": "usage or IO error"
      }
    },
    {
      "name": "gate",
      "usage": "gate --repo <dir> --diff <pr.patch> [--rules <rules.json>] [--fail-on quarantine|warn|never] [--json]",
      "policy": "only `+` lines inside hunks are evaluated at their new-file line numbers; a hit on an xq-allow line with a non-expired `until` is not a finding; severity = quarantine when the pattern is teaching in --repo, info when the pattern is guarded (existing check will enforce), warn when the pattern is unguarded but below teaching thresholds",
      "emits": {
        "verdict": "quarantine|warn|pass",
        "diff": "<path>",
        "new_instances": "[{pattern,path,line,text,severity}]",
        "copied_from": "[{pattern,files:[<paths>],sample_path}]",
        "remedies": "[{pattern,kind:codify-check|use-alternative|scoped-exception,detail,snippet}]",
        "exit_code": "0|1"
      },
      "exit_codes": {
        "0": "no finding at or above --fail-on (default quarantine)",
        "1": "findings at or above --fail-on",
        "2": "usage or IO error"
      }
    },
    {
      "name": "overlay",
      "usage": "overlay --census <census.json> [--gate <gate.json>] [--diagram <diagram.json>] [--out <overlay.json>] [--json]",
      "emits": {
        "schema": "xq.overlay.v1",
        "overlays": "[{target, badge, label, value, unit, detail, source, captured_at}]",
        "crt_nodes_found": "[ids]",
        "crt_nodes_missing": "[ids]"
      },
      "target_map": {
        "C20": "unguarded teaching exemplar count + ids",
        "C21": "distinct files carrying teaching exemplars (the imitation surface)",
        "E10": "net exemplars/week and trend from history",
        "E11": "quarantined copies in analyzed diff (only when --gate supplied)"
      },
      "safety": "never mutates the diagram file; if --diagram is absent all four targets are emitted with crt_nodes_missing=[] and a stderr note; README documents the explicit merge snippet into boxes/diagram-*.json",
      "exit_codes": {
        "0": "ok (missing nodes are warnings, not errors)",
        "2": "usage or IO error"
      }
    },
    {
      "name": "demo",
      "usage": "demo [--json]",
      "behavior": "runs census + gate + overlay over fixtures/ with --now 2026-01-15 and prints the human summary; the single source of truth for README example output and index.html embedded data",
      "exit_codes": {
        "0": "ok",
        "2": "usage or IO error"
      }
    }
  ],
  "json_mode": "--json prints exactly one JSON document to stdout and all diagnostics to stderr; without it, a human summary; --out writes the JSON document to a file and prints only the summary",
  "emit_check_output": "census --emit-check emits {version:1, ci_step:\"node tools/exemplar-quarantine/cli.mjs gate --repo . --diff \\\"$PR_DIFF\\\" --fail-on quarantine\", eslint_no_restricted_syntax:{'no-restricted-syntax':['error', ...selectors of teaching patterns]}, manifest:{quarantined:[pattern ids], exceptions:[...]}}",
  "determinism": "same inputs + same --now ⇒ byte-identical --json; without --now the only varying field is generated_at (ISO UTC)"
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/exemplar-quarantine/index.html",
  "constraints": "single self-contained file; no external scripts, fonts, or network requests; works over file://; keyboard-first; ARIA live region; no color-only encoding (icons + text labels); respects prefers-reduced-motion; embedded sample data in <script id=\"xq-fixtures\" type=\"application/json\"> identical to fixtures/ so the UI numbers match `cli.mjs demo`",
  "layout": "3-pane responsive workbench with a header reading 'Exemplar Quarantine Radar — CRT C20 → E10 → E11' and a footer noting the embedded fixture hash",
  "panes": [
    {
      "id": "census",
      "title": "1 · Corpus Census",
      "content": "table of the 5 patterns (id, teaching badge, instances, files, guarded/guard_refs, net/week, expired exceptions); arrow/j/k moves selection; selecting a row fills a directory-block strip sized by instance count (no people, no authors) and an instance list of path:line; header counters: 13 instances · 4 teaching · 1 expired exception"
    },
    {
      "id": "gate",
      "title": "2 · Diff Gate Simulator",
      "content": "selector for the embedded diffs (copy / clean / warn); unified-diff renderer highlighting only added lines; each finding anchors a chip on its line reading severity + pattern + 'copied from N files'; a verdict banner (QUARANTINE / WARN / PASS) announced via aria-live; a remedies panel with three copy-able snippets (codify-check handoff JSON, compliant alternative, inline xq-allow with expiry)"
    },
    {
      "id": "overlay",
      "title": "3 · Compounding & CRT Overlay",
      "content": "hand-rolled SVG bars for weekly exemplars introduced vs removed over 12 weeks with a net line and trend label; below, four CRT node cards (C20, C21, E10, E11) showing the emitted xq.overlay.v1 badge, value, unit and source artifact that would be merged into boxes/diagram-*.json"
    }
  ],
  "keyboard_map": {
    "1|2|3": "switch pane",
    "j|ArrowDown, k|ArrowUp": "move row selection",
    "Enter": "open selected pattern's instances / run gate in pane 2",
    "g": "run the diff gate on the selected sample diff",
    "d": "cycle sample diff (copy → clean → warn)",
    "o": "toggle overlay sidecar preview",
    "?": "help sheet; Escape closes it",
    "Tab/Shift+Tab": "native focus order within active pane"
  },
  "state": "URL hash (#census|#gate|#overlay) mirrors the active pane so links are shareable; state is pure in-memory, no storage APIs required"
}
```

## Acceptance Tests

1. ```json
{
  "id": "T01",
  "name": "census golden counts",
  "given": "census --repo fixtures/sample-repo --history fixtures/sample-history.patch --now 2026-01-15T00:00:00Z --json",
  "expect": "patterns match golden_census_target counts exactly; totals.instances=13; teaching_patterns=4; totals.expired_exceptions=1; deterministic order (instances desc, id asc)"
}
```
2. ```json
{
  "id": "T02",
  "name": "guard detection via eslint config and real guard test",
  "given": "same census",
  "expect": "swallowed-error.guarded=true with guard_refs including package.json and tests/guards/no-empty-catch.test.mjs; swallowed-error.teaching=false"
}
```
3. ```json
{
  "id": "T03",
  "name": "gamed guard rejected",
  "given": "tests/guards/todo-note.test.mjs mentions TODO but has no assertion token",
  "expect": "unowned-todo.guarded=false and teaching=true; guard_refs does not list todo-note.test.mjs"
}
```
4. ```json
{
  "id": "T04",
  "name": "inline exception and expiry clock",
  "given": "src/util/sleep.mjs xq-allow line",
  "expect": "that line is not counted as a sleep-synchronization instance; exceptions=1; with --now 2026-01-15 expired_exceptions=1; with --now 2025-01-01 expired_exceptions=0 and exceptions remain 1"
}
```
5. ```json
{
  "id": "T05",
  "name": "literal and markdown masking",
  "given": "a js string containing \"eslint-disable\" and docs/notes.md containing TODO",
  "expect": "non-directive patterns ignore string-literal contents; docs/notes.md contributes zero instances (not in include globs)"
}
```
6. ```json
{
  "id": "T06",
  "name": "teaching thresholds are configurable",
  "given": "census --teach-instances 5 --teach-files 3",
  "expect": "no pattern is teaching; gate on the same repo then reports warn (unguarded, below threshold) instead of quarantine"
}
```
7. ```json
{
  "id": "T07",
  "name": "history compounding from git log -p",
  "given": "census --history fixtures/sample-history.patch --window-weeks 12",
  "expect": "introduced=9, removed=3, net=6, net_per_week=0.5, trend='compounding'; output contains no Author/email/login fields (deep scan of keys and values)"
}
```
8. ```json
{
  "id": "T08",
  "name": "empty and malformed history",
  "given": "empty file; and a hunk-less garbage file",
  "expect": "zeros and trend='flat', exit code 0, no throw"
}
```
9. ```json
{
  "id": "T09",
  "name": "gate quarantines copied exemplars",
  "given": "gate --repo fixtures/sample-repo --diff fixtures/sample-diff-copy.patch --json",
  "expect": "verdict='quarantine'; new_instances has 2 quarantine (suppression-directive at line 1, loose-any at line 2) + 1 info (swallowed-error, guarded); file path src/agents/newFlow.ts; copied_from entries name existing repo files; remedies include codify-check and use-alternative; process exit code 1"
}
```
10. ```json
{
  "id": "T10",
  "name": "gate clean diff, fail-on levels, ignored context/removed lines",
  "given": "sample-diff-clean.patch; sample-diff-warn.patch with --fail-on warn; sample-diff-copy.patch with --fail-on never; a diff whose removed line contains an exemplar",
  "expect": "clean → pass/exit 0; warn with --fail-on warn → exit 1, with default → exit 0; --fail-on never → exit 0; removed and context lines never produce findings"
}
```
11. ```json
{
  "id": "T11",
  "name": "overlay schema and diagram validation",
  "given": "overlay --census c.json --gate g.json --diagram fixtures/sample-diagram.json --now 2026-01-15T00:00:00Z --json",
  "expect": "schema='xq.overlay.v1'; targets ⊇ {C20,C21,E10,E11}; C20.value=4; E10.value=0.5 unit 'net exemplars/week'; E11 badge reflects 2 quarantined copies; crt_nodes_missing=[]; diagram file unchanged (hash before==after)"
}
```
12. ```json
{
  "id": "T12",
  "name": "overlay tolerates missing diagram nodes",
  "given": "overlay --census c.json --diagram fixtures/sample-diagram-missing-e11.json",
  "expect": "exit 0, crt_nodes_missing=['E11'], overlays for C20/C21/E10 retained, stderr warning present"
}
```
13. ```json
{
  "id": "T13",
  "name": "emit-check artifacts",
  "given": "census --repo fixtures/sample-repo --emit-check out.json",
  "expect": "out.json parses; ci_step contains 'cli.mjs gate' and '--fail-on quarantine'; eslint_no_restricted_syntax[1..] contains selectors for exactly the 4 teaching patterns; manifest.quarantined lists those 4 ids"
}
```
14. ```json
{
  "id": "T14",
  "name": "determinism",
  "given": "two consecutive census --json runs with fixed --now",
  "expect": "byte-identical stdout; without --now the outputs differ only in generated_at"
}
```
15. ```json
{
  "id": "T15",
  "name": "privacy: no person-level fields anywhere",
  "given": "all --json outputs from T01, T09, T11 and the human summary",
  "expect": "no key matching /author|email|login|username|user$/i; no string matching an email pattern; directory/pattern/PR-level metrics only"
}
```
16. ```json
{
  "id": "T16",
  "name": "CLI usage errors",
  "given": "census without --repo; gate without --diff; unknown command",
  "expect": "exit code 2, message on stderr, stdout empty (no partial JSON)"
}
```
17. ```json
{
  "id": "T17",
  "name": "index.html is self-contained and matches CLI",
  "given": "HTTP-free static read of index.html",
  "expect": "no remote src/href; embedded <script id=\"xq-fixtures\" type=\"application/json\"> parses; recomputing totals from the embedded fixtures yields 13 instances / 4 teaching patterns / 1 expired exception; contains aria-live region and keydown handling for 1,2,3,?,j,k,g; `node --check`-clean extracted script"
}
```
18. ```json
{
  "id": "T18",
  "name": "boxed architecture invariants untouched",
  "given": "repository diff after implementation",
  "expect": "only tools/exemplar-quarantine/** added; boxes/, boxes-and-arrows.html, index.html, GUIDE.html unmodified; `for f in boxes/*.js; do node --check \"$f\"; done` and `node --test boxes/tests/*.test.mjs` still pass; README documents the CRT causal chain (C20→C21→E10→U13→E11), Goldratt/TOC principles, the #12 boundary, fixture formats, and a copy-paste CI step"
}
```

## Additional Spec Fields

### non_duplication

```json
{
  "boundary_with_12": "#12 Correction-to-Check Codifier mines human REVIEW COMMENT TEXT, synthesizes lint/AST/test checks, and guards against gamed checks. Exemplar Quarantine Radar never reads review text and never synthesizes checks: it mines the CODEBASE CORPUS and the incoming DIFF, measures the imitation surface of workarounds already present (prevention, pre-review), and emits (a) a CI-runnable copy gate, (b) a quarantine manifest, (c) codify-check HANDOFF records that #12 may consume, and (d) a CRT overlay sidecar. No overlap with #11, #10, #9, #8, #7 (those own spiral probing, approval drift, feature sunset, bounce causes, utilization cliffs).",
  "why_not_already_tracked": "The dedup registry contains no tool that starts from codebase workaround exemplars and diff-level imitation detection; #12 is correction-side and review-text-driven."
}
```

### file_layout

1. tools/exemplar-quarantine/cli.mjs
2. tools/exemplar-quarantine/core.mjs
3. tools/exemplar-quarantine/index.html
4. tools/exemplar-quarantine/test.mjs
5. tools/exemplar-quarantine/README.md
6. tools/exemplar-quarantine/fixtures/sample-repo/…
7. tools/exemplar-quarantine/fixtures/sample-history.patch
8. tools/exemplar-quarantine/fixtures/sample-diff-copy.patch
9. tools/exemplar-quarantine/fixtures/sample-diff-clean.patch
10. tools/exemplar-quarantine/fixtures/sample-diff-warn.patch
11. tools/exemplar-quarantine/fixtures/sample-diagram.json
12. tools/exemplar-quarantine/fixtures/sample-diagram-missing-e11.json
13. tools/exemplar-quarantine/fixtures/exemplar-rules.json

### risks_and_limits

1. Patterns are single-line comment-aware regexes (not a full parser): a multi-line empty catch spanning lines is intentionally out of scope and documented as a #12 check-synthesis concern
2. boxes/diagram-*.json schema was not readable from this worktree; the overlay sidecar reads only nodes[].id and never mutates the diagram, so schema drift degrades to a crt_nodes_missing warning rather than a failure
3. Fixture counts are a fixture contract: if the builder edits fixture content it must update test.mjs goldens and golden_census_target together

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
