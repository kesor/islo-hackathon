---
name: crt-graph-layout
description: Lay out and fix the drawing of a Current Reality Tree (CRT) or any other cause-and-effect graph rendered as HTML boxes plus SVG links. Use when arrows point against the tree's direction, links run over boxes, links leave or enter boxes at odd sides, a node sits far from its only cause, the graph has too many crossings, or the user asks to use Graphviz/dot to optimise the layout. Covers ranking, ordering, x placement, port choice, routing of reinforcing loops, measurements to check the result, and reader-facing interaction fixes.
---

# CRT graph layout

Learned on `index.html` in the att-pitch repo: 62 entities, 116 links, 8 of them reinforcing loops. The layout code lives between the `layout:start` and `layout:end` markers of that file's script. Rows and in-row order come from `tools/layout-opt.mjs`, which reads that section, climbs over rank and order, and writes the result into `DOT_HINT`. Read both before changing either.

## Direction

A CRT reads bottom-up: causes at the bottom, undesirable effects (UDEs) at the top. Pick that once and make every part of the drawing agree with it.

- A forward link leaves the **top** border of its cause and enters the **bottom** border of its effect, so its arrowhead points up.
- The original bug: rows were drawn bottom-up, but every link left the bottom of its cause and entered the top of its effect. All 72 forward links U-turned and looked backwards. Check port sides against row direction before touching anything else.
- Links flagged `loop` in the data (reinforcing loops) are the only ones allowed to point down. Keep them as the backward links. A smaller set of links that breaks every cycle may exist; on this tree 4 would do, `E2>E3`, `U5>U2`, `C5>U8`, `U6>E19`. Those are main cause-and-effect links, though, so reversing them misstates the argument. Use the data's loop flags, not a computed minimum feedback set.
- Say the direction in the legend ("causes at the bottom, effects above").

## Pipeline (layered, Sugiyama style)

1. **Rank** (assign rows). Constraint: every forward link goes from a lower row to a higher one; every loop link goes from a higher row to a lower one. Keep the loop constraint during any rebalancing. Without it a loop's ends can land in the same row, and the waypoint loop in step 2 never ends. `tools/layout-opt.mjs` starts from the last hint (or from `tools/dot-layout.py`'s dot ranking), moves one entity a row up or down, and keeps the move when the whole drawing gets cheaper. Empty rows are opened next to crowded ones and filled by the next rerank pass; a row is only kept if the filled drawing beats the one without it.
   - Longest-path ranking drops every cause to the lowest row it can reach and stretches links.
   - Moving one node at a time to the median of the rows its links want got 195 row-steps of total link length. It stops at local optima.
   - Push moves fix that: move a node one row up or down, push any neighbour that would end up out of order, and keep the move if total length falls. This reached 182, the exact optimum.
   - The exact optimum is an LP: minimise Σ(r_from − r_to) subject to r_from − r_to ≥ 1. `scripts/rank_lp.py` solves it. Graphviz `dot` also reaches it, because it ranks with network simplex.
2. **Waypoints.** Split each link that spans more than one row into one small placeholder item per row it crosses (10 px wide). They take part in ordering and x placement, so long links get space between boxes instead of being drawn over them.
3. **Order within rows.** Barycentre sweeps up and down (40 passes, keep the best), then adjacent-swap transposition. That got 85 crossings. Random restarts got 83 at best and cost 2.2 s for 12 runs, so they were not worth it. `dot`'s order got 66.
4. **x placement.** Repeat: set each item's wanted x to the mean of its neighbours in the rows above and below. Then place the row as close to those wanted x values as possible while keeping minimum gaps, using weighted pool-adjacent-violators (isotonic regression after subtracting the cumulative gaps).
   - The run of waypoints between two cards is a **channel**. Its width comes from the links that pass through it: `2·BOX_MARGIN + k·LANE_SPACE` for `k` links, so a bundle gets a lane each instead of stacking on one point. `rowGaps()` in index.html computes this from the row order, so it costs no extra pass.
   - Weighting waypoints more heavily did **not** straighten links; it widened the graph.
