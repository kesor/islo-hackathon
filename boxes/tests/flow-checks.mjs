// Scripted Chrome flow checks: ten user flows driven by real CDP mouse and key events.
// Usage: CDP_PORT=9333 node boxes/tests/flow-checks.mjs
// Needs the local server at http://localhost:8000 and a throwaway Chrome with remote
// debugging (see boxes/AGENTS.md). It clears localStorage, so never aim it at a
// browser holding unexported work.

import { connect } from "./cdp-client.mjs";

const BASE = process.env.BASE_URL || "http://localhost:8000";
const results = [];

function assert(cond, message) {
  if (!cond) throw new Error(message);
}
function note(obj) { console.log(JSON.stringify(obj)); }

const c = await connect();
await c.send("Network.enable");
await c.send("Network.setCacheDisabled", { cacheDisabled: true });
await c.send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });

async function loadFixture(name) {
  await c.evaluate(`(async () => {
    const d = await (await fetch('/boxes/tests/fixtures/${name}')).json();
    const l = BA.normalizeSaved(d);
    const saved = Object.assign({}, l.document, { version: 3, view: l.view });
    localStorage.setItem('boxes-and-arrows:v3', JSON.stringify(saved));
  })()`);
  await c.reload(`${BASE}/boxes-and-arrows.html`);
  await c.sleep(750); // let initial Fit finish
}

async function typeText(text) {
  for (const ch of text) {
    await c.send("Input.insertText", { text: ch });
    await c.sleep(20);
  }
}

