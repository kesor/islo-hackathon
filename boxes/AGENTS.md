# Working on the Boxes and Arrows editor

The editor is `boxes-and-arrows.html` (repository root) plus everything in `boxes/`.
The rest of the repository (`index.html`, `pitch.md`, `research/`, `reviews/`) is the CRT
and pitch work; the editor imports and exports `diagram-*.json` only and never reads or
writes `index.html`.

Read before changing behaviour:

- [`BEHAVIOUR.md`](BEHAVIOUR.md): what the editor must do, rule by rule.
- [`DESIGN.md`](DESIGN.md): how it must look and feel, and why, with the decision log.
- [`README.md`](README.md): modules, data flow, the command registry, undo, checks.

## What the owner wants

- **Keyboard first, vim style.** Every new action gets a command in `commands.js` with a
  key, so it reaches the keyboard, the `:` list, the footer hints and the `?` cheatsheet
  at once. A mouse-only control is a bug. Esc always steps back one layer.
- **Supply formula for every message.** The user is trying to do X and is blocked by Y;
  offer the smallest Z that unblocks them. A disabled control or refusal toast names the
  cause and the next step. Put extras behind a disclosure, not in front of the user.
- **Lean, readable code.** Reuse the existing helper or table (`commands.js`,
  `KIND_STYLE`, `computeView`, `toolModel`, `arrowNav`, `iconSvg`, `withCard`) instead of
  adding a parallel one. No new layers, flags or one-use abstractions.
- **Consistency over decoration.** Controls that do similar jobs share size, icon set
  (Lucide via `iconSvg`) and key labels. Nothing overlaps or clips without a reason.
- **No destructive bulk actions.** Card positions are the user's. Do not add auto-layout
  or anything else that moves or rewrites many cards at once without an explicit,
  undoable request.

## Constraints

- No build step and no bundler. Each file is an IIFE adding to `window.BA`, loaded by a
  classic `<script>` tag in `boxes-and-arrows.html` in dependency order.
- The only external scripts are d3 and Lucide from CDNs. Do not add dependencies.
- Pure modules (graph, view, kinds, store, layout, geometry) stay free of DOM.

## Running and checking

Serve the repository root and open the editor:

```sh
node boxes/serve.mjs          # from the repository root; python3 -m http.server 8000 also works
# http://localhost:8000/boxes-and-arrows.html
```

Every change:

```sh
for f in boxes/*.js; do node --check "$f"; done
node --test boxes/tests/*.test.mjs      # Node 24: pass the glob, not the directory
```

Browser flow checks (`boxes/tests/flow-checks.mjs`, nine scenarios with real CDP mouse
and key events) need a Chrome with remote debugging. **Use a throwaway Chrome, never the
owner's.** The owner's own Chrome listens on port 9229, which is also the default in
`cdp-client.mjs`, and the flow checks clear `localStorage` and load fixtures into the
page, destroying unexported work.

```sh
google-chrome --headless=new --remote-debugging-port=9333 \
  --user-data-dir=/tmp/ba-chrome-profile --window-size=1440,900 about:blank &
curl -s -X PUT "http://127.0.0.1:9333/json/new?http://localhost:8000/boxes-and-arrows.html"
CDP_PORT=9333 node boxes/tests/flow-checks.mjs
```

In scratch scripts, set `process.env.CDP_PORT` before importing `cdp-client.mjs` (it
reads the port at import time), and call `Network.enable` before
`Network.setCacheDisabled`, or Chrome runs stale cached scripts. Stop the throwaway
Chrome when done.

UI changes need a look, not just tests: capture screenshots at 1440×900 and 1024×700,
light and dark, of every state you touched (card, gate, link and multi-select panels,
open menus, the footer row), and check for overlaps and clipped text. Keep screenshots
and scratch files under `.amp/in/`, which is git-ignored locally.

## Tests

- Node tests check behaviour through the public `BA` functions with the fixtures in
  `boxes/tests/fixtures/` (`diagram1.json`, `diagram2.json`, `demo.json`). Do not test
  source text with regexes or private call order.
- A bug fix gets one regression test that fails without the fix. Keyboard, focus,
  pointer and layout behaviour belongs in `flow-checks.mjs`; extend an existing scenario
  before adding one.
- `node boxes/tests/bench-view.mjs` times `computeView` on 500 nodes when a change could
  affect view performance.

## Documentation

- `BEHAVIOUR.md` describes what the editor does now, `DESIGN.md` how it looks and feels.
  When either changes, update the rule there in the same commit; do not append "update"
  notes.
- A choice between real alternatives gets a row in the decision log (`DESIGN.md` §8) with
  what was rejected and why. Take the next free number; a number is never reused, and a
  reversed decision's row is replaced by the new one, which says what it replaces.
- `tests/design-doc.test.mjs` compares the kind table, colour tokens, key numbers and `§`
  references with the code. When it fails, decide which side is right before editing. Name
  the file in a reference to another document (`DESIGN.md` §6.4); a bare `§` means the
  same file.
- Do not commit task lists, review write-ups, run logs or test-count records. Git history
  and commit messages are the record of what changed and why.
- A feature that is not built yet gets its own proposal file, marked as a proposal at the
  top (for example `PAIR.md`). When it ships, move its rules into `BEHAVIOUR.md` and
  `DESIGN.md` and delete the proposal, so no finished plan is left for the next person to follow.
- Help text lives in each command's `help` entry; the cheatsheet must fit three columns
  without scrolling from 1280×800 up, so keep descriptions to one or two short lines.

## Delivery

- Split work into logical commits with messages that say what changed for the user and
  why.
- Pushing to `origin/main` needs the owner's explicit approval.
