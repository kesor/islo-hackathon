// Paste as the `function` of chrome-devtools evaluate_script with the Tree tab open.
// Assumes the globals in index.html: NODES, EDGES, LAYOUT {pos, items, routes, crossings, W, rows}.
() => {
  const {pos} = LAYOUT;
  const row = id => LAYOUT.items[id].row;
  const up = EDGES.filter(e => !e.loop && pos[e.to].y < pos[e.from].y).length;
  const loopsDown = EDGES.filter(e => e.loop && pos[e.to].y > pos[e.from].y).length;

  const over = [];
  document.querySelectorAll('#edges g.edge path.vis').forEach(p => {
    const g = p.parentNode, L = p.getTotalLength();
    for (let i = 0; i <= L; i += 4){
      const pt = p.getPointAtLength(i);
      const hit = NODES.find(n => n.id !== g.dataset.from && n.id !== g.dataset.to &&
        pt.x > pos[n.id].x + 1 && pt.x < pos[n.id].x + pos[n.id].w - 1 &&
        pt.y > pos[n.id].y + 1 && pt.y < pos[n.id].y + pos[n.id].h - 1);
      if (hit){ over.push(g.dataset.e + ' over ' + hit.id); return; }
    }
  });

  const num = s => s.match(/-?[\d.]+/g).map(Number);
  const onBox = (x, y, b) => x >= b.x - 0.5 && x <= b.x + b.w + 0.5 && y >= b.y - 0.5 && y <= b.y + b.h + 0.5;
  const offPort = [];
  EDGES.forEach(e => {
    const d = num(LAYOUT.routes[e.id].d), h = num(LAYOUT.routes[e.id].head);
    if (!onBox(d[0], d[1], pos[e.from])) offPort.push(e.id + ' start');
    const J = LAYOUT.junctors && !e.loop && LAYOUT.junctors[e.to];
    if (J ? Math.abs(Math.hypot(h[0] - J.x, h[1] - J.y) - J.r) > 0.6 : !onBox(h[0], h[1], pos[e.to])) offPort.push(e.id + ' tip');
  });

  const span = EDGES.reduce((s, e) => s + Math.abs(row(e.from) - row(e.to)), 0);
  let length = 0, corners = 0;
  document.querySelectorAll('#edges g.edge path.vis').forEach(p => {
    length += p.getTotalLength();
    corners += (p.getAttribute('d').match(/Q/g) || []).length;
  });
  return {source: LAYOUT.rows.source, forwardUp: up, loopsDown, over, offPort, span,
          rowCrossings: LAYOUT.crossings, length: Math.round(length),
          cornersBeyondEnds: corners - 2 * EDGES.length, width: Math.round(LAYOUT.W)};
}
