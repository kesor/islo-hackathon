(function (BA) {
const { connectionPoint, pointInNode, getSize } = BA;
/* Cubic edge routing that tries a few bends and avoids boxes. */


function sampleCubic(p0, c1, c2, p1, steps = 6) {
  const pts = [];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p1.x;
    const y = mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p1.y;
    pts.push({ x, y });
  }
  return pts;
}

function splinePath(link, source, target, nodes) {
  if (!source || !target) return "";
  const p1 = connectionPoint(source, target);
  const p2 = connectionPoint(target, source);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const base = Math.min(dist * 0.35, 100);
  const perpX = -dy / dist;
  const perpY = dx / dist;
  const exclude = new Set([source.id, target.id]);

  // only nodes near the corridor between the endpoints can be hit
  const margin = 330;
  const minX = Math.min(p1.x, p2.x) - margin;
  const maxX = Math.max(p1.x, p2.x) + margin;
  const minY = Math.min(p1.y, p2.y) - margin;
  const maxY = Math.max(p1.y, p2.y) + margin;
  const nearby = [];
  for (const n of nodes) {
    if (exclude.has(n.id)) continue;
    const s = getSize(n);
    if (n.x + s.w / 2 < minX || n.x - s.w / 2 > maxX ||
        n.y + s.h / 2 < minY || n.y - s.h / 2 > maxY) continue;
    nearby.push(n);
  }

  let best = null;
  let bestScore = Infinity;
  const tries = [0, 45, -45, 95, -95, 150, -150];
  for (const off of tries) {
    const c1x = p1.x + (dx / dist) * base + perpX * off;
    const c1y = p1.y + (dy / dist) * base + perpY * off;
    const c2x = p2.x - (dx / dist) * base + perpX * off;
    const c2y = p2.y - (dy / dist) * base + perpY * off;
    let score = 0;
    if (nearby.length) {
      const samples = sampleCubic(p1, { x: c1x, y: c1y }, { x: c2x, y: c2y }, p2);
      for (const p of samples) {
        for (const n of nearby) {
          if (pointInNode(p.x, p.y, n, 6)) score += 3;
          else if (pointInNode(p.x, p.y, n, 20)) score += 1;
        }
      }
    }
    score += Math.abs(off) * 0.02;
    if (score < bestScore) {
      bestScore = score;
      best = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
      if (score === 0) break;
    }
  }
  return best || `M${p1.x},${p1.y} L${p2.x},${p2.y}`;
}
Object.assign(BA, { splinePath });
})(window.BA = window.BA || {});