async function nodeCenter(id) {
  return c.evaluate(`(() => {
    const g = document.querySelector('g.node[data-node-id="${id}"]');
    if (!g) return null;
    const r = g.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
}

async function clickNode(id) {
  const p = await nodeCenter(id);
  assert(p, `node ${id} is visible to click`);
  await c.click(p.x, p.y);
  await c.sleep(120);
  return p;
}

async function hoverNode(id) {
  const p = await nodeCenter(id);
  assert(p, `node ${id} is visible to hover`);
  await c.mouse("mouseMoved", p.x, p.y);
  await c.sleep(180);
  return p;
}

async function clickTool(action) {
  const r = await c.evaluate(`(() => {
    const bar = document.querySelector('#node-tools-layer .node-tools-overlay:not([hidden])');
    if (!bar) return null;
    const btn = bar.querySelector('[data-tool-action="${action}"]');
    if (!btn || btn.disabled) return null;
    const b = btn.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, action: btn.getAttribute('data-tool-action') };
  })()`);
  assert(r, `visible tool ${action} exists`);
  await c.click(r.x, r.y);
  await c.sleep(200);
}

async function clickBadge(id) {
  const r = await c.evaluate(`(() => {
    const btn = document.querySelector('#node-tools-layer button[data-fold-target="${id}"]');
    if (!btn) return null;
    const b = btn.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, text: btn.textContent };
  })()`);
  assert(r, `fold badge for ${id} exists`);
  await c.click(r.x, r.y);
  await c.sleep(220);
  return r;
}

async function linkHandleCenter(id) {
  return c.evaluate(`(() => {
    const h = document.querySelector('#node-tools-layer .node-tools-overlay:not([hidden]) [data-tool-action="link"]');
    if (!h || h.getAttribute('data-node-id') !== '${id}') return null;
    const b = h.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  })()`);
}

async function clickButton(id) {
  const r = await c.evaluate(`(() => {
    const el = document.getElementById('${id}');
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, disabled: !!el.disabled };
  })()`);
  assert(r && !r.disabled, `button ${id} is clickable`);
  await c.click(r.x, r.y);
  await c.sleep(120);
}

async function clickMenuItem(label) {
  const r = await c.evaluate(`(() => {
    const item = [...document.querySelectorAll('#file-menu button')].find(b => b.innerText.startsWith(${JSON.stringify(label)}));
    if (!item || item.hidden) return null;
    const b = item.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  })()`);
  assert(r, `file menu item ${label} is clickable`);
  await c.click(r.x, r.y);
  await c.sleep(120);
}

async function clickLinkPath(source, target) {
  const r = await c.evaluate(`(() => {
    const l = BA.store.state.links.find(l => l.source === ${source} && l.target === ${target});
    if (!l) return null;
    const p = document.querySelector('g.link-group[data-link-id="' + l.id + '"] .link-hit');
    if (!p) return null;
    const pt = p.getPointAtLength(p.getTotalLength() / 2);
    const m = p.getScreenCTM();
    return { id: l.id, x: pt.x * m.a + pt.y * m.c + m.e, y: pt.x * m.b + pt.y * m.d + m.f };
  })()`);
  assert(r, `link ${source}->${target} has a hit path`);
  await c.click(r.x, r.y);
  await c.sleep(150);
  return r;
}

async function setFileInput(selector, filePath) {
  await c.send("DOM.enable");
  const { root } = await c.send("DOM.getDocument", { depth: -1 });
  const { nodeId } = await c.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  assert(nodeId, `file input ${selector} exists`);
  await c.send("DOM.setFileInputFiles", { nodeId, files: [filePath] });
  await c.sleep(300);
}

async function runScenario(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, pass: true, detail });
    console.log(`PASS ${name}${detail ? " :: " + JSON.stringify(detail) : ""}`);
  } catch (err) {
    results.push({ name, pass: false, detail: err.message });
    console.log(`FAIL ${name} :: ${err.message}`);
  }
}

/* 1. Explain E20 in 20 seconds. */
await runScenario("1-explain-E20", async () => {
  await loadFixture("diagram1.json");
  // Fold E31 first so it is a nested fold inside E20's branch.
  await hoverNode(42);
  await clickTool("fold");
  let foldedState = await c.evaluate(`({ folded: BA.store.view.folded.slice(), strip: document.getElementById('view-strip').innerText })`);
  assert(foldedState.folded.includes(42), `E31 folded first: ${JSON.stringify(foldedState)}`);
  assert(/Folded: E31 ×/.test(foldedState.strip), `strip shows E31 +3: ${foldedState.strip}`);

  // Record E20 title geometry before folding it.
  const titleBefore = await c.evaluate(`(() => {
    const g = document.querySelector('g.node[data-node-id="22"]');
    const fo = g.querySelector('foreignObject div');
    const header = fo.firstElementChild;
    const r = header.getBoundingClientRect();
    return { html: header.outerHTML, x: r.x, y: r.y, w: r.width, h: r.height };
  })()`);

  // Fold E20 in one hover click.
  await hoverNode(22);
  const btn = await c.evaluate(`(() => {
    const bar = document.querySelector('#node-tools-layer .node-tools-overlay:not([hidden])');
    const b = bar && bar.querySelector('[data-tool-action="fold"]');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: b.getAttribute('aria-label') };
  })()`);
  assert(btn, "E20 fold tool visible on hover");
  await c.click(btn.x, btn.y);
  await c.sleep(220);
  const afterFold = await c.evaluate(`({
    view: BA.store.view,
    strip: document.getElementById('view-strip').innerText,
    visible: document.querySelectorAll('g.node').length,
    status: document.getElementById('status-text').innerText,
    title: (() => {
      const g = document.querySelector('g.node[data-node-id="22"]');
      const header = g.querySelector('foreignObject div').firstElementChild;
      const r = header.getBoundingClientRect();
      return { html: header.outerHTML, x: r.x, y: r.y, w: r.width, h: r.height };
    })()
  })`);
  assert(afterFold.view.folded.includes(22), "E20 folded");
  assert(/Folded: E20 ×/.test(afterFold.strip), `strip shows Folded E20 ×: ${afterFold.strip}`);
  assert(afterFold.visible === 32, `32 visible cards after E20 fold, got ${afterFold.visible}`);
  const chipInfo = await c.evaluate(`(() => { const chip = [...document.querySelectorAll('#view-strip .view-chip.fold')].find(b => b.innerText.includes('E20')); return { title: chip ? chip.title : null, announcer: document.getElementById('view-announcer').innerText }; })()`);
  assert(chipInfo.title === "Expand E20 (13 hidden)", `chip title names hidden count: ${chipInfo.title}`);
  assert(/Folded E20 \(\+13\)/.test(chipInfo.announcer), `announcer keeps fold count: ${chipInfo.announcer}`);
  assert(afterFold.title.html === titleBefore.html &&
    Math.abs(afterFold.title.x - titleBefore.x) < 0.5 &&
    Math.abs(afterFold.title.y - titleBefore.y) < 0.5 &&
    Math.abs(afterFold.title.w - titleBefore.w) < 0.5 &&
    Math.abs(afterFold.title.h - titleBefore.h) < 0.5,
    `E20 title geometry unchanged: before=${JSON.stringify(titleBefore)} after=${JSON.stringify(afterFold.title)}`);

  // Expand E20 with one click on its badge; E31 must remain folded.
  const badge = await clickBadge(22);
  assert(badge.text === "13", `E20 badge count 13 before expand, got ${badge.text}`);
  const afterExpand = await c.evaluate(`({
    view: BA.store.view,
    strip: document.getElementById('view-strip').innerText,
    e31Visible: !!document.querySelector('g.node[data-node-id="42"]'),
    e31Badge: (() => {
      const b = document.querySelector('#node-tools-layer button[data-fold-target="42"]');
      return b ? b.textContent : null;
    })(),
    title: (() => {
      const g = document.querySelector('g.node[data-node-id="22"]');
      const header = g.querySelector('foreignObject div').firstElementChild;
      const r = header.getBoundingClientRect();
      return { html: header.outerHTML, x: r.x, y: r.y, w: r.width, h: r.height };
    })()
  })`);
  assert(!afterExpand.view.folded.includes(22), "E20 expanded");
  assert(afterExpand.view.folded.includes(42), "E31 fold remains recorded");
  assert(afterExpand.e31Visible, "E31 visible again after expanding E20");
  assert(afterExpand.e31Badge === "3", `E31 badge shows 3 after E20 expand, got ${afterExpand.e31Badge}`);
  assert(/Folded: E31 ×/.test(afterExpand.strip), `strip shows only E31 after expand: ${afterExpand.strip}`);
  assert(afterExpand.title.html === titleBefore.html &&
    Math.abs(afterExpand.title.x - titleBefore.x) < 0.5 &&
    Math.abs(afterExpand.title.y - titleBefore.y) < 0.5,
    "E20 title geometry unchanged after expand");
  return { visibleAfterFold: afterFold.visible, stripAfterExpand: afterExpand.strip, e31Badge: afterExpand.e31Badge };
});

/* 2. Type a new effect. */
await runScenario("2-type-new-effect", async () => {
  await loadFixture("diagram1.json");
  // Double-click a free spot on the canvas to add a card.
  const spot = await c.evaluate(`(() => {
    const nodes = [...document.querySelectorAll('g.node')].map(g => g.getBoundingClientRect());
    const toolbar = document.getElementById('toolbar').getBoundingClientRect();
    const usableRight = window.innerWidth - 410;
    for (let y = 150; y < window.innerHeight - 130; y += 40) {
      for (let x = 40; x < usableRight; x += 40) {
        if (y < toolbar.bottom + 20) continue;
        if (nodes.some(r => x > r.left - 40 && x < r.right + 40 && y > r.top - 40 && y < r.bottom + 40)) continue;
        return { x, y };
      }
    }
    return null;
  })()`);
  assert(spot, "free canvas spot found");
  await c.click(spot.x, spot.y);
  await c.mouse("mousePressed", spot.x, spot.y, { clickCount: 2 });
  await c.mouse("mouseReleased", spot.x, spot.y, { clickCount: 2 });
  await c.sleep(250);
  const created = await c.evaluate(`({ count: BA.store.state.nodes.length, uiPanel: document.getElementById('panel').classList.contains('visible'), selected: (() => { const g = document.querySelector('g.node.selected'); return g ? g.getAttribute('data-node-id') : null; })() })`);
  assert(created.count === 46, `new card created, count=${created.count}`);
  assert(created.selected, "new card selected");

  // Focus header field and type E50 one character at a time.
  await clickButton("prop-header");
  await typeText("E5");
  const midTyping = await c.evaluate(`(() => {
    const n = BA.store.state.nodes[BA.store.state.nodes.length - 1];
    const g = document.querySelector('g.node[data-node-id="' + n.id + '"]');
    const card = g.querySelector('foreignObject > div');
    return {
      id: n.id,
      header: n.header,
      kind: n.kind,
      styleMode: n.styleMode,
      fill: n.fill,
      headerFill: n.headerFill,
      kindMode: document.getElementById('prop-kind').options[0].text,
      panelKind: document.getElementById('prop-kind').value,
      activeSwatch: (() => { const s = document.querySelector('#kind-swatches .kind-swatch.active'); return s ? s.dataset.kind : null; })(),
      renderedFillBg: getComputedStyle(card).backgroundColor,
      panelVisible: document.getElementById('panel').classList.contains('visible')
    };
  })()`);
  await typeText("0");
  const done = await c.evaluate(`(() => {
    const n = BA.store.state.nodes[BA.store.state.nodes.length - 1];
    const g = document.querySelector('g.node[data-node-id="' + n.id + '"]');
    const card = g.querySelector('foreignObject > div');
    const layerOrder = [...g.children].map(e => e.getAttribute('class') || e.tagName.toLowerCase());
    const compactTitle = g.querySelector('foreignObject span');
    return {
      id: n.id,
      header: n.header,
      kind: n.kind,
      styleMode: n.styleMode,
      fill: n.fill,
      headerFill: n.headerFill,
      kindMode: document.getElementById('prop-kind').options[0].text,
      panelKind: document.getElementById('prop-kind').value,
      activeSwatch: (() => { const s = document.querySelector('#kind-swatches .kind-swatch.active'); return s ? s.dataset.kind : null; })(),
      renderedFillBg: getComputedStyle(card).backgroundColor,
      panelVisible: document.getElementById('panel').classList.contains('visible'),
      selected: g.classList.contains('selected'),
      layerOrder,
      compactTitle: compactTitle ? compactTitle.textContent : null,
      compactFont: compactTitle ? parseFloat(getComputedStyle(compactTitle).fontSize) : 0
    };
  })()`);
  assert(done.header === "E50", `header E50 typed, got ${JSON.stringify(done.header)}`);
  assert(done.kind === "effect", `inferred effect kind, got ${done.kind}`);
  assert(done.styleMode === "auto", `auto style, got ${done.styleMode}`);
  assert(done.panelKind === "", `kind selector stays Auto (inferred), got ${JSON.stringify(done.panelKind)}`);
  assert(done.activeSwatch === "effect", `panel swatch marks Effect active, got ${done.activeSwatch}`);
  assert(done.kindMode === "Auto: Effect", `panel Auto option names Effect, got ${done.kindMode}`);
  assert(done.fill === "#fffbeb" && done.headerFill === "#d97706", `effect palette applied, got fill=${done.fill} header=${done.headerFill}`);
  assert(done.renderedFillBg === "rgb(255, 251, 235)", `effect colour rendered, got ${done.renderedFillBg}`);
  const haloLayer = done.layerOrder.indexOf("node-halo card-halo");
  const foLayer = done.layerOrder.findIndex(c => c === "fo");
  assert(done.selected, "new card is selected while its compact title renders");
  assert(haloLayer >= 0 && foLayer > haloLayer, `selected halo paints below compact title: ${done.layerOrder.join(" / ")}`);
  assert(done.compactTitle === "E50", `selected compact card keeps title text, got ${JSON.stringify(done.compactTitle)}`);
  assert(done.compactFont > 13, `selected compact title stays large, got ${done.compactFont}px`);
  assert(midTyping.header === "E5" && midTyping.kind === "effect", `kind inferred while typing prefix E5: ${JSON.stringify(midTyping)}`);
  return { mid: midTyping.header, final: done.header, kind: done.kind, kindMode: done.kindMode, bg: done.renderedFillBg };
});

/* 3. Rename a condition. */
await runScenario("3-rename-condition", async () => {
  await loadFixture("diagram1.json");
  // Find R6 with real keyboard input.
  await c.key("/");
  await c.sleep(120);
  await typeText("R6");
  await c.sleep(120);
  const rows = await c.evaluate(`document.getElementById('find-results').innerText`);
  assert(/R6 \(condition\)/.test(rows), `Find finds R6: ${rows.slice(0, 120)}`);
  await c.key("Enter");
  await c.sleep(450);
  const before = await c.evaluate(`(() => {
    const n = BA.store.state.nodes.find(n => n.header === 'R6 (condition)');
    return n ? { id: n.id, kind: n.kind, styleMode: n.styleMode, fill: n.fill, headerFill: n.headerFill, border: n.border, duplicateShown: !document.getElementById('header-dup').hidden } : null;
  })()`);
  assert(before, "R6 (condition) exists");
  assert(before.kind === "condition", `R6 kind condition before rename, got ${before.kind}`);
  assert(before.styleMode === "auto", `R6 style auto before rename, got ${before.styleMode}`);
  assert(!before.duplicateShown, "no duplicate warning before rename");

  await clickButton("prop-header");
  await c.key("a", { modifiers: 2 });
  await typeText("R60 (condition)");
  await c.sleep(180);
  const after = await c.evaluate(`(() => {
    const n = BA.store.state.nodes.find(n => n.id === ${before.id});
    const dup = document.getElementById('header-dup');
    return {
      header: n.header,
      kind: n.kind,
      styleMode: n.styleMode,
      fill: n.fill,
      headerFill: n.headerFill,
      border: n.border,
      duplicateShown: !dup.hidden && getComputedStyle(dup).display !== 'none',
      duplicateText: dup.innerText,
      kindMode: document.getElementById('prop-kind').options[0].text,
      inputValue: document.getElementById('prop-header').value
    };
  })()`);
  assert(after.header === "R60 (condition)", `header renamed, got ${JSON.stringify(after.header)}`);
  assert(after.kind === "condition", `kind remains condition after rename, got ${after.kind}`);
  assert(!after.duplicateShown, `no duplicate warning after rename: ${after.duplicateText}`);
  assert(after.styleMode === "auto", "style still auto after rename");
  assert(after.fill === before.fill && after.headerFill === before.headerFill && after.border === before.border,
    `style follows condition kind: before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
  // ArrowUp in an auto width steps from the card's drawn width, not from 80.
  const drawn = await c.evaluate(`BA.getSize(BA.store.getNode(${before.id})).w`);
  await clickButton("prop-width");
  await c.key("ArrowUp");
  await c.sleep(150);
  const width = Number(await c.evaluate(`document.getElementById('prop-width').value`));
  assert(Math.abs(width - drawn) <= 20, `ArrowUp steps from the drawn width ${drawn}, got ${width}`);
  return { id: before.id, kind: after.kind, header: after.header, kindMode: after.kindMode, width };
});

