import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModules, BOXES_DIR } from "./helpers.mjs";

const BA = loadModules(["commands", "help"]);
const commands = BA.createCommands(new Proxy({}, { get: () => () => {} }));
const model = BA.buildHelpModel(commands.list);
const rows = model.flatMap(section => section.rows);
const allText = rows.map(r => `${r.keys.join(" ")} ${r.desc}`).join("\n");

test("help model lists fold, isolate, show all and reveal with keys", () => {
  assert.match(allText, /Fold or expand/i);
  assert.match(allText, /Show only the card.s causes and effects/i);
  assert.match(allText, /Reveal every folded branch/i);
  assert.match(allText, /Reveal, select and centre the card/i);
  const keySets = rows.map(r => r.keys.join(" "));
  assert.ok(keySets.includes("c"), "fold key c from command");
  assert.ok(keySets.includes("Shift+C"), "isolate key Shift+C from command");
  assert.ok(keySets.some(k => /Show all/i.test(k)), "show all key");
  assert.ok(keySets.some(k => /Enter in Find/i.test(k)), "reveal key");
});

test("every command in the registry has help text and keys", () => {
  for (const cmd of commands.list) {
    assert.ok(cmd.help, `command ${cmd.id} has help metadata`);
    assert.ok(Array.isArray(cmd.help.keys) && cmd.help.keys.length, `command ${cmd.id} help keys`);
    assert.ok(cmd.help.desc && cmd.help.desc.length > 8, `command ${cmd.id} help desc`);
    if (cmd.kbd) {
      assert.ok(cmd.help.keys.some(k => k === cmd.kbd || k.includes(cmd.kbd)),
        `command ${cmd.id} toolbar key ${cmd.kbd} appears in help keys ${cmd.help.keys.join(", ")}`);
    }
  }
});

test("every toolbar command appears in the help model", () => {
  const mentioned = new Set();
  for (const section of BA.HELP_SECTIONS) {
    for (const row of section.rows) {
      if (row.command) mentioned.add(row.command);
    }
  }
  for (const cmd of commands.list) {
    if (cmd.toolbar) assert.ok(mentioned.has(cmd.id), `toolbar command ${cmd.id} has a help row`);
  }
  for (const block of BA.HELP_SECTIONS) {
    for (const row of block.rows) {
      if (row.command) {
        const cmd = commands.byId.get(row.command);
        assert.ok(cmd, `help row command ${row.command} exists`);
        assert.ok(cmd.help, `help row command ${row.command} has help`);
      }
    }
  }
});

test("footer key hints name a real key and word for every selection context", () => {
  const html = fs.readFileSync(path.join(BOXES_DIR, "..", "boxes-and-arrows.html"), "utf8");
  const footer = html.slice(html.indexOf('<div id="footer">'), html.indexOf('<div id="pull"'));
  assert.match(footer, /id="key-legend"/);
  assert.match(footer, /<button id="btn-help"[^>]*><kbd>\?<\/kbd> keys<\/button>/);
  assert.match(footer, /id="status-text"/);
  assert.equal(/◎|vim modes|graph modes/.test(html), false);
  assert.deepEqual(Object.keys(BA.KEY_HINTS).sort(), ["card", "isolated", "link", "multi", "none", "reviewList", "stale", "suggestion"]);
  assert.ok(BA.KEY_HINTS.isolated.includes("escape"), "inside an isolated branch the footer shows the way back");
  for (const [context, ids] of Object.entries(BA.KEY_HINTS)) {
    for (const id of ids) {
      const cmd = commands.byId.get(id);
      assert.ok(cmd && cmd.kbd && cmd.hint, `${context} hint ${id} has a kbd and a hint word`);
      assert.ok(cmd.bindings.length, `${context} hint ${id} is bound to a key`);
    }
  }
  for (const id of ["move", "find", "palette"]) assert.ok(BA.KEY_HINTS.none.includes(id), `idle footer shows ${id}`);
  for (const id of ["edit", "linkTo", "delete"]) assert.ok(BA.KEY_HINTS.card.includes(id), `card footer shows ${id}`);
  assert.deepEqual(BA.KEY_HINTS.link, ["reverse", "toggleLoop", "delete", "escape"]);
  assert.ok(BA.KEY_HINTS.suggestion.includes("partnerAccept"), "focused ghost footer shows accept");
  assert.ok(BA.KEY_HINTS.suggestion.includes("partnerReject"), "focused ghost footer shows reject");
  assert.ok(BA.KEY_HINTS.suggestion.includes("partnerAcceptAll"), "focused ghost footer shows whole-proposal accept");

  const appJs = fs.readFileSync(path.join(BOXES_DIR, "app.js"), "utf8");
  assert.match(html, /id="toolbar"[^>]*aria-label="Editing"/);
  assert.match(html, /id="meta-toolbar"[^>]*aria-label="File and theme"/);
  assert.match(html, /id="view-toolbar"[^>]*aria-label="View"/);
  assert.ok(!/bar\.appendChild\([^)]*kbd|btn\.appendChild\([^)]*kbd/.test(appJs),
    "toolbar buttons do not repeat key chips");
});

