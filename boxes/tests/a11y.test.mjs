import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModules, BOXES_DIR } from "./helpers.mjs";

const html = fs.readFileSync(path.join(BOXES_DIR, "..", "boxes-and-arrows.html"), "utf8");
const css = fs.readFileSync(path.join(BOXES_DIR, "style.css"), "utf8");
const appJs = fs.readFileSync(path.join(BOXES_DIR, "app.js"), "utf8");
const renderJs = fs.readFileSync(path.join(BOXES_DIR, "render.js"), "utf8");
const BA = loadModules(["model", "kinds", "geometry", "routing", "render-links", "export"]);

test("canvas, toast, view strip and announcer have roles and live regions", () => {
  assert.match(html, /<svg id="canvas"[^>]*role="application"[^>]*aria-label="Diagram canvas"[^>]*tabindex="-1"/);
  assert.match(html, /<div id="toast"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="view-announcer"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="view-strip"[^>]*role="region"[^>]*aria-label="View state"/);
  assert.match(css, /\.sr-only\s*\{/);
});

test("link groups get accessible labels from endpoint names", () => {
  const state = {
    nodes: [
      { id: 1, type: "card", header: "C31", text: "Cause" },
      { id: 2, type: "gate", text: "AND" },
      { id: 3, type: "card", header: null, crtId: null, text: "Tail" }
    ]
  };
  assert.equal(BA.linkAria({ source: 1, target: 2 }, state), "Link C31 to AND");
  assert.equal(BA.linkAria({ source: 2, target: 3 }, state), "Link AND to #3");
  assert.match(renderJs + fs.readFileSync(path.join(BOXES_DIR, "render-links.js"), "utf8"),
    /attr\("role", "img"\)/);
  assert.match(fs.readFileSync(path.join(BOXES_DIR, "render-links.js"), "utf8"),
    /attr\("aria-label", d => linkAria\(d, byId\)\)/);
});

test("view changes feed the live announcer once per state change", () => {
  assert.match(appJs, /function announceViewIfChanged\(/);
  assert.match(appJs, /live\.textContent = viewAnnouncementText\(\)/);
  assert.match(appJs, /Folded \$\{nodeLabel\(node\)\} \(\+\$\{count\}\)/);
  assert.match(appJs, /Isolated \$\{/);
  assert.match(appJs, /Showing all cards/);
});

test("Escape returns focus to the canvas and focus rings are visible", () => {
  assert.match(appJs, /canvas\.focus\(\{ preventScroll: true \}\)/);
  assert.match(appJs, /function handleEscape\(\) \{[\s\S]*?focusCanvas\(\);/);
  assert.match(css, /button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible, summary:focus-visible/);
  assert.match(css, /outline:\s*2px solid var\(--accent\)/);
});

test("Tab keeps native order on controls and only hands off from canvas/body", () => {
  assert.match(appJs, /if \(active && active !== document\.body && active !== el\("canvas"\)\) return false;/);
});

test("prefers-reduced-motion is honored by CSS and zoom transitions", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(renderJs, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/);
  assert.match(renderJs, /function applyZoom\(next, duration\)/);
  assert.equal((renderJs.match(/svg\.transition\(\)\.duration\(/g) || []).length, 1,
    "only applyZoom contains a d3 transition; callers go through applyZoom");
  assert.match(renderJs, /svg\.call\(zoom\.transform, next\)/);
});
