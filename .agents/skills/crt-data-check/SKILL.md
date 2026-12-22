---
name: crt-data-check
description: Check the NODES, EDGES and OPEN data in a single-file CRT page (index.html) after any edit to entities, links or open reservations. Use before reporting a tree change as done, and after any scripted edit to the data arrays.
---

# CRT data check

Run this after every change to the tree's data, before looking at the drawing:

```
node .agents/skills/crt-data-check/scripts/check.mjs index.html
```

It exits 1 and lists the problems if any of these fail:

- every link names two existing nodes, and no link appears twice;
- every link has all fields filled: `ifText`, `because`, and the 8 reservation keys `en ca cl ad su pe rv ta`;
- every `OPEN` key matches a link (a removed link leaves a stale `OPEN` entry behind);
- every node with 2 or more causes has a `join` label;
- every node that is not a UDE causes something and reaches a UDE through forward links;
- every node has a `falsify` field;
- every static `data-goto="ID"` in the prose points to an existing node;
- the `DOT_HINT` signature matches the links. If it doesn't, re-run `tools/dot-layout.py` (see `crt-graph-layout`).

The first line prints the counts. Compare them with any count written in prose. The Method tab once said "Twelve symptoms" after a thirteenth was added. Where the page can compute a count (`udes.length`), make it compute it instead of hard-coding it.

## Wording warnings

The script also prints warnings that do not fail the run, because a tree can be
sound with a thin field and a red build teaches people to ignore it:

- an `ifText` that does not start with "If";
- an `rv` that is a placeholder ("Reverse: none plausible") rather than a
  reverse test;
- an `su` that is one word ("Sufficient."), where `clr-audit` asks what else
  must be present for the effect;
- an open reservation whose `me` never says what observation removes the link
  (`settling-measurement`);
- a node `text` that carries its own cause ("so", "because", "therefore"),
  which is `entity-formulation` rule 6.

Fix them when you touch the link; do not leave them to accumulate.

## Syntax check

The page has two script blocks: d3 is inlined first, then the app. A regex that grabs
from the first `<script>` to the last `</script>` spans both and fails. Extract the last
block instead, from the `<script>` after the d3 comment to the final `</script>`, then
run `node --check` on it.

## Then the browser

The script does not run the page. After it passes:

1. Reload `file:///.../index.html` with chrome-devtools MCP and read `list_console_messages`. The page logs `bad edge` for unknown nodes, and a broken string in a render function stops every tab after it.
2. Open the tab you edited and look at it. A table row added in JS string concatenation can be missing its closing `' +`, and only the page shows that.

## Editing the data

Make large edits with a Python script that asserts each pattern matched exactly once before it writes. Links end in `},` followed by a newline, not `}`. A regex for `}\n` matched nothing, and only the assert caught it. Keep a copy of the file from before the first edit, so you can diff the whole session.
