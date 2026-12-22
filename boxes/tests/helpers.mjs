import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

export const TESTS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const BOXES_DIR = path.resolve(TESTS_DIR, "..");
export const FIXTURES_DIR = path.join(TESTS_DIR, "fixtures");

export function loadFixture(name) {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, name), "utf8"));
}

/* Load classic boxes/*.js scripts into the current Node context. They are
   browser IIFEs that attach their API to window.BA; window is aliased to
   globalThis and nothing DOM-related is touched until a function is called. */
const MODULE_DEPS = {
  pair: ["proposal-rules", "provider", "partner-agent", "partner-views"],
  "partner-views": ["proposal-rules", "provider"],
  "partner-agent": ["proposal-rules", "provider"],
  "proposal-rules": [],
  provider: []
};

export function loadModules(names) {
  globalThis.window = globalThis;
  globalThis.BA = globalThis.BA || {};
  const ordered = [];
  const visit = (name) => {
    const base = name.replace(/\.js$/, "");
    if (ordered.includes(base)) return;
    for (const dep of MODULE_DEPS[base] || []) visit(dep);
    ordered.push(base);
  };
  for (const name of names) visit(name);
  for (const name of ordered) {
    const file = path.join(BOXES_DIR, `${name}.js`);
    const code = fs.readFileSync(file, "utf8");
    vm.runInThisContext(code, { filename: file });
  }
  return globalThis.BA;
}

export function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    clear() { map.clear(); },
    dump() { return Object.fromEntries(map); }
  };
}

export function installStorage(initial = {}) {
  const storage = makeMemoryStorage();
  for (const [k, v] of Object.entries(initial)) {
    storage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  }
  globalThis.localStorage = storage;
  return storage;
}

export function nodeByHeader(doc, header) {
  const node = doc.nodes.find(n => n.header === header || n.crtId === header);
  if (!node) throw new Error(`No node with header ${header}`);
  return node;
}
