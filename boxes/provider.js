(function (BA) {
/* Provider adapter for the partner: OpenAI-compatible chat completions.
   Owns endpoint, request shape, auth header, retry, tool-call decoding and
   returns a neutral assistant message { content, toolCalls }. */

const PARTNER_CONFIG_KEY = "boxes-and-arrows:partner";
const PARTNER_DEFAULTS = { baseUrl: "https://ai.kabarnit.net/custom-mmx-oai/v1", model: "DeepSeek-Flash" };

function loadProviderConfig() {
  try {
    const raw = localStorage.getItem(PARTNER_CONFIG_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || !c.baseUrl || !c.model) return null;
    return {
      baseUrl: String(c.baseUrl).trim().replace(/\/+$/, ""),
      model: String(c.model).trim(),
      token: c.token ? String(c.token).trim() : ""
    };
  } catch (e) { return null; }
}

function saveProviderConfig(cfg) {
  try {
    if (!cfg) localStorage.removeItem(PARTNER_CONFIG_KEY);
    else localStorage.setItem(PARTNER_CONFIG_KEY, JSON.stringify(cfg));
  } catch (e) { /* ignore */ }
}

function endpointFor(baseUrl) {
  if (/\/chat\/completions$/.test(baseUrl)) return baseUrl;
  return `${baseUrl}/chat/completions`;
}

function parseToolCalls(rawCalls) {
  return (Array.isArray(rawCalls) ? rawCalls : []).map(tc => {
    const fn = tc && tc.function ? tc.function : {};
    let args = {};
    let parseError = null;
    const raw = fn.arguments;
    if (raw != null && raw !== "") {
      try { args = typeof raw === "string" ? JSON.parse(raw) : raw; }
      catch (err) { args = {}; parseError = err && err.message ? err.message : "invalid JSON arguments"; }
    }
    return { id: tc && tc.id ? String(tc.id) : `call_${Math.random().toString(36).slice(2)}`, name: fn.name || "", args, parseError };
  });
}

function runBudget(initiative) {
  return initiative === "drive" ? { limit: 40, warnAt: 37 } : { limit: 20, warnAt: 17 };
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal && signal.addEventListener) {
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        const err = new Error("Aborted");
        err.name = "AbortError";
        reject(err);
      }, { once: true });
    }
  });
}

function createProvider({ fetchImpl = null, getConfig = loadProviderConfig, retries = 1, retryDelayMs = 400 } = {}) {
  const doFetch = fetchImpl || (typeof fetch === "function" ? fetch : null);
  async function complete(messages, { tools = null, signal = null } = {}) {
    const cfg = getConfig();
    if (!cfg) throw new Error("No partner provider configured. Run :partner setup.");
    if (!doFetch) throw new Error("Network fetch is unavailable");
    const headers = { "Content-Type": "application/json" };
    if (cfg.token) headers.Authorization = cfg.token;
    const body = { model: cfg.model, messages, max_tokens: 16000 };
    if (tools) Object.assign(body, { tools, tool_choice: "auto" });
    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (signal && signal.aborted) {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      }
      try {
        const res = await doFetch(endpointFor(cfg.baseUrl), {
          method: "POST", headers, body: JSON.stringify(body), signal
        });
        if (!res.ok) {
          let detail = "";
          try { detail = (await res.text()).slice(0, 500); } catch (e) { /* ignore */ }
          // A refused token is fixed in setup; say so instead of only the status.
          const hint = res.status === 401 || res.status === 403 ? " The token was refused: check it with :partner setup." : "";
          const err = new Error(`HTTP ${res.status}${detail ? `: ${detail}` : ""}.${hint}`);
          err.status = res.status;
          if ((res.status === 429 || res.status >= 500) && attempt < retries) {
            lastError = err;
            await wait(retryDelayMs * (attempt + 1), signal);
            continue;
          }
          throw err;
        }
        const data = await res.json();
        const choice = data && data.choices && data.choices[0];
        if (!choice || !choice.message) throw new Error("Provider returned no message");
        const message = choice.message;
        return {
          role: "assistant",
          content: message.content == null ? "" : String(message.content),
          toolCalls: parseToolCalls(message.tool_calls)
        };
      } catch (err) {
        if (err && err.name === "AbortError") throw err;
        if (!err.status && attempt < retries) {
          lastError = err;
          await wait(retryDelayMs * (attempt + 1), signal);
          continue;
        }
        // The browser says only "Failed to fetch"; name the endpoint and the usual causes.
        if (err instanceof TypeError) {
          throw new Error(`Could not reach ${endpointFor(cfg.baseUrl)} (${err.message}). Check the URL with :partner setup, and that the gateway allows this page's address (${typeof location === "object" ? location.origin : "this origin"}).`);
        }
        throw err;
      }
    }
    throw lastError || new Error("Provider request failed");
  }
  return { complete };
}

function providerMessageToWire(msg) {
  const out = { role: "assistant", content: msg.content || "" };
  if (msg.toolCalls && msg.toolCalls.length) {
    out.tool_calls = msg.toolCalls.map(tc => ({
      id: tc.id,
      type: "function",
      function: { name: tc.name, arguments: JSON.stringify(tc.args || {}) }
    }));
  }
  return out;
}

Object.assign(BA, {
  PARTNER_CONFIG_KEY, PARTNER_DEFAULTS,
  loadProviderConfig, saveProviderConfig, endpointFor,
  parseToolCalls, createProvider, providerMessageToWire, runBudget
});
})(window.BA = window.BA || {});
