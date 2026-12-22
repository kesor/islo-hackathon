// Small CDP client for a Chrome already running with --remote-debugging-port=9229
// (or CDP_PORT). Used by the browser check scripts and ad-hoc verification.
// Not part of `node --test`; browser checks need a running Chrome.

const PORT = process.env.CDP_PORT || 9229;
const DEFAULT_HINT = process.env.CDP_HINT || "boxes-and-arrows.html";

export async function connect({ hint = DEFAULT_HINT } = {}) {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
  const pages = (await res.json()).filter(p => p.type === "page");
  let page = pages.find(p => p.url.includes(hint));
  if (!page) page = pages[0];
  if (!page) throw new Error(`No page targets on port ${PORT}`);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const events = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) events.push(msg);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Log.enable");

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  async function evaluate(expression, { awaitPromise = true } = {}) {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise });
    if (r.exceptionDetails) {
      throw new Error(`Evaluate failed: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    }
    return r.result.value;
  }
  async function reload(url) {
    if (url) await send("Page.navigate", { url });
    else await send("Page.reload", { ignoreCache: true });
    await sleep(900);
    await waitFor(() => evaluate("document.readyState === 'complete' && typeof d3 !== 'undefined' && document.querySelectorAll('g.node').length >= 0"));
  }
  async function waitFor(fn, timeout = 4000) {
    const start = Date.now();
    let lastErr = null;
    while (Date.now() - start < timeout) {
      try {
        const v = await fn();
        if (v) return v;
      } catch (e) { lastErr = e; }
      await sleep(50);
    }
    throw lastErr || new Error("waitFor timeout");
  }
  async function mouse(type, x, y, { button = "left", buttons, modifiers = 0, clickCount = 1 } = {}) {
    // A plain move has no button held; sending button "left" would make
    // Chrome report buttons = 1 and turn every hover into a drag.
    const hover = type === "mouseMoved" && buttons === undefined;
    const params = { type, x, y, button: hover ? "none" : button, modifiers, clickCount };
    if (buttons !== undefined) params.buttons = buttons;
    else if (hover) params.buttons = 0;
    else if (type === "mousePressed") params.buttons = button === "left" ? 1 : 0;
    else if (type === "mouseReleased") params.buttons = 0;
    await send("Input.dispatchMouseEvent", params);
  }
  async function click(x, y, modifiers = 0) {
    await mouse("mouseMoved", x, y, { modifiers });
    await mouse("mousePressed", x, y, { modifiers });
    await mouse("mouseReleased", x, y, { modifiers });
  }
  async function drag(x1, y1, x2, y2, { steps = 8, modifiers = 0, holdMs = 0 } = {}) {
    await mouse("mouseMoved", x1, y1, { modifiers });
    await mouse("mousePressed", x1, y1, { modifiers });
    if (holdMs) await sleep(holdMs);
    for (let i = 1; i <= steps; i++) {
      const x = x1 + (x2 - x1) * i / steps;
      const y = y1 + (y2 - y1) * i / steps;
      await mouse("mouseMoved", x, y, { buttons: 1, modifiers });
      await sleep(15);
    }
    await mouse("mouseReleased", x2, y2, { modifiers });
    await sleep(60);
  }
  const VK = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, Delete: 46, " ": 32,
    ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, "+": 187, "-": 189, "=": 187 };
  async function key(keyName, { modifiers = 0 } = {}) {
    let code;
    if (keyName.length === 1) code = /[a-zA-Z]/.test(keyName) ? `Key${keyName.toUpperCase()}` : keyName;
    else code = keyName === " " ? "Space" : keyName;
    const vk = VK[keyName] || (keyName.length === 1 ? keyName.toUpperCase().charCodeAt(0) : 0);
    const text = keyName === "Enter" ? "\r" : (keyName.length === 1 && modifiers === 0 ? keyName : undefined);
    const base = { key: keyName, code, modifiers, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
    if (text) await send("Input.dispatchKeyEvent", { type: "char", ...base, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    await sleep(50);
  }
  function errors() {
    return events
      .filter(e => e.method === "Runtime.exceptionThrown" ||
        (e.method === "Runtime.consoleAPICalled" && e.params.type === "error") ||
        (e.method === "Log.entryAdded" && e.params.entry.level === "error"))
      .map(e => e.method === "Runtime.exceptionThrown"
        ? (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text)
        : e.method === "Log.entryAdded" ? e.params.entry.text
        : e.params.args.map(a => a.value ?? a.description).join(" "));
  }
  return { send, evaluate, reload, waitFor, mouse, click, drag, key, sleep, errors, events, close: () => ws.close() };
}
