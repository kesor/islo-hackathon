(function (BA) {
const { getSize, rectsOverlap } = BA;
/* First placement of an imported CRT, whose cards have no positions: causes
   on the left, effects on the right, the way arrows point. There is no layout
   command; once cards exist, only the user moves them. */


function autoLayout(nodes, links, { colGap = 150, rowGap = 30 } = {}) {
  if (!nodes.length) return;
  const ids = new Set(nodes.map(n => n.id));
  const out = new Map();
  const inc = new Map();
  nodes.forEach(n => { out.set(n.id, []); inc.set(n.id, []); });
  for (const l of links) {
    if (!ids.has(l.source) || !ids.has(l.target) || l.source === l.target) continue;
    out.get(l.source).push(l.target);
    inc.get(l.target).push(l.source);
  }

  // Rank = longest path from a source along cause -> effect links, so sources
  // sit in column 0 on the left. A cycle breaks its back edge at the visiting
  // guard instead of recursing forever.
  const memo = new Map();
  const visiting = new Set();
  function rankOf(id) {
    if (memo.has(id)) return memo.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    let r = 0;
    for (const s of inc.get(id) || []) {
      r = Math.max(r, rankOf(s) + 1);
    }
    visiting.delete(id);
    memo.set(id, r);
    return r;
  }

  const ranks = new Map();
  let maxRank = 0;
  for (const n of nodes) {
    const r = rankOf(n.id);
    ranks.set(n.id, r);
    if (r > maxRank) maxRank = r;
  }

  const cols = Array.from({ length: maxRank + 1 }, () => []);
  const orderIndex = new Map();
  nodes.forEach((n, i) => {
    cols[ranks.get(n.id)].push(n);
    orderIndex.set(n.id, i);
  });

  // light barycenter ordering to reduce crossings
  const neighbors = new Map();
  nodes.forEach(n => neighbors.set(n.id, new Set()));
  for (const l of links) {
    if (!ids.has(l.source) || !ids.has(l.target) || l.source === l.target) continue;
    neighbors.get(l.source).add(l.target);
    neighbors.get(l.target).add(l.source);
  }
  function reorder(col) {
    col.sort((a, b) => {
      const ba = bary(a), bb = bary(b);
      if (ba !== bb) return ba - bb;
      return orderIndex.get(a.id) - orderIndex.get(b.id);
    });
  }
  function bary(n) {
    let sum = 0, count = 0;
    for (const other of neighbors.get(n.id)) {
      if (orderIndex.has(other)) { sum += orderIndex.get(other); count++; }
    }
    return count ? sum / count : orderIndex.get(n.id) || 0;
  }
  for (let iter = 0; iter < 3; iter++) {
    const ascending = iter % 2 === 0;
    const seq = ascending ? cols : [...cols].reverse();
    for (const col of seq) {
      reorder(col);
      col.forEach((n, i) => orderIndex.set(n.id, i));
    }
  }

  // sizes
  const sizes = new Map();
  nodes.forEach(n => sizes.set(n.id, getSize(n)));

  let xCursor = 0;
  for (let r = 0; r <= maxRank; r++) {
    const col = cols[r];
    if (!col.length) continue;
    const colW = Math.max(...col.map(n => sizes.get(n.id).w));
    const totalH = col.reduce((s, n) => s + sizes.get(n.id).h, 0) + rowGap * (col.length - 1);
    let y = -totalH / 2;
    for (const n of col) {
      const size = sizes.get(n.id);
      n.x = xCursor + colW / 2;
      n.y = y + size.h / 2;
      y += size.h + rowGap;
    }
    xCursor += colW + colGap;
  }
}

/* Fit transform for visible nodes inside the usable canvas rectangle. barReserve
   keeps the cards clear of the bars along the top and bottom edges. */
function fitBounds(nodes, view, rect, { pad = 70, barReserve = 48 } = {}) {
  const visible = nodes.filter(n => !view || !view.visibleNodeIds || view.visibleNodeIds.has(n.id));
  if (!visible.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of visible) {
    const s = getSize(n);
    minX = Math.min(minX, n.x - s.w / 2);
    maxX = Math.max(maxX, n.x + s.w / 2);
    minY = Math.min(minY, n.y - s.h / 2);
    maxY = Math.max(maxY, n.y + s.h / 2);
  }
  const width = maxX - minX + pad * 2;
  const height = maxY - minY + pad * 2;
  const scale = Math.max(0.05, Math.min(rect.width / width, (rect.height - barReserve * 2) / height, 1.5));
  const tx = rect.width / 2 - ((minX + maxX) / 2) * scale;
  const ty = rect.height / 2 - ((minY + maxY) / 2) * scale;
  return { scale, tx, ty, minX, minY, maxX, maxY, width, height };
}

function findFreeSpot(nodes, size, desiredX, desiredY, direction = 0) {
  const candidate = { x: desiredX, y: desiredY, w: size.w, h: size.h };
  const hits = (x, y) => {
    const box = { x, y, w: size.w, h: size.h };
    for (const n of nodes) {
      const s = getSize(n);
      if (rectsOverlap(box, { x: n.x, y: n.y, w: s.w, h: s.h }, 22)) return true;
    }
    return false;
  };
  if (!hits(desiredX, desiredY)) return { x: desiredX, y: desiredY };
  const signs = direction < 0 ? [-1, 1] : [1, -1];
  for (let i = 1; i <= 12; i++) {
    for (const sign of signs) {
      const y = desiredY + sign * i * (direction ? 60 : 90);
      if (!hits(desiredX, y)) return { x: desiredX, y };
    }
  }
  return { x: desiredX, y: desiredY };
}
function pushNeighbors(nodes, active, { gap = 18, maxDepth = 2, maxMoves = 30 } = {}) {
  if (!active) return 0;
  const byId = new Map(nodes.map(n => [n.id, n]));
  const queue = [{ id: active.id, depth: 0 }];
  const visited = new Set([active.id]);
  let moves = 0;
  while (queue.length && moves < maxMoves) {
    const { id, depth } = queue.shift();
    if (depth > maxDepth) continue;
    const a = byId.get(id);
    if (!a) continue;
    const sa = getSize(a);
    for (const b of nodes) {
      if (b.id === a.id || b.id === active.id) continue;
      const sb = getSize(b);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const halfX = (sa.w + sb.w) / 2 + gap;
      const halfY = (sa.h + sb.h) / 2 + gap;
      const overlapX = halfX - Math.abs(dx);
      const overlapY = halfY - Math.abs(dy);
      if (overlapX <= 0 || overlapY <= 0) continue;
      // move the other card the least distance needed to clear the overlap
      if (overlapX < overlapY) {
        const dir = dx === 0 ? (b.id > a.id ? 1 : -1) : Math.sign(dx);
        b.x += dir * overlapX;
      } else {
        const dir = dy === 0 ? (b.id > a.id ? 1 : -1) : Math.sign(dy);
        b.y += dir * overlapY;
      }
      moves++;
      if (depth + 1 <= maxDepth && !visited.has(b.id) && visited.size < 60) {
        visited.add(b.id);
        queue.push({ id: b.id, depth: depth + 1 });
      }
      if (moves >= maxMoves) break;
    }
  }
  return moves;
}

Object.assign(BA, { autoLayout, fitBounds, findFreeSpot, pushNeighbors });
})(window.BA = window.BA || {});