5. **Straighten long links.** After placement, snap each run of waypoints on a link to one shared x, wherever every row it crosses has room between the neighbouring items. Longest links first, 4 rounds. This cut sideways steps from 84 to 30.
6. **Ports.** Pick the attachment point on each border per link:
   - Spread the ports along the side, each as close as possible to the x of the item at its other end (the next waypoint, or the far box's centre), keeping order and a minimum spacing (26 px top and bottom, 16 px on the sides).
   - Clamp port k into `[lo + k·gap, hi − (n−1−k)·gap]`. This keeps ports on the border and preserves order and spacing. Shifting the whole group left and then right does not work: when ports pull toward both ends, the second shift undoes the first. That put two of U1's ports past its right corner.
   - A loop leaves from the **bottom** of its source and enters the **top** of its target, so its arrowhead points down. Its start shares the bottom border with the incoming cause arrows, and its end shares the top border with the outgoing effect arrows. Ordering each border's ports by where their links go keeps them from crossing at the box.
   - Side ports for loops were tried first and dropped at the user's request. They needed extra routing, and a loop entering a box from the side read worse than one coming down into its top.
7. **Routing.** Route links separately from the waypoints. Waypoints space the boxes, but a line drawn through them steps sideways wherever neighbouring waypoints push each other, even with no box in the way. R3 → U8 had 9 such steps.
   - In each row a link crosses, it must pass through a gap between real boxes, at least 14 px from either box. When leaving its own row it stays above (or below) its own box; the same applies entering its target's row.
   - Pull the link taut through those gaps: move each free point onto the straight line between its neighbours, clamped to its gap, and repeat until nothing moves. The result is the shortest path through the gaps, so the link bends only at box corners.
   - Gap choice per row: start with the gap the link's waypoint was ordered into, which keeps the crossing-reduced order. Then, longest links first, switch a link to the gaps nearest the straight line between its ends if that makes it shorter without adding crossings with the other links. Measured on this tree: waypoint gaps only, 66 crossings and 38,274 px; nearest-to-straight gaps only, 72 crossings and 37,020 px; the combined rule, 65 crossings and 37,924 px.
   - Links pulled through the same gap meet at the same box corner. Give each its own lane, in the order they arrive, and fix it there before the final pull. Lane spacing is `clamp(channel width / (lanes − 1), 12, 24)` px, so a wide channel separates its links and a narrow one still clears `BOX_MARGIN`.
   - Every link starts and ends with a 16 px vertical segment, so it visibly leaves the top of the cause and arrives at the bottom of the effect.
   - Draw straight segments with rounded corners (36 px radius, capped at half of each adjoining segment). Drop points where the direction changes by under about 3°. Shifting lanes by a pixel or two otherwise shows up as a wobble.
   - Never route a link sideways inside a row; it crosses the next box. (A side-port loop, E13 → E18, ran over U5.)
   - Stop the line 9 px short of the tip and draw the arrowhead as a separate path inside the link's `<g>`, so CSS colours it with the link. SVG markers do not follow hover or selection colours.
   - Run ports and routing twice: the second pass orders ports by where each routed link actually goes, not by its waypoint.

## Junctors (AND / SUM circles)

Plain arrows into a box read as "each cause alone is enough" (OR), which is the CRT convention and Flying Logic's default. Causes that only work together need a visible join:
- **AND** (`join: 'joint'`, or no join): all causes are needed.
- **SUM** (`join: 'contrib'`): the causes add up and none alone is enough.
- **OR** (`join: 'alt'`): no circle; plain arrows plus an "OR" tag on the box.

On this tree, 5 nodes are AND, 20 are SUM and 0 are OR. Without circles, all 20 SUM nodes read as OR.

Drawing:
- Place the circle (radius 13) 34 px below the effect's bottom border, at the effect's single bottom port for that group. The port is placed using the mean of where its cause links come from.
- Each cause link aims at the circle's centre and is cut back to the rim. The arrowhead follows the last segment's direction, so arrows meet the circle at different points instead of stacking.
- A short stem with an arrowhead runs from the circle up into the effect.
- Each cause link keeps its own ID, CLR verdict and open-reservation style. The stem and circle belong to the effect: clicking either opens the effect, and they take the cause or effect colour in focus mode.
- Loop links into such a node skip the junctor and enter the top border.

## What Flying Logic does

Flying Logic (Arciem LLC) is a Java desktop app. Its license, section 3(b), allows reverse-engineering, except to get around the registration key. It also says copyright law prohibits derivative works, so study it but do not copy its code. Findings from `flying_logic.jar` in the Windows installer (an install4j payload; carve the embedded zip at its end-of-central-directory record):
- Layout is yWorks yFiles for Java, the incremental hierarchic (layered) layouter, wrapped by `com.arciem.graph.layout.YFilesIncrementalLayoutEngine`. yFiles is commercial. The closest open-source equivalent is ELK Layered (Eclipse Layout Kernel; `elkjs` on npm).
- `ReversalMarkLayerer` reverses the links the user marked as back edges, the same role as `loop` here. `SwapLayersLayerer` implements "Bias" (push nodes toward the start or end of the flow). There are also a compactness factor and an orientation setting (CRTs use bottom to top).
- Junctors are ordinary nodes in the graph (vertex `type` is `junctor`), so yFiles lays them out in their own layer. Back edges are drawn thicker in blue. No layout positions are saved; files are laid out again on open.

## What the layout optimiser charges

`tools/layout-opt.mjs` is a hill climb over rank and order. It prices a drawing as:

- **horizontal travel**: the sideways distance between consecutive items along every link;
- **vertical run**: `ROW_PITCH` (200 px) per row a link spans;
- **wiggle**: a link that moves one way and then back pays twice the shorter leg plus 120, so an overshoot is more expensive than stopping short;
- **crossings**: `PRICE_CROSS` (500) per waypoint-graph crossing;
- **crowding**: `CROWD_PRICE` (8000) per card above `CROWD_MAX` (5) squared, which is what makes a row of 9 cards split;
- **rows**: `PRICE_ROW` (0 by default) per row, on top of the vertical run.

Knobs are environment variables, so a run can be retuned without editing the file:

```
ROW_PITCH=400 PRICE_CROSS=900 CROWD_MAX=4 node tools/layout-opt.mjs --write
```

Ranking by row span alone (what Graphviz does) leaves cards with no effects stranded in the middle of a crowded row, and links that travel half the canvas sideways in one band. The crowding and travel terms are what fix that. Raising `PRICE_CROSS` trades shorter links for fewer crossings; on this tree 500 keeps the drawn crossing count near the row-span layout's while cutting drawn length by about a sixth and width by about a third.

## Manual arrangement

Readers can drag a card anywhere in two dimensions, and the links that touch it follow. A moved card is no longer on a row, so the row router cannot place its links:

- Ports are chosen by the link's direction, never by where the two cards happen to be: a forward link leaves the top of its cause and enters the bottom of its effect, a loop link leaves the bottom and enters the top, and a cause enters its junctor circle from below. Choosing the side by the geometry (which border faces the other card) flips arrows the moment a card is dragged past its partner.
- `freeRoute()` draws the link in three parts: a straight run square out of the source border, a spline, a straight run square into the target border. Each run is 22% of the link's length, capped at 40 px, and dropped below 0.5 px: a short link gets a short lead, a very short one gets none. The leads are what make the line look attached to the card; a single cubic from the border bends away from the corner and reads as if the link left at the wrong angle.
- The spline runs through four points (`a1`, `m1`, `m2`, `b1`) as three cubics. The first cubic's leading control arm and the last cubic's trailing arm are pinned along the border normals, so the spline's end tangents are exactly the lead directions: the line continues the lead instead of meeting it at a kink. Measured at the joint, the direction changes by 1.3°.
- The two middle points move sideways by the bow, tried from `0, ±80, ±170, ±270, ±380, ±500`; the first whose 30 samples clear every other card wins. The leads never bow, so perpendicularity is exact at both ends whatever the bow.
- A card that is still inside its row band is NOT given this treatment: `rerouteAll()` re-runs the automatic router with the cards where they are. Nudging all 62 cards by 1 px leaves the drawing unchanged, which is the test to run after touching the drag code. Only a card taken out of its band falls back to the free spline.
- Only links incident to a moved card are computed this way (`applyManualPositions`). Everything else keeps the automatic routing, so the two kinds of line never fight over the same link.
- Junctor circles and their stems move with their card (`updateJunctor`), and the arrow enters the circle from the side the line comes from, not always from below.
- Positions are stored as free x/y in `localStorage` under `crt-manual:<link signature>`, so they survive a reload and are dropped when the links change. `reset layout` clears them.
- d3.drag reports canvas coordinates, but the canvas is scaled and its transform origin is its centre, so those do not map onto layout coordinates. Drag with `start position + (clientX - clientX at pointerdown) / VIEW.z`; absolute canvas coordinates make a card jump away the moment it is picked up.

## The D3 dependency

D3 v7 is inlined in index.html (about 280 KB) so the page still opens from disk with no network. It draws the links: one `<g>` per link, joined by link id, with `d3.line().curve(d3.curveCatmullRom.alpha(0.5))` through the points the router chose. That keeps the router's geometry (no lines over cards) and gives smooth cables instead of corners. D3 also handles the card drag. It does **not** route: `d3.linkVertical` and `d3.forceLink` draw between two points and know nothing about the boxes, so the routing above is still ours.

## Using Graphviz

Graphviz is not installed by default; use nix-shell:

```
nix-shell -p graphviz python3 --run 'python3 tools/dot-layout.py'
nix-shell -p graphviz 'python3.withPackages(ps: [ps.scipy ps.numpy])' --run '...'
```

- Pass loop links to dot **reversed**, written as `to -> from`, so dot ranks them like the data says. Otherwise dot picks its own links to reverse.
- Use `rankdir=BT`. Box size changes spacing only, not dot's ranks or order, so a fixed 340×100 px box is fine and no browser is needed to produce the hint.
- From dot's `-Tjson` output, take only the rows (node y levels) and each row's order. Get waypoint order by sampling each link's spline at every intermediate row's y. Keep your own x placement, ports and routing. Dot's spline endpoints do not follow the port rules above.
- Bake the result into the page as a small `DOT_HINT` constant between marker comments, together with a signature of the link list. The page must check the signature, check that every link's direction holds, and fall back to its own layout if either check fails, so editing the data without re-running the script still gives a valid drawing.
- Results here: dot rows plus dot order plus this page's placement gave 182 row-steps and 64 drawn crossings, against dot's own drawing at 65.

## When a reader asks why a node is not closer

Check before changing anything. The usual answer is a constraint elsewhere in the graph. C2 → E16 spans 6 rows in every optimal layout:
- C2 causes E1, which starts a chain of about 9 steps, so C2 must be at the bottom.
- E16 sits above its other cause, E18, and its two effects hold it up. Moving it down shortens one link and lengthens two.

Show this with the rows of the node and its neighbours and the LP optimum. The remaining option is to draw extra copies of a node that has no causes next to its far effects. That costs one entity appearing in several places, so offer it rather than doing it.

## Checks to run after every change

Run them in the browser (chrome-devtools MCP, `evaluate_script`). `scripts/browser-checks.js` has them as one function. Report the numbers.

- Forward links pointing up / loop links pointing down: should be 72 / 6 here.
- Links passing over a box that is not one of their ends: sample each path every 4–6 px with `getPointAtLength`; should be 0.
- Every link's start and arrow tip lie on the border of the right box.
- Total link length in row-steps, against the LP optimum.
- Links running over a box that is not one of their ends: 0, including after a drag.
- Drawn crossings: export the sampled paths and run `scripts/crossings.py`. It ignores pairs that share an endpoint, because those are fans, not crossings. Compare with dot's own drawing.
- Corners per link beyond the two vertical end segments (count `Q` commands in the path), total drawn length, and total width.
- Screenshot both the fitted view and 100% zoom around the busiest node. Most port problems show only when zoomed in.

## Reader-facing fixes that helped

- On focus, colour links on the cause side and on the effect side differently (two hops each way), and add both colours to the legend only while a node is focused. On hover, show the node's direct links without dimming the rest.
- Below about 45% zoom, overlay each box's ID in large type; the body text is unreadable at the fitted zoom anyway.
- Add a find box (ID or text, `<datalist>` suggestions), `/` to focus it, `f` to fit, `+`/`-` to zoom, Esc to close.
- Make node IDs in the side panel jump to the node. Opening a link from the panel should centre both of its ends.
- Put a `<title>` on each link with its ID, ends and if-then text.
- Apply type filters and link filters in one function. Two handlers that each set `display` overwrite each other.
- Panning: on pointerdown (left button only) call `preventDefault()`, clear the selection, and add `user-select: none` to the body until pointerup or pointercancel. Otherwise dragging across the side panel selects its text.
- Do not hard-code the header height when sizing the stage. The header wraps to different heights at different widths, which pushed the legend off screen; measure the header and set a CSS variable. `fitView` measures the toolbar and the legend the same way: both float over the drawing, and fitting to the whole stage puts the top row behind the toolbar.
