---
name: causal-graph-html
description: Build a single-file HTML causal graph with clickable nodes and edges, CLR audits, filters and focus mode. Use when a cause-and-effect map must be readable and shareable offline, or when an existing graph needs its data model, panels, or validation fixed.
---

# Single-file causal graph

One HTML file, no network, no build step. Nodes are HTML boxes, edges are SVG
paths, a panel shows the claim. Layout geometry is covered in `crt-graph-layout`;
this skill covers the data model, the app shell, and the traps.

## Data model

Two arrays and a map.

```js
NODES = [{ id, type, text, ev, falsify, join }]
EDGES = [{ from, to, ifText, because, cl, en, ca, ad, su, rv, pe, ta, loop }]
OPEN  = { 'FROM>TO': { keys, weak, me } }
```

The field order on an edge follows `clr-audit` (clarity first, tautology last).
The panel renders whatever order the `CLR` array holds, so reordering the list
reorders every panel without touching the edge records.

- `type`: ude, effect, root, condition, constraint. Colour and label come from it.
- `ev`: how to check the entity on this team. `falsify`: what would show it is
  absent. Both are panel content, not decoration.
- `join`: `joint`, `contrib` (sum) or `alt` (either); see `crt-construction`
  step 5. Shown as a tag when a node has more than one cause.
- `OPEN`: open reservations, keyed by link. `keys` are the CLR keys still
  unclosed, `me` is the measurement that would settle them (see
  `settling-measurement`). Copied onto each edge at load as `e.open`; drives
  the amber dashed edge style and the filter. A separate map keeps the
  reservations reviewable in one place.
- `loop`: true on the link that closes a reinforcing loop, as the argument
  states it. Layout treats these as the backward links (`crt-graph-layout`).

Assign edge ids at load (`L01`, `L02`, ...) instead of writing them. Renumbering
then costs nothing.

## Render pipeline

Ranking, ordering, placement, ports and routing are in `crt-graph-layout`.
Causes sit at the bottom, so a link leaves the top of its cause and enters the
bottom of its effect. Render the boxes before placing them in y and measure their
heights, because node text wraps.

## Interaction that earns its place

- **Click a node**: panel with text, evidence, falsifier, causes, effects.
- **Click an edge**: the if/then, the assumption, and the eight checks with their
  source tags. This is the reason to build the app instead of a picture.
- **Focus mode**: dim everything more than two hops from the selection. At 40
  nodes the fitted overview is a haze; focus mode is how the graph is read.
- **Filters**: by node type, and "only edges with an open reservation".
- **Search**: a text filter that dims non-matches.

## Validation

Run `crt-data-check` after every edit to the arrays. It covers the data and
says what to check in the browser afterwards.

## Traps

- **Measuring hidden nodes gives zero height.** If the graph is inside a hidden
  tab, render after the tab becomes visible. A layout built while hidden is
  broken and will not repair itself.
- **Apostrophes in single-quoted JS strings.** Use the typographic apostrophe or
  escape it. One unescaped `'` breaks the whole file.
- **Double escaping.** `&rarr;` passed through an HTML escaper renders as text.
  Escape first, then insert entities, or use the character.
- **Node text in a fixed-width box.** Long text changes height and can push a
  layer into the next. Measure, do not assume.
- **A marker per edge.** Define three arrow markers at most (normal, highlight,
  loop) and switch the `marker-end` attribute.
- **No CDN.** One file that needs the network is not one file.

## Size guidance

Past 25 nodes the fit view stops being readable and the app becomes a reading
tool, not a poster. That is fine. Say so in the interface: a "fit" button and a
focus hint, not a claim that the overview is legible.
