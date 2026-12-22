import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModules, installStorage, BOXES_DIR } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "graph", "store", "view", "actions", "selection", "files", "demo", "export"]);
const appJs = fs.readFileSync(path.join(BOXES_DIR, "app.js"), "utf8");

test("store.save returns false and records the error on quota failure, then recovers", () => {
  const storage = installStorage();
  const store = new BA.Store();
  store.loadState(BA.normalizeState({ nodes: [{ id: 1, type: "card", text: "x" }], links: [] }), BA.emptyView());
  const calls = [];
  store.onSave = (ok, err) => calls.push({ ok, error: err });
  const originalSet = storage.setItem;
  storage.setItem = () => {
    const err = new Error("QuotaExceededError");
    err.name = "QuotaExceededError";
    throw err;
  };
  assert.equal(store.save(), false);
  assert.equal(store.lastSaveError.name, "QuotaExceededError");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].ok, false);
  assert.equal(calls[0].error, store.lastSaveError);

  storage.setItem = originalSet;
  assert.equal(store.save(), true);
  assert.equal(store.lastSaveError, null);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].ok, true);
  assert.equal(calls[1].error, null);
});

test("invalid import text reports the reason without touching anything else", () => {
  assert.throws(() => BA.parseImportText("{ broken json"), /JSON|Unexpected|Expected/i);
  assert.throws(() => BA.parseImportText('{"foo": 1}'), /no nodes/i);
  assert.throws(() => BA.parseImportText("hello world"), /Unrecognized file/i);
});

test("import errors carry the picked file name", () => {
  assert.match(appJs, /throw new Error\(`\$\{file\.name\}: \$\{err && err\.message \? err\.message : "invalid file"\}`\)/);
  assert.match(appJs, /toast\(err\.message \|\| "Import failed", true\)/);
  const html = fs.readFileSync(path.join(BOXES_DIR, "..", "boxes-and-arrows.html"), "utf8");
  assert.match(html, /id="save-warning"[^>]*>Not saved — export JSON to keep changes</);
  assert.match(appJs, /store\.lastSaveError/);
  assert.match(appJs, /warning\.hidden = !saveFailed/);
  const css = fs.readFileSync(path.join(BOXES_DIR, "style.css"), "utf8");
  assert.match(css, /#save-warning\s*\{/);
  assert.match(appJs, /Current cards, links, folds and isolation will be cleared\. Undo restores them\./);
});