/* 4. Connect through a gate. */
await runScenario("4-connect-through-gate", async () => {
  await loadFixture("diagram1.json");
  // The fixture already has C31->gate44 and gate44->E30. Delete both so the
  // drag gesture creates them from scratch.
  for (const [s, t] of [[45, 44], [44, 43]]) {
    const l = await clickLinkPath(s, t);
    await c.key("Delete");
    await c.sleep(180);
    const gone = await c.evaluate(`!BA.store.getLink(${l.id})`);
    assert(gone, `deleted existing link ${s}->${t}`);
  }
  let links = await c.evaluate(`BA.store.state.links.filter(l => (l.source === 45 && l.target === 44) || (l.source === 44 && l.target === 43)).length`);
  assert(links === 0, "both gate links removed before drag test");

  // Drag link handle C31 -> gate 44.
  await clickNode(45);
  let handle = await linkHandleCenter(45);
  assert(handle, "C31 link handle visible after click");
  let target = await nodeCenter(44);
  await c.drag(handle.x, handle.y, target.x, target.y, { steps: 12 });
  await c.sleep(300);
  const first = await c.evaluate(`(() => {
    const l = BA.store.state.links.find(l => l.source === 45 && l.target === 44);
    return l ? { id: l.id, source: l.source, target: l.target } : null;
  })()`);
  assert(first, "drag C31 -> gate 44 created link");
  const renderedFirst = await c.evaluate(`!!document.querySelector('g.link-group[data-link-id="${first.id}"] .link[marker-end]')`);
  assert(renderedFirst, "C31 -> gate 44 arrow rendered");
  const clearPreview = await c.evaluate(`document.querySelector('.link-preview').style.display`);
  assert(clearPreview === "none", "preview cleared after link release");

  // Drag link handle gate 44 -> E30.
  await clickNode(44);
  handle = await linkHandleCenter(44);
  assert(handle, "gate 44 link handle visible after click");
  target = await nodeCenter(43);
  await c.drag(handle.x, handle.y, target.x, target.y, { steps: 12 });
  await c.sleep(300);
  const second = await c.evaluate(`(() => {
    const l = BA.store.state.links.find(l => l.source === 44 && l.target === 43);
    return l ? { id: l.id, source: l.source, target: l.target } : null;
  })()`);
  assert(second, "drag gate 44 -> E30 created link");
  const countArrows = await c.evaluate(`BA.store.state.links.length`);
  assert(countArrows === 35, `link count back to 35 after recreating both, got ${countArrows}`);

  // Reverse the first link in the link panel.
  const hit = await clickLinkPath(45, 44);
  const panel = await c.evaluate(`({ visible: document.getElementById('panel').classList.contains('visible'), actionsOpen: document.getElementById('panel-actions').open, reverseVisible: document.getElementById('btn-reverse-link').checkVisibility(), title: document.getElementById('panel-title').innerText })`);
  assert(panel.visible && panel.title.startsWith("Link "), `link panel opened: ${JSON.stringify(panel)}`);
  assert(!panel.actionsOpen && !panel.reverseVisible, `reverse action hidden until Actions menu opens: ${JSON.stringify(panel)}`);
  const summary = await c.evaluate(`(() => { const r = document.querySelector('#panel-actions > summary').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await c.click(summary.x, summary.y);
  await c.sleep(120);
  const opened = await c.evaluate(`({ open: document.getElementById('panel-actions').open, reverseVisible: document.getElementById('btn-reverse-link').checkVisibility() })`);
  assert(opened.open && opened.reverseVisible, `Actions menu reveals reverse button: ${JSON.stringify(opened)}`);
  await clickButton("btn-reverse-link");
  await c.sleep(250);
  const reversed = await c.evaluate(`(() => {
    const l = BA.store.getLink(${hit.id});
    const oldDir = BA.store.state.links.find(l => l.source === 44 && l.target === 45);
    const newDir = BA.store.state.links.find(l => l.source === 45 && l.target === 44);
    return l ? { id: l.id, source: l.source, target: l.target, oldDir: !!oldDir, newDir: !!newDir } : null;
  })()`);
  assert(reversed && reversed.source === 44 && reversed.target === 45, `link reversed to gate44 -> C31: ${JSON.stringify(reversed)}`);
  assert(!reversed.newDir, "original direction no longer exists");
  assert(reversed.oldDir, "second link gate44 -> E30 unaffected");
  return { first, second, reversed: reversed ? { source: reversed.source, target: reversed.target } : null };
});

/* 5. Find a hidden card. */
await runScenario("5-find-hidden-C31", async () => {
  await loadFixture("diagram1.json");
  await clickNode(22);
  await c.key("c");
  await c.sleep(220);
  let v = await c.evaluate(`({ folded: BA.store.view.folded.slice(), strip: document.getElementById('view-strip').innerText, visible: document.querySelectorAll('g.node').length })`);
  assert(v.folded.includes(22) && v.visible === 32, `E20 folded, visible=${v.visible}`);

  await c.key("/");
  await c.sleep(120);
  await typeText("C31");
  await c.sleep(150);
  const row = await c.evaluate(`(() => {
    const r = document.querySelector('.find-row.active');
    return r ? { text: r.innerText, hiddenFlag: !!r.querySelector('.flag.hidden'), isoFlag: !!r.querySelector('.flag.iso') } : null;
  })()`);
  assert(row, "C31 search row exists");
  assert(/C31/.test(row.text) && row.hiddenFlag, `C31 row shows hidden flag: ${JSON.stringify(row)}`);
  await c.key("Enter");
  await c.sleep(500);
  const revealed = await c.evaluate(`(() => {
    const selected = document.querySelector('g.node.selected');
    const g = document.querySelector('g.node[data-node-id="45"]');
    const r = g ? g.getBoundingClientRect() : null;
    return {
      folded: BA.store.view.folded.slice(),
      selectedId: selected ? selected.getAttribute('data-node-id') : null,
      visible: document.querySelectorAll('g.node').length,
      status: document.getElementById('status-text').innerText,
      findOpen: document.getElementById('find').classList.contains('visible'),
      rect: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: innerWidth, height: innerHeight } : null
    };
  })()`);
  assert(revealed.selectedId === "45", `C31 selected after Enter, got ${revealed.selectedId}`);
  assert(!revealed.folded.includes(22), "fold hiding C31 expanded by reveal");
  assert(revealed.visible === 45, `all 45 cards visible after reveal, got ${revealed.visible}`);
  assert(!revealed.findOpen, "Find closed after Enter");
  assert(revealed.rect && revealed.rect.left >= 0 && revealed.rect.right <= revealed.rect.width && revealed.rect.top >= 0 && revealed.rect.bottom <= revealed.rect.height,
    `C31 centered/visible after reveal: ${JSON.stringify(revealed.rect)}`);

  // Re-select E20 through Find and fold it again to restore the folded view.
  await c.key("/");
  await c.sleep(120);
  await typeText("E20");
  await c.sleep(150);
  await c.key("Enter");
  await c.sleep(450);
  await c.key("c");
  await c.sleep(220);
  const restored = await c.evaluate(`({ folded: BA.store.view.folded.slice(), strip: document.getElementById('view-strip').innerText, visible: document.querySelectorAll('g.node').length })`);
  assert(restored.folded.includes(22) && restored.visible === 32, `E20 fold restored: ${JSON.stringify(restored)}`);
  return { row: row.text.split("\n")[0], visibleAfterReveal: revealed.visible, stripRestored: restored.strip };
});

/* 6. Walk E30 on a tree with AND and SUM gates. */
await runScenario("6-walk-E30", async () => {
  // diagram2 is a hand-placed copy of part of the CRT; tree-pulled.json has no
  // positions, so any screen drawn from it is a pile of cards.
  await loadFixture("diagram2.json");
  // Walk E30: its AND reads as one sentence; n on a necessity question offers o,
  // which moves the input out in one undo step; + adds a missing cause.
  await c.key("/");
  await c.sleep(120);
  await typeText("E30");
  await c.sleep(150);
  await c.key("Enter");
  await c.sleep(400);
  await c.key("t");
  await c.sleep(500);
  const walkText = () => c.evaluate(`({ open: !document.getElementById('walk').hidden, kind: document.getElementById('walk-kind').innerText, q: document.getElementById('walk-question').innerText, keys: document.getElementById('walk-keys').innerText.replace(/\\s+/g, ' '), cards: document.querySelectorAll('#walk-stage .walk-card').length, active: document.activeElement.id })`);
  const group = await walkText();
  assert(group.open && /C12, C31 together cause E30/.test(group.q) && group.cards === 4, `t opens the E30 reading on its stage: ${JSON.stringify(group)}`);
  await c.key("y");
  await c.sleep(300);
  const nec = await walkText();
  assert(/Take away C12\. Is E30 gone\?/.test(nec.q), `y goes on to necessity: ${nec.q}`);
  await c.key("Enter");
  await c.sleep(200);
  const early = await walkText();
  assert(early.open && early.active === "walk" && /Take away C12/.test(early.q), `Enter before a verdict stays in the walk: ${JSON.stringify(early)}`);
  await c.key("n");
  await c.sleep(150);
  await typeText("C12 alone gives E30 for a general tool");
  await c.key("Enter");
  await c.sleep(300);
  const offered = await walkText();
  assert(/o not needed/.test(offered.keys) && /make SUM/.test(offered.keys), `n offers the necessity repairs: ${offered.keys}`);
  const doubt = await c.evaluate(`BA.store.state.reservations.some(r => r.text === "C12 alone gives E30 for a general tool" && r.category === 5)`);
  assert(doubt, "n saved a necessity doubt");
  const into = `(() => { const s = BA.store.state; const e = s.nodes.find(n => n.header === "E30").id; return s.links.filter(l => l.target === e).map(l => s.nodes.find(n => n.id === l.source)).map(n => n.header || n.gateKind).sort().join(","); })()`;
  await c.key("o");
  await c.sleep(300);
  const outInto = await c.evaluate(into);
  assert(outInto === "C12,C31", `o leaves C12 and C31 as direct causes: ${outInto}`);
  await c.key("Escape");
  await c.sleep(150);
  await c.key("u");
  await c.sleep(200);
  assert(await c.evaluate(into) === "AND", "one u puts the AND back");
  await c.key("t");
  await c.sleep(400);
  for (let i = 0; i < 4 && !/Anything missing/.test((await walkText()).kind); i++) { await c.key("j"); await c.sleep(200); }
  await c.key("+");
  await c.sleep(150);
  await typeText("The team has an engineer with time to build it");
  await c.key("Enter");
  await c.sleep(300);
  const added = await c.evaluate(into);
  assert(added === "AND,", `+ adds a new cause of E30 beside the AND: ${added}`);
  const next = await walkText();
  assert(/cause E30\?/.test(next.q), `the walk reads the new arrow next: ${next.q}`);
  await c.key("Escape");
  await c.sleep(150);
  // C24 with an AND of 7 causes: grouping sorts them two at a time. Five y answers
  // fill the first group (4 is the most a reader judges) and the walk must go on
  // comparing, not crash on a group that has no room left.
  await c.evaluate(`BA.store.commitDocument(d => {
    const e = d.nodes.find(n => n.header === "C24");
    const g = BA.makeNode({ id: d.nextNodeId++, type: "gate", gateKind: "AND", text: "AND", x: e.x, y: e.y + 140 });
    d.nodes.push(g);
    d.links.push(BA.makeLink({ id: d.nextLinkId++, source: g.id, target: e.id }));
    for (let i = 1; i <= 7; i++) {
      const cause = BA.applyAddCause(d, e.id, { text: "Cause " + i });
      d.links.find(l => l.source === cause.id).target = g.id;
    }
  })`);
  await c.key(":");
  await c.sleep(120);
  await typeText("walk C24");
  await c.key("Enter");
  await c.sleep(400);
  for (let i = 0; i < 6; i++) { await c.key("y"); await c.sleep(150); }
  const sorted = await walkText();
  assert(!c.errors().some(e => /groupAnswer|reading '0'/.test(e)) && sorted.open && /Same mechanism|What do these add up to/.test(sorted.q),
    `grouping goes on after the first group is full: ${JSON.stringify(sorted)}`);
  await c.key("Escape");
  await c.sleep(100);
  await c.key("Escape");
  await c.sleep(150);
  return { walk: offered.keys };
});

/* 7. Isolate and fit. */
await runScenario("7-isolate-and-fit", async () => {
  await loadFixture("diagram1.json");
  await clickNode(22);
  await c.key("C", { modifiers: 8 });
  await c.sleep(250);
  const isolated = await c.evaluate(`({
    isolate: BA.store.view.isolate,
    visibleIds: [...document.querySelectorAll('g.node')].map(g => Number(g.getAttribute('data-node-id'))),
    strip: document.getElementById('view-strip').innerText
  })`);
  assert(isolated.isolate === 22, "E20 isolated");
  assert(/Isolated: E20/.test(isolated.strip), `strip shows Isolated: E20: ${isolated.strip}`);
  const visibleSet = new Set(isolated.visibleIds);
  assert(visibleSet.size < 45 && visibleSet.size === 17, `isolate visible count 17, got ${visibleSet.size}`);

  await clickButton("btn-fit");
  await c.sleep(650);
  const fit = await c.evaluate(`(() => {
    const usable = BA.viewport.usableRect;
    const rects = [...document.querySelectorAll('g.node')].map(g => {
      const r = g.getBoundingClientRect();
      return { id: Number(g.getAttribute('data-node-id')), left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    });
    const outside = rects.filter(r => r.left < usable.left - 2 || r.right > usable.right + 2 || r.top < usable.top - 2 || r.bottom > usable.bottom + 2);
    return { count: rects.length, outside, usable, fitLabel: document.getElementById('btn-fit').innerText, scale: d3.zoomTransform(document.getElementById('canvas')).k };
  })()`);
  assert(fit.count === 17, `17 visible groups after isolate/fit, got ${fit.count}`);
  assert(fit.outside.length === 0, `Fit frames visible branch inside usable canvas: outside=${JSON.stringify(fit.outside)} usable=${JSON.stringify(fit.usable)}`);
  return { visible: visibleSet.size, scale: fit.scale };
});

/* 8. Undo boundary. */
await runScenario("8-undo-boundary", async () => {
  await loadFixture("diagram1.json");
  const originalText = await c.evaluate(`BA.store.getNode(22).text`);
  await clickNode(22);
  await c.key("c");
  await c.sleep(220);
  let folded = await c.evaluate(`BA.store.view.folded.slice()`);
  assert(folded.includes(22), "E20 folded before edit");
  const canUndoBefore = await c.evaluate(`BA.store.canUndo()`);
  assert(!canUndoBefore, "folding did not add undo entry");

  await c.key("Enter");
  await c.sleep(180);
  const focused = await c.evaluate(`({ tag: document.activeElement.tagName, id: document.activeElement.id })`);
  assert(focused.id === "prop-text", `Enter focused text field, got ${JSON.stringify(focused)}`);
  await c.key("a", { modifiers: 2 });
  await typeText("EDITED E20");
  await c.sleep(120);
  const edited = await c.evaluate(`BA.store.getNode(22).text`);
  assert(edited === "EDITED E20", `text edited, got ${JSON.stringify(edited)}`);
  await c.key("Escape"); // blur field only
  await c.sleep(80);

  await c.key("z", { modifiers: 2 });
  await c.sleep(250);
  const afterUndo = await c.evaluate(`({
    text: BA.store.getNode(22).text,
    folded: BA.store.view.folded.slice(),
    strip: document.getElementById('view-strip').innerText,
    canUndo: BA.store.canUndo(),
    toast: document.getElementById('toast').innerText
  })`);
  assert(afterUndo.text === originalText, `Ctrl+Z reverts edit only: text=${JSON.stringify(afterUndo.text)}`);
  assert(afterUndo.folded.includes(22), "fold remains after undo");
  assert(!afterUndo.canUndo, "no document undo entries remain");
  assert(/Folded: E20 ×/.test(afterUndo.strip), `fold strip remains: ${afterUndo.strip}`);

  await c.key("z", { modifiers: 2 });
  await c.sleep(200);
  const afterSecondUndo = await c.evaluate(`({
    text: BA.store.getNode(22).text,
    folded: BA.store.view.folded.slice(),
    strip: document.getElementById('view-strip').innerText,
    canUndo: BA.store.canUndo()
  })`);
  assert(afterSecondUndo.text === originalText, "second Ctrl+Z changes nothing");
  assert(afterSecondUndo.folded.includes(22), "second Ctrl+Z leaves fold intact");
  assert(!afterSecondUndo.canUndo, "second Ctrl+Z leaves history empty");
  return { originalText, afterUndo: afterUndo.text, strip: afterUndo.strip };
});


/* 9. Vim-first chrome: corner toolbars, footer keys, closed sidebar actions. */
await runScenario("9-vim-chrome", async () => {
  await loadFixture("diagram1.json");
  const chrome = await c.evaluate(`(() => {
    const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const footer = document.getElementById('footer');
    return {
      edit: box('toolbar'), meta: box('meta-toolbar'), view: box('view-toolbar'), foot: box('footer'),
      viewport: { w: innerWidth, h: innerHeight },
      editButtons: [...document.querySelectorAll('#toolbar button')].map(b => b.id),
      metaButtons: [...document.querySelectorAll('#meta-toolbar button')].map(b => b.id),
      viewButtons: [...document.querySelectorAll('#view-toolbar button')].map(b => b.id),
      toolbarKeys: Object.fromEntries(['btn-find', 'btn-undo', 'btn-legend', 'btn-focus', 'btn-fit'].map(id => [id, (document.querySelector('#' + id + ' kbd') || {}).textContent])),
      toolbarIcons: document.querySelectorAll('.toolbar button > svg').length,
      footerKbd: footer.querySelectorAll('kbd').length,
      footerText: document.getElementById('key-legend').innerText.replace(/\\s+/g, ' '),
    };
  })()`);
  assert(JSON.stringify(chrome.toolbarKeys) === JSON.stringify({ "btn-find": "/", "btn-undo": "u", "btn-legend": "m", "btn-focus": "z", "btn-fit": "=" }), `toolbar buttons show their keys: ${JSON.stringify(chrome.toolbarKeys)}`);
  assert(chrome.toolbarIcons === 11, `every toolbar button has an icon: ${chrome.toolbarIcons}`);
  assert(chrome.foot.b - chrome.foot.t < 40, `footer is one line: ${JSON.stringify(chrome.foot)}`);
  for (const phrase of ["move", "effect", "gate", "find", "commands", "undo"]) {
    assert(chrome.footerText.includes(phrase), `idle footer names ${phrase}: ${chrome.footerText}`);
  }
  assert(chrome.editButtons.join(",") === "btn-new,btn-find,btn-undo,btn-redo", `edit corner buttons: ${chrome.editButtons}`);
  assert(chrome.metaButtons.join(",") === "btn-file,btn-theme", `meta corner buttons: ${chrome.metaButtons}`);
  assert(chrome.viewButtons.join(",") === "btn-legend,btn-focus,btn-fit,btn-zoom-out,btn-zoom-in", `view corner buttons: ${chrome.viewButtons}`);
  assert(chrome.edit.t < 60 && chrome.edit.l < 60, `edit toolbar is top-left: ${JSON.stringify(chrome.edit)}`);
  assert(chrome.meta.t < 60 && chrome.meta.r > chrome.viewport.w - 100, `file/theme toolbar is top-right: ${JSON.stringify(chrome.meta)}`);
  assert(chrome.view.b > chrome.viewport.h - 60 && chrome.view.r > chrome.viewport.w - 100, `view toolbar is bottom-right: ${JSON.stringify(chrome.view)}`);
  assert(chrome.foot.b > chrome.viewport.h - 60 && chrome.foot.l < 60, `key legend is bottom-left: ${JSON.stringify(chrome.foot)}`);
  assert(chrome.foot.r <= chrome.view.l, `footer and view toolbar do not overlap: ${JSON.stringify([chrome.foot, chrome.view])}`);

  // With a card selected the panel narrows the row; the keys still come first.
  await clickNode(22);
  await c.sleep(150);
  const row = await c.evaluate(`(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    const bottom = box('key-legend').bottom;
    return {
      hints: [...document.querySelectorAll('#key-legend span')].filter(s => s.getBoundingClientRect().top < bottom).length,
      gaps: [box('status-bar').left - box('footer').right, box('view-toolbar').left - box('partner-chip').right]
    };
  })()`);
  assert(row.hints >= 5, `a selected card shows its keys: ${JSON.stringify(row)}`);
  assert(row.gaps.every(g => g >= 0), `the bottom row does not overlap: ${JSON.stringify(row)}`);
  await c.key("Escape");

  // An empty canvas names the first step; the first card takes the line away.
  const hintHidden = () => c.evaluate(`document.getElementById('empty-hint').hidden`);
  assert(await hintHidden(), "no start hint while there are cards");
  await c.evaluate(`document.activeElement && document.activeElement.blur()`);
  await c.key("a", { modifiers: 2 });
  await c.key("x");
  await c.sleep(150);
  assert(!(await hintHidden()), "an empty canvas shows how to start");
  await c.key("o");
  await c.sleep(150);
  assert(await hintHidden() && await c.evaluate(`BA.store.state.nodes.length`) === 1, "o adds the first card and the hint goes");
  await loadFixture("diagram1.json");

  // Vim-style keys reach gate creation, undo and the legend.
  await c.key("g");
  await c.sleep(220);
  const added = await c.evaluate(`({ count: BA.store.state.nodes.length, type: BA.store.state.nodes[BA.store.state.nodes.length - 1].type, actionsOpen: document.getElementById('panel-actions').open, deleteVisible: document.getElementById('btn-panel-delete').checkVisibility() })`);
  assert(added.count === 46 && added.type === "gate", `g creates a gate: ${JSON.stringify(added)}`);
  assert(!added.actionsOpen && !added.deleteVisible, `sidebar Actions stays closed after g: ${JSON.stringify(added)}`);
  await c.key("u");
  await c.sleep(180);
  const undone = await c.evaluate(`({ count: BA.store.state.nodes.length, canUndo: BA.store.canUndo() })`);
  assert(undone.count === 45 && !undone.canUndo, `u undoes the gate: ${JSON.stringify(undone)}`);
  await c.key("m");
  await c.sleep(160);
  const legend = await c.evaluate(`({ open: !document.getElementById('legend').hidden, top: document.getElementById('legend').getBoundingClientRect().top, bottom: document.getElementById('legend').getBoundingClientRect().bottom })`);
  assert(legend.open && legend.top >= 0 && legend.bottom <= 900, `m opens the legend inside the window: ${JSON.stringify(legend)}`);
  await c.key("Escape");
  await c.sleep(120);

  // Selecting a card keeps destructive actions out of the tab order until Actions opens.
  await clickNode(1);
  const cardHints = await c.evaluate(`document.getElementById('key-legend').innerText.replace(/\\s+/g, ' ')`);
  for (const phrase of ["edit", "link to", "fold", "delete"]) {
    assert(cardHints.includes(phrase), `card footer names ${phrase}: ${cardHints}`);
  }
  const panel = await c.evaluate(`(() => {
    const d = document.getElementById('panel-actions');
    const btn = document.getElementById('btn-panel-delete');
    const before = document.activeElement && document.activeElement.id;
    const focusables = [...document.querySelectorAll('#panel button, #panel summary, #panel input, #panel textarea, #panel select')]
      .filter(e => e.checkVisibility() && !e.disabled)
      .map(e => e.id || e.tagName);
    return { open: d.open, deleteVisible: btn.checkVisibility(), focusables, before };
  })()`);
  assert(!panel.open && !panel.deleteVisible, `Actions menu starts closed: ${JSON.stringify(panel)}`);
  assert(!panel.focusables.includes("btn-panel-delete") && !panel.focusables.includes("btn-panel-fold"), `closed actions stay out of tab order: ${JSON.stringify(panel.focusables)}`);
  const rects = await c.evaluate(`(() => {
    const r = document.querySelector('#panel-actions > summary').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  await c.click(rects.x, rects.y);
  await c.sleep(140);
  const opened = await c.evaluate(`({ open: document.getElementById('panel-actions').open, deleteVisible: document.getElementById('btn-panel-delete').checkVisibility() })`);
  assert(opened.open && opened.deleteVisible, `Actions menu reveals Delete on demand: ${JSON.stringify(opened)}`);

  // The same menu from the keyboard: Enter opens it (not the canvas edit
  // command), Down enters it, Esc closes it back to its summary, Esc again
  // returns to the canvas.
  const menuState = () => c.evaluate(`({ open: document.getElementById('panel-actions').open, focus: document.activeElement.id || document.activeElement.tagName })`);
  await c.evaluate(`document.getElementById('panel-actions').open = false; document.querySelector('#panel-actions > summary').focus()`);
  await c.key("Enter"); await c.sleep(80);
  await c.key("ArrowDown"); await c.sleep(80);
  const inMenu = await menuState();
  assert(inMenu.open && inMenu.focus.startsWith("btn-panel-"), `Enter opens Actions and Down enters it: ${JSON.stringify(inMenu)}`);
  await c.key("Escape"); await c.sleep(80);
  const closed = await menuState();
  assert(!closed.open && closed.focus === "SUMMARY", `Esc closes Actions back to its button: ${JSON.stringify(closed)}`);
  await c.key("Escape"); await c.sleep(80);
  assert((await menuState()).focus === "canvas", "second Esc returns to the canvas");
  return { footerKbd: chrome.footerKbd, buttons: chrome.editButtons.length + chrome.metaButtons.length + chrome.viewButtons.length };
});

/* 10. Partner proposals: ghosts, review keys, edit, undo, marks, talk and transcript. */
await runScenario("10-partner-review", async () => {
  await c.evaluate("localStorage.clear()");
  await c.reload(`${BASE}/boxes-and-arrows.html`);
  await c.sleep(700);
  await clickNode(1);
  const added = await c.evaluate(`(() => {
    const res = BA.addProposal(BA.store, {
      title: "Wording and cause", reason: "test", clr: 1, anchor: { node: 1 },
      items: [
        { op: "editNode", node: 1, patch: { text: "Partner wording" } },
        { op: "addNode", ref: "n1", node: { header: "Z99", text: "Test cause" } },
        { op: "addLink", source: "n1", target: 1, claim: { ifText: "Z99", because: "because test" } }
      ]
    }, { by: "partner" });
    return res.ok ? { id: res.proposal.id, count: res.proposal.items.length } : res;
  })()`);
  assert(added.count === 3, `proposal added: ${JSON.stringify(added)}`);
  await c.key("]");
  await c.sleep(220);
  const focused = await c.evaluate(`({
    hint: document.getElementById('key-legend').innerText.replace(/\s+/g, ' '),
    ghosts: document.querySelectorAll('.ghosts .ghost-item').length,
    ghostCards: document.querySelectorAll('.ghosts foreignObject').length,
    chip: document.getElementById('partner-chip').textContent,
    card: document.getElementById('ghost-card').hidden ? null : document.getElementById('ghost-card').innerText
  })`);
  assert(focused.card && focused.card.includes("Why: test"), `focused ghost shows its reason: ${focused.card}`);
  assert(!focused.card.includes("Partner wording"), `the box leaves out a change the card shows: ${focused.card}`);
  for (let i = 0; i < 8; i++) { await c.key("-"); await c.sleep(250); } // each step is animated
  const far = await c.evaluate(`({ k: d3.zoomTransform(document.getElementById('canvas')).k, card: document.getElementById('ghost-card').innerText })`);
  assert(far.k < 0.55 && far.card.includes("Partner wording"), `zoomed out, the box names the change: ${JSON.stringify(far)}`);
  await c.key("z");
  await c.sleep(400);
  assert(focused.hint.includes("accept") && focused.hint.includes("reject") && focused.hint.includes("reply"), `suggestion footer keys: ${focused.hint}`);
  assert(focused.ghosts >= 2 && focused.ghostCards === 1, `ghosts drawn: ${JSON.stringify(focused)}`);
  assert(/3 to review/.test(focused.chip), `chip counts pending: ${focused.chip}`);
  const stack = await c.evaluate(`(() => {
    const box = s => document.querySelector(s).getBoundingClientRect();
    return { card: box('g.node[data-node-id="1"] foreignObject').bottom, toolsTop: box('.node-tools-overlay').top, toolsBottom: box('.node-tools-overlay').bottom, ghost: box('#ghost-card').top };
  })()`);
  assert(stack.toolsTop >= stack.card && stack.ghost >= stack.toolsBottom, `grown card, tools and ghost card do not overlap: ${JSON.stringify(stack)}`);

  // i opens the edit panel; Esc leaves the ghost pending and unchanged.
  await c.key("i");
  await c.sleep(140);
  const editOpen = await c.evaluate(`({ hidden: document.getElementById('ghost-edit').hidden, active: document.activeElement.id })`);
  assert(!editOpen.hidden && editOpen.active === "ge-header", `edit panel opens: ${JSON.stringify(editOpen)}`);
  await c.key("Escape");
  await c.sleep(100);
  assert(await c.evaluate(`document.getElementById('ghost-edit').hidden`), "Esc leaves ghost pending and closes edit panel");

  // Enter accepts the focused edit; focus moves to the next pending item.
  await c.key("Enter");
  await c.sleep(180);
  const afterAccept = await c.evaluate(`(() => {
    const p = BA.store.state.proposals[0];
    return { statuses: p.items.map(i => i.status), text: BA.store.state.nodes.find(n => n.id === 1).text, hint: document.getElementById('key-legend').innerText.replace(/\s+/g, ' ') };
  })()`);
  assert(afterAccept.statuses[0] === "accepted" && afterAccept.text === "Partner wording", `Enter accepts the focused edit: ${JSON.stringify(afterAccept)}`);
  assert(/next 1\/2/.test(afterAccept.hint), `focus moved to the next pending item: ${afterAccept.hint}`);

  // x rejects it; u brings the ghost back pending.
  await c.key("x");
  await c.sleep(160);
  const rejected = await c.evaluate(`BA.store.state.proposals[0].items.map(i => i.status)`);
  assert(rejected[0] === "accepted" && rejected.slice(1).includes("rejected"), `x rejects the focused pending item: ${JSON.stringify(rejected)}`);
  await c.key("u");
  await c.sleep(160);
  const restored = await c.evaluate(`BA.store.state.proposals[0].items.map(i => i.status)`);
  assert(restored[1] === "pending" && restored[2] === "pending", `u returns ghosts pending: ${JSON.stringify(restored)}`);

  // Backslash hides every partner mark and the strip says so.
  await c.key("\\");
  await c.sleep(140);
  const hidden = await c.evaluate(`({ cls: document.documentElement.className, ghosts: document.querySelectorAll('.ghosts .ghost-item').length, strip: document.getElementById('view-strip').innerText })`);
  assert(hidden.cls.includes("partner-marks-hidden") && hidden.ghosts === 0, `partner marks hidden: ${JSON.stringify(hidden)}`);
  assert(/Partner marks hidden/.test(hidden.strip), `strip names hidden marks: ${hidden.strip}`);
  await c.key("\\");
  await c.sleep(120);

  // R opens the review list, Esc closes it.
  await c.key("R");
  await c.sleep(150);
  const review = await c.evaluate(`({ hidden: document.getElementById('review').hidden, rows: document.querySelectorAll('.review-row').length, title: document.getElementById('review-title').textContent })`);
  assert(!review.hidden && review.rows === 3 && /3 items/.test(review.title), `review list opens: ${JSON.stringify(review)}`);
  const listKeys = await c.evaluate(`document.getElementById('key-legend').innerText.replace(/\\s+/g, ' ')`);
  assert(/j k move/.test(listKeys) && /o open/.test(listKeys) && /Esc close/.test(listKeys), `footer shows the review list's keys: ${listKeys}`);
  await c.key("Escape");
  await c.sleep(120);
  assert(await c.evaluate(`document.getElementById('review').hidden`), "Esc closes the review list");
  assert(!/j k move/.test(await c.evaluate(`document.getElementById('key-legend').innerText`)), "closing the list restores the footer keys");

  // F opens Find on the cards with open reservations, from the status island's key.
  // Q adds a reservation and puts the caret in it; Esc with nothing typed takes it back.
  await c.key("Q", { modifiers: 8 });
  await c.sleep(150);
  const newRes = await c.evaluate(`({ field: document.activeElement.dataset.field, count: BA.store.state.reservations.length })`);
  assert(newRes.field === "text" && newRes.count === 1, `Q puts the caret in a new reservation: ${JSON.stringify(newRes)}`);
  await c.key("Escape");
  await c.sleep(150);
  assert(await c.evaluate(`BA.store.state.reservations.length`) === 0, "Esc on an empty new reservation removes it");
  await c.key("Q", { modifiers: 8 });
  await c.sleep(150);
  await c.send("Input.insertText", { text: "Is it measurable?" });
  // Tab to the next field of the same reservation keeps the caret there, so the
  // next keys are typed, not run as canvas commands (u undo, x delete).
  await c.key("Tab");
  await c.sleep(150);
  const next = await c.evaluate(`({ field: document.activeElement.dataset.field || document.activeElement.tagName, text: (BA.store.state.reservations[0] || {}).text })`);
  assert(next.field && next.field !== "BODY" && next.text === "Is it measurable?", `Tab stays inside the reservation: ${JSON.stringify(next)}`);
  await c.key("Escape");
  await c.sleep(150);
  const kept = await c.evaluate(`({ text: (BA.store.state.reservations[0] || {}).text, focus: document.activeElement.id || document.activeElement.tagName })`);
  assert(kept.text === "Is it measurable?" && kept.focus === "canvas", `typed reservation is kept and Esc returns to the canvas: ${JSON.stringify(kept)}`);
  const resChip = await c.evaluate(`document.getElementById('status-reservations').innerText.replace(/\\s+/g, ' ')`);
  assert(/^F 1 open reservation$/.test(resChip), `status island names the key for open reservations: ${resChip}`);
  await c.key("F");
  await c.sleep(150);
  const found = await c.evaluate(`({ open: document.getElementById('find').classList.contains('visible'), filter: document.getElementById('find-questions').checked, rows: document.querySelectorAll('#find-results .find-row').length })`);
  assert(found.open && found.filter && found.rows === 1, `F lists the cards with open reservations: ${JSON.stringify(found)}`);
  await c.key("Escape");
  await c.sleep(100);
  await c.evaluate(`document.getElementById('find-questions').checked = false`);
  await c.key("u");
  await c.sleep(120);

  // Without a provider, Space opens the provider setup instead of a line nobody answers.
  await c.key(" ");
  await c.sleep(120);
  const noProvider = await c.evaluate(`({ talk: document.getElementById('talk').hidden, setup: !document.getElementById('partner-setup').hidden })`);
  assert(noProvider.talk && noProvider.setup, `Space without a provider opens setup: ${JSON.stringify(noProvider)}`);
  await c.key("Escape");
  await c.sleep(100);
  await c.evaluate(`BA.saveProviderConfig({ baseUrl: "http://127.0.0.1:9/v1", model: "none", token: "" })`);

  // Space opens the talk line at the selection; Esc keeps a draft.
  await c.key(" ");
  await c.sleep(120);
  const talk = await c.evaluate(`({ hidden: document.getElementById('talk').hidden, chip: document.getElementById('talk-anchor').textContent })`);
  assert(!talk.hidden && talk.chip.startsWith("@"), `talk line opens with an anchor chip: ${JSON.stringify(talk)}`);
  await c.evaluate(`(() => { const i = document.getElementById('talk-input'); i.value = "draft question"; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await c.key("Escape");
  await c.sleep(100);
  await c.key(" ");
  await c.sleep(120);
  const draft = await c.evaluate(`document.getElementById('talk-input').value`);
  assert(draft === "draft question", `Esc keeps the talk draft: ${JSON.stringify(draft)}`);
  await c.key("Escape");
  await c.sleep(80);
  await c.evaluate(`BA.saveProviderConfig(null)`);

  // Shift+Space opens the transcript; Esc closes it.
  await c.key(" ", { modifiers: 8 });
  await c.sleep(140);
  const transcript = await c.evaluate(`({ hidden: document.getElementById('transcript').hidden, active: document.activeElement.id })`);
  assert(!transcript.hidden && transcript.active === "transcript", `transcript opens: ${JSON.stringify(transcript)}`);
  await c.key("Escape");
  await c.sleep(100);
  assert(await c.evaluate(`document.getElementById('transcript').hidden`), "Esc closes the transcript");

  // A text edit made stale by the user's own edit shows ↻ and offers rebase, not accept.
  await c.evaluate(`(() => {
    BA.addProposal(BA.store, { title: "Stale", reason: "test", items: [{ op: "editNode", node: 1, patch: { text: "Older partner wording" } }] }, { by: "partner" });
    BA.store.commitDocument(s => { s.nodes.find(n => n.id === 1).text = "User changed it"; });
  })()`);
  let stale = null;
  for (let i = 0; i < 4; i++) {
    await c.key("]");
    await c.sleep(160);
    stale = await c.evaluate(`({ hint: document.getElementById('key-legend').innerText.replace(/\\s+/g, ' '), card: document.querySelector('g.node[data-node-id="1"]').textContent })`);
    if (stale.hint.includes("rebase")) break;
  }
  assert(stale.hint.includes("rebase") && !stale.hint.includes("accept"), `stale footer offers rebase, not accept: ${stale.hint}`);
  assert(stale.card.includes("↻"), `stale text edit shows ↻ on the card: ${stale.card.slice(0, 80)}`);
  return { ghostItems: focused.ghosts, statuses: rejected };
});

const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} scenarios passed`);
c.close();
if (failed.length) process.exitCode = 1;