test("vim keys cover gate, legend and undo, and nothing rearranges the cards", () => {
  const keySets = rows.map(r => r.keys.join(" "));
  for (const key of ["g", "m", "u"]) {
    assert.ok(keySets.some(k => k.split(" ").includes(key)), `help shows vim key ${key}`);
  }
  const gate = commands.byId.get("addGate");
  assert.ok(gate.bindings.some(b => b.key === "g"));
  assert.equal(commands.byId.has("layout"), false, "no command moves every card at once");
  // L once meant layout (D14); now it only flags the selected link as closing a loop.
  assert.deepEqual(commands.list.filter(c => c.bindings.some(b => b.key === "L")).map(c => c.id), ["toggleLoop"]);
  const legend = commands.byId.get("legend");
  assert.ok(legend.bindings.some(b => b.key === "m"));
  const undo = commands.byId.get("undo");
  assert.ok(undo.bindings.some(b => b.key === "u" && !b.ctrl));
});

test("sidebar actions sit in a closed Actions menu for mouse use", () => {
  const html = fs.readFileSync(path.join(BOXES_DIR, "..", "boxes-and-arrows.html"), "utf8");
  const panel = html.slice(html.indexOf('<div id="panel">'), html.indexOf('<div id="footer">'));
  assert.match(panel, /<details id="panel-actions"[^>]*>/);
  assert.equal(/<details id="panel-actions"[^>]*\bopen\b/.test(panel), false, "Actions starts closed");
  for (const id of ["btn-panel-fold", "btn-panel-isolate", "btn-panel-delete", "btn-link-delete", "btn-reverse-link"]) {
    assert.ok(panel.includes(`id="${id}"`), `${id} lives in the panel menu`);
  }
  const menuAt = panel.indexOf('id="panel-actions"');
  const deleteAt = panel.indexOf('id="btn-panel-delete"');
  assert.ok(menuAt >= 0 && deleteAt > menuAt);
  assert.match(panel, /id="node-actions"[^>]*style="display:none"/);
});

test("cards and branches section groups fold, isolate and show all", () => {
  const section = model.find(s => s.title === "Cards and branches");
  assert.ok(section, "Cards and branches section exists");
  const text = section.rows.map(r => `${r.keys.join(" ")} ${r.desc}`).join("\n");
  assert.match(text, /fold/i);
  assert.match(text, /isolate/i);
  assert.match(text, /Show all|Reveal every folded branch/i);
  const move = model.find(s => s.title === "Move & select");
  assert.ok(move);
  const moveText = move.rows.map(r => `${r.keys.join(" ")} ${r.desc}`).join("\n");
  assert.equal(/hover card|Fold or expand/i.test(moveText), false);
});

test("keys route to the intended command, including vim aliases and modifiers", () => {
  const route = (key, mods = {}) => {
    const event = { key, code: mods.code || "", ctrlKey: !!mods.ctrl, metaKey: false, altKey: !!mods.alt, shiftKey: !!mods.shift };
    const match = BA.findCommandBinding(commands, event);
    return match ? [match.command.id, match.binding.arg] : null;
  };
  assert.deepEqual(route("ArrowLeft"), ["move", "left"]);
  assert.deepEqual(route("ArrowLeft", { shift: true }), ["extend", "left"]);
  assert.deepEqual(route("ArrowLeft", { alt: true }), ["nudge", "left"]);
  // macOS reports Alt+h as "˙"; the physical key still nudges.
  assert.deepEqual(route("˙", { alt: true, code: "KeyH" }), ["nudge", "left"]);
  assert.deepEqual(route("h", { alt: true, code: "KeyH" }), ["nudge", "left"]);
  // Dvorak: the key that types "d" sits where QWERTY has h; Alt+d is not a nudge,
  // and the key that types "h" (QWERTY's j) nudges left like plain h moves left.
  assert.equal(route("d", { alt: true, code: "KeyH" }), null);
  assert.deepEqual(route("h", { alt: true, code: "KeyJ" }), ["nudge", "left"]);
  assert.deepEqual(route("r", { ctrl: true }), ["redo", undefined]);
  assert.equal(route("R", { ctrl: true, shift: true }), null, "Ctrl+Shift+R stays the browser's hard reload");
  assert.deepEqual(route("r"), ["reverse", undefined]);
  assert.deepEqual(route("x"), ["delete", undefined]);
  assert.deepEqual(route(":", { shift: true }), ["palette", undefined]);
  assert.deepEqual(route("a"), ["linkTo", undefined]);
  assert.deepEqual(route("A", { shift: true }), ["linkFrom", undefined]);
  assert.deepEqual(route("a", { ctrl: true }), ["selectAll", undefined]);
  assert.deepEqual(route("N", { shift: true }), ["searchNext", -1]);
});

test("cheatsheet splits its sections, in order, into three non-empty columns", () => {
  const columns = BA.helpColumns(model);
  assert.equal(columns.length, 3);
  assert.ok(columns.every(col => col.length > 0));
  assert.deepEqual(columns.flat().map(s => s.title), model.map(s => s.title));
});
