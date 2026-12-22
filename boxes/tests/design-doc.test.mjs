import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModules, BOXES_DIR, TESTS_DIR } from "./helpers.mjs";

/* DESIGN.md and BEHAVIOUR.md repeat a few facts the code owns. These tests fail
   when the two disagree; which side is right is for a person to decide. */

const BA = loadModules(["model", "kinds", "geometry", "graph", "gesture", "node-tools", "proposal-rules"]);
const read = file => fs.readFileSync(path.join(BOXES_DIR, file), "utf8");
const design = read("DESIGN.md");
const behaviour = read("BEHAVIOUR.md");
const css = read("style.css");

/* The text of one numbered section, up to the next heading of its level or above. */
function section(doc, number) {
  const lines = doc.split("\n");
  const start = lines.findIndex(l => new RegExp(`^#{2,3} ${number.replace(".", "\\.")}\\.? `).test(l));
  assert.ok(start >= 0, `section ${number} exists`);
  const level = lines[start].match(/^#+/)[0].length;
  const length = lines.slice(start + 1).findIndex(l => new RegExp(`^#{1,${level}} `).test(l));
  return lines.slice(start, length < 0 ? undefined : start + 1 + length).join("\n");
}

function tableRows(text) {
  return text.split("\n").filter(l => l.startsWith("|")).slice(2)
    .map(l => l.split("|").slice(1, -1).map(cell => cell.trim()));
}

function cssTokens(selector) {
  const block = css.slice(css.indexOf(`${selector} {`)).split("\n}")[0];
  return Object.fromEntries([...block.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()]));
}

test("the kind table in DESIGN.md §6.4 matches KIND_STYLE", () => {
  const documented = tableRows(section(design, "6.4")).map(row => row.map(c => c.replaceAll("`", "")));
  const actual = BA.CARD_KINDS.map(kind => {
    const s = BA.KIND_STYLE[kind];
    return [kind, BA.KIND_LABELS[kind], s.headerFill, s.fill, s.border];
  });
  assert.deepEqual(documented, actual);
});

test("the token table in DESIGN.md §6.7 names exactly the colour tokens in style.css", () => {
  const documented = tableRows(section(design, "6.7")).flatMap(([names]) => names.match(/--[a-z0-9-]+/g));
  const isColour = value => /^(#|rgba?\()/.test(value);
  const actual = Object.entries(cssTokens(":root")).filter(([, value]) => isColour(value)).map(([name]) => name);
  assert.deepEqual(documented.sort(), actual.sort());
});

test("numbers in the documents match the code", () => {
  const light = cssTokens(":root"), dark = cssTokens("html.dark");
  const tool = `${BA.NODE_TOOL_SLOT_W}×${BA.NODE_TOOL_SLOT_H} px`;
  const facts = [
    [design, "6.2", `zoom ≥ ${BA.COMPACT_THRESHOLD}`],
    [design, "6.6", `more than ${BA.GHOST_LIMIT} items`],
    [design, "6.6", `light \`${light["--partner"]}\``],
    [design, "6.6", `dark \`${dark["--partner"]}\``],
    [design, "6.9", `\`--radius-1\` (${light["--radius-1"].replace("px", " px")})`],
    [design, "6.9", `\`--radius-2\` (${light["--radius-2"].replace("px", " px")})`],
    [design, "6.9", `${tool} with a ${BA.NODE_TOOL_GAP} px gap`],
    [behaviour, "3", `below zoom ${BA.COMPACT_THRESHOLD}`],
    [behaviour, "4.3", `${BA.BADGE_GUTTER} px header`],
    [behaviour, "5.3", `after ${BA.DRAG_THRESHOLD} screen pixels`],
    [behaviour, "5.5", tool],
    [behaviour, "5.10", `at most ${BA.MAX_INPUTS} inputs`]
  ];
  for (const [doc, number, phrase] of facts) {
    const text = section(doc, number).replace(/\s+/g, " ");
    assert.ok(text.includes(phrase), `§${number} should say "${phrase}"`);
  }
});

test("every § reference points to a section that exists", () => {
  const headings = Object.fromEntries(fs.readdirSync(BOXES_DIR).filter(f => f.endsWith(".md"))
    .map(f => [f, new Set([...read(f).matchAll(/^#{2,3} (\d+(?:\.\d+)?)\.? /gm)].map(m => m[1]))]));
  const files = [
    ...fs.readdirSync(BOXES_DIR).filter(f => /\.(md|js|css)$/.test(f)).map(f => path.join(BOXES_DIR, f)),
    ...fs.readdirSync(TESTS_DIR).filter(f => f.endsWith(".mjs") && f !== "design-doc.test.mjs").map(f => path.join(TESTS_DIR, f))
  ];
  const broken = [];
  for (const file of files) {
    const own = path.basename(file);
    // A named document applies to its own number only; a bare § means the same file.
    for (const m of fs.readFileSync(file, "utf8").matchAll(/(?:([A-Z][A-Z-]*\.md)`?\)?\s+)?§\s?(\d+(?:\.\d+)?)/g)) {
      const target = m[1] || own;
      if (!headings[target]?.has(m[2])) broken.push(`${own}: ${target} §${m[2]}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("DESIGN.md and BEHAVIOUR.md never use the same section number, and decisions never share an id", () => {
  const numbers = [...`${design}\n${behaviour}`.matchAll(/^#{2,3} (\d+(?:\.\d+)?)\.? /gm)].map(m => m[1]);
  assert.equal(new Set(numbers).size, numbers.length);
  const ids = tableRows(section(design, "8")).map(row => row[0]);
  assert.equal(new Set(ids).size, ids.length);
});
