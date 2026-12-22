import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BOXES_DIR } from "./helpers.mjs";

const css = fs.readFileSync(path.join(BOXES_DIR, "style.css"), "utf8");
const appJs = fs.readFileSync(path.join(BOXES_DIR, "app.js"), "utf8");
const rootBlock = css.match(/:root \{([\s\S]*?)\n\}/)[1];
const darkBlock = css.match(/html\.dark \{([\s\S]*?)\n\}/)[1];

function tokens(block) {
  const map = {};
  for (const line of block.split("\n")) {
    const m = line.match(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/i);
    if (m) map[m[1]] = m[2].trim();
  }
  return map;
}
const light = tokens(rootBlock);
const dark = tokens(darkBlock);

function rgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function luminance(c) {
  const lin = c.map(v => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
function blend(fg, bg, alpha) {
  return fg.map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)));
}

test("UI colours live in a small semantic token set with a dark override", () => {
  const required = ["--bg", "--surface", "--surface-2", "--text", "--text-muted", "--text-faint",
    "--border", "--border-strong", "--accent", "--accent-soft", "--accent-border",
    "--danger", "--danger-text", "--danger-soft", "--warn-bg", "--warn-text", "--warn-border",
    "--success", "--success-soft", "--success-text", "--backdrop", "--shadow-1", "--shadow-2",
    "--radius-1", "--radius-2"];
  for (const key of required) assert.ok(light[key], `light token ${key}`);
  for (const key of ["--bg", "--surface", "--surface-2", "--text", "--text-muted", "--text-faint",
    "--border", "--border-strong", "--accent", "--accent-soft", "--accent-border",
    "--danger", "--danger-text", "--danger-soft", "--warn-bg", "--warn-text", "--warn-border",
    "--success", "--success-soft", "--success-text", "--backdrop", "--shadow-1", "--shadow-2"]) {
    assert.ok(dark[key], `dark token ${key}`);
  }
  assert.ok(Object.keys(light).length <= 30, `root token count ${Object.keys(light).length}`);
  assert.ok(Object.keys(dark).length <= 30, `dark token count ${Object.keys(dark).length}`);
  assert.equal(light["--radius-1"], "6px");
  assert.equal(light["--radius-2"], "10px");
  assert.equal(light["--bg"], "#f8f9fb");
  assert.equal(light["--surface"], "#ffffff");
  assert.equal(dark["--bg"], "#0f172a");
  assert.equal(dark["--surface"], "#1e293b");
});

test("dark mode switches UI tokens and filters only card colours", () => {
  // Every rule that flips colours targets cards or card swatches, and only in dark mode.
  for (const rule of css.match(/[^{}]*\{[^}]*invert\s*\([^}]*\}/g) || []) {
    const selectors = rule.slice(0, rule.indexOf("{")).replace(/\/\*[\s\S]*?\*\//g, "").split(",").map(s => s.trim()).filter(Boolean);
    for (const s of selectors) assert.match(s, /^html\.dark .*(node|ghosts|swatch|card-surface)/, `invert only on dark cards: ${s}`);
  }
  assert.ok(!/html\.dark\s*\{[^}]*filter\s*:/i.test(darkBlock), "html.dark has no filter property");
  assert.ok(/\.link\.selected\s*\{[^}]*filter:\s*drop-shadow\(0 0 2px var\(--accent\)\)/s.test(css));
});

test("all CSS colour literals outside the token blocks use variables", () => {
  let rest = css.replace(/:root \{[\s\S]*?\n\}/, "").replace(/html\.dark \{[\s\S]*?\n\}/, "");
  const literals = rest.split("\n").filter(line => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(line));
  assert.deepEqual(literals, [], `UI declarations outside root/dark must use tokens:\n${literals.join("\n")}`);
});

test("focus, selection, text and disabled controls have readable contrast in both themes", () => {
  // Light focus 4.91, dark focus 9.90; disabled text 3.52 light / 4.66 dark.
  for (const [name, t] of [["light", light], ["dark", dark]]) {
    const bg = rgb(t["--bg"]);
    const surface = rgb(t["--surface"]);
    const focus = rgb(t["--accent"]);
    const selection = rgb(t["--accent"]);
    const text = rgb(t["--text"]);
    const muted = rgb(t["--text-muted"]);
    assert.ok(contrast(focus, bg) >= 4.5, `${name} focus ring contrast ${contrast(focus, bg).toFixed(2)}`);
    assert.ok(contrast(selection, bg) >= 4.5, `${name} selected node contrast ${contrast(selection, bg).toFixed(2)}`);
    assert.ok(contrast(text, surface) >= 7, `${name} text contrast ${contrast(text, surface).toFixed(2)}`);
    assert.ok(contrast(muted, surface) >= 4.5, `${name} muted text contrast ${contrast(muted, surface).toFixed(2)}`);
    const alpha = Number(t["--disabled-opacity"] || light["--disabled-opacity"]);
    assert.ok(alpha >= 0.55, `${name} disabled opacity ${alpha}`);
    const disabled = blend(text, surface, alpha);
    assert.ok(contrast(disabled, surface) >= 2.9, `${name} disabled button contrast ${contrast(disabled, surface).toFixed(2)}`);
  }
  assert.ok(contrast(rgb(light["--accent"]), rgb(light["--bg"])) >= 4.5, "light selected-link glow contrast");
  assert.ok(contrast(rgb(dark["--accent"]), rgb(dark["--bg"])) >= 7, "dark selected-link glow contrast");
});

test("theme choice persists in localStorage", () => {
  assert.match(appJs, /THEME_KEY\s*=\s*"boxes-and-arrows:theme"/);
  assert.match(appJs, /localStorage\.setItem\(THEME_KEY/);
  assert.match(appJs, /localStorage\.getItem\(THEME_KEY\)/);
  assert.match(appJs, /document\.documentElement\.classList\.toggle\("dark"/);
});
