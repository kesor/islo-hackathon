(function (BA) {
/* Card sizing (with real text wrapping), connection ports, hit tests. */

const BODY_FONT = "13px system-ui, -apple-system, sans-serif";
const HEADER_FONT = "600 12px system-ui, -apple-system, sans-serif";
const LINE_H = 13 * 1.4;
const PAD_X = 12;
const PAD_Y = 10;
const HEADER_H = 28;
const BORDER = 1; // card border inside the box (box-sizing: border-box)
const MIN_W = 140;
const MAX_W = 320;
const MIN_BODY_H = 40;
const BADGE_GUTTER = 44; // two screen-space badge slots, right padding of header cards
const COMPACT_THRESHOLD = 0.55;

let ctx = null;
function measure(text, font) {
  if (typeof document === "undefined") return text.length * 7;
  if (!ctx) {
    const c = document.createElement("canvas");
    ctx = c.getContext("2d");
  }
  ctx.font = font;
  return ctx.measureText(text).width;
}

const sizeCache = new Map();

function wrapParagraph(text, maxWidth, font) {
  if (!text) return [""];
  // preserve runs of spaces roughly by splitting on spaces but keeping words
  const words = text.split(/\s+/).filter(w => w.length);
  if (!words.length) return [""];
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (measure(trial, font) <= maxWidth || !line) {
      if (measure(trial, font) > maxWidth && !line) {
        // very long single word: hard-split
        let rest = word;
        while (rest.length > 1 && measure(rest, font) > maxWidth) {
          let cut = rest.length;
          while (cut > 1 && measure(rest.slice(0, cut), font) > maxWidth) cut--;
          lines.push(rest.slice(0, cut));
          rest = rest.slice(cut);
        }
        line = rest;
      } else {
        line = trial;
      }
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function getSize(node) {
  if (node.type === "gate") {
    const len = (node.text || "AND").length;
    const r = Math.max(22, Math.min(36, 14 + len * 3.2));
    return { w: r * 2, h: r * 2, r, headerH: 0 };
  }
  const key = `${node.width == null ? "" : node.width}\u0000${node.header || ""}\u0000${node.text || ""}`;
  const hit = sizeCache.get(key);
  if (hit) return hit;

  const text = node.text || "";
  const header = node.header || "";
  const paragraphs = text.split("\n");
  let natural = 0;
  for (const p of paragraphs) natural = Math.max(natural, measure(p, BODY_FONT));
  if (header) natural = Math.max(natural, measure(header, HEADER_FONT));

  let w;
  if (node.width != null && Number.isFinite(Number(node.width)) && Number(node.width) > 0) {
    w = Math.max(80, Math.min(1600, Math.round(Number(node.width))));
  } else {
    w = Math.max(MIN_W, Math.min(MAX_W, Math.ceil(natural + (PAD_X + BORDER) * 2)));
  }
  // The text wraps inside the border and the padding, exactly as rendered.
  const innerW = w - (PAD_X + BORDER) * 2;
  let lineCount = 0;
  for (const p of paragraphs) lineCount += wrapParagraph(p, innerW, BODY_FONT).length;
  const bodyH = Math.max(MIN_BODY_H, Math.ceil(lineCount * LINE_H + (PAD_Y + BORDER) * 2));
  const size = { w, h: (header ? HEADER_H : 0) + bodyH, headerH: header ? HEADER_H : 0, r: 0 };
  if (sizeCache.size > 2000) sizeCache.clear();
  sizeCache.set(key, size);
  return size;
}

function connectionPoint(node, toward) {
  const size = getSize(node);
  const cx = node.x;
  const cy = node.y;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  const dist = Math.hypot(dx, dy) || 1;

  if (node.type === "gate") {
    const r = size.r;
    return { x: cx + (dx / dist) * r, y: cy + (dy / dist) * r };
  }

  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  const halfW = size.w / 2;
  const halfH = size.h / 2;

  if (absDx * halfH > absDy * halfW) {
    const x = cx + (dx > 0 ? halfW : -halfW);
    const y = cy + (absDx ? dy / absDx : 0) * halfW;
    return { x, y: Math.max(cy - halfH, Math.min(cy + halfH, y)) };
  } else {
    const y = cy + (dy > 0 ? halfH : -halfH);
    const x = cx + (absDy ? dx / absDy : 0) * halfH;
    return { x: Math.max(cx - halfW, Math.min(cx + halfW, x)), y };
  }
}

function pointInNode(px, py, node, pad = 8) {
  const s = getSize(node);
  if (node.type === "gate") {
    const dx = px - node.x, dy = py - node.y;
    return Math.hypot(dx, dy) < s.r + pad;
  }
  return px > node.x - s.w / 2 - pad && px < node.x + s.w / 2 + pad &&
         py > node.y - s.h / 2 - pad && py < node.y + s.h / 2 + pad;
}

function rectsOverlap(a, b, pad = 0) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w + pad * 2 &&
         Math.abs(a.y - b.y) * 2 < a.h + b.h + pad * 2;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
Object.assign(BA, {
  getSize, connectionPoint, pointInNode, rectsOverlap, escapeHtml,
  PAD_X, PAD_Y, HEADER_H, LINE_H, MIN_W, MAX_W, BADGE_GUTTER, BORDER,
  COMPACT_THRESHOLD
});
})(window.BA = window.BA || {});
