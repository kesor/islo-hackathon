# Running the partner agent: infrastructure and connectivity options

Status: exploration, 19 December 2026; option 2 (browser loop, Cloudflare AI Gateway) is
implemented in `pair.js` as of 20 December 2026.

**Recommendation:** start with the agent loop in the browser, calling your Cloudflare AI
Gateway directly. It needs no server, uses the models you already pay for, and the
gateway changes it needs are already written in `~/src/nix/cfa`. Add a pi harness over a
WebSocket second, for work that needs a shell and the whole filesystem. Run the agent on
Cloudflare only if the editor is published for other people.

The editor has to talk to an agent somehow, and every choice here trades the same things:
what has to be installed or running, who holds the credentials, what the agent can read and
run, and whether the editor still works as one static page. The rest of this file compares
six ways to wire it, then lists what all of them share and what is still unknown.

## What every option has to provide

Five parts make a working partner. The options differ only in where each part runs.

| Part | Job |
| --- | --- |
| Agent loop | Sends the conversation to a model, runs the tools it calls, repeats until done |
| Model access | An HTTPS endpoint, a model id and a credential |
| Tree access | Reads the document and selection, returns proposals the editor shows as ghosts |
| Project access | Reads `index.html`, `research/`, `.agents/skills/`; optionally runs commands and searches the web |
| Transport | Carries prompts, streamed replies, steering and stop between the editor and the loop |

Tree access is the one part the editor always owns, because the document lives in the browser
and only the editor may change it.

## The six options

### 1. Browser loop, provider API directly

The editor runs a small `fetch`-based agent loop (about 150–200 lines in one classic script,
no SDK, no build step) and calls a provider with a key the user pastes in.

- **Models:** any provider that answers browser requests. Gemini, OpenRouter, Groq, Mistral,
  DeepSeek and xAI answer `fetch()` as is; Anthropic needs the
  `anthropic-dangerous-direct-browser-access: true` header; OpenAI passes the preflight but
  hides error bodies ([cors.dev test, October 2026](https://cors.dev/guides/free-ai-api)).
  Two wire formats cover all of them: Anthropic Messages and OpenAI-compatible chat
  completions.
- **Tree access:** native. `tree_read`, `propose` and `point` are plain functions the model
  calls as tools; the loop runs them against the live store.
- **Project access:** what the browser allows. In Chromium, `showDirectoryPicker()` gives
  read access to a folder you pick once, enough for `read_file`, `list` and a JS `grep` over
  `index.html` and the notes. Firefox and Safari need drag and drop instead. No shell. Web
  search only through a provider's server-side tool (Anthropic's web search and fetch).
- **Credentials:** the user's own key in localStorage. Never ship a key in the page.
- **Fits:** a published editor where each person brings a key; phones.

### 2. Browser loop, your Cloudflare AI Gateway

Option 1, pointed at `https://ai.kabarnit.net` instead of a provider.

- **Models:** everything the gateway routes. `/compat/v1` is OpenAI-shaped with model ids
  `dynamic/ds`, `dynamic/minimax-m3` and `dynamic/minimax-m4`; `/custom-mmx-oai/anthropic`
  is Anthropic-shaped with `MiniMax-M4` and `DeepSeek-Flash`. These are the same endpoints pi
  uses in `~/.config/pi/agent/models.json`.
- **What blocked it on 19 December:** the gateway sits behind Cloudflare Access. An
  unauthenticated preflight got `403` with no CORS headers, and a successful request (the
  service token in `Authorization`) came back without `Access-Control-Allow-Origin`, so a
  browser could not read it.
- **The fix, written but not applied** in `~/src/nix/cfa`:
  - `zt_access_applications.tf`: `cors_headers` on the `ai_gateway` Access application, so
    Access answers preflights for the listed origins with `POST` and the headers
    `authorization`, `content-type`, `anthropic-version`, `anthropic-beta`, `x-api-key`.
  - `ai_gateway_browser_cors.tf` (new): the origin list (`http://127.0.0.1:8000`,
    `http://localhost:8000`) and a response-header rule on the `kabarnit.net` zone that sets
    `Access-Control-Allow-Origin` to the request's origin when it is on the list, plus
    `Vary: Origin`.
- **Credentials, two choices:**
  - **A. Service token in localStorage.** What pi uses today (`cf-access-client-id` and
    `cf-access-client-secret`, read from the `Authorization` header because the application
    sets `read_service_tokens_from_header`). Simple, but a one-year secret readable by any
    script on the page. Give the browser its own token and non-identity policy, separate from
    `pi_ai_gateway`, so it can be revoked alone.
  - **B. Access login cookie.** You sign in once through Access; the editor calls with
    `credentials: "include"`. No secret in the page, and the existing posture-gated
    `evgeny_posture_month` policy already admits you. It needs `allow_credentials = true` in
    `cors_headers`, `Access-Control-Allow-Credentials: true` on responses, and works reliably
    only when the editor is served from the same site, such as `boxes.kabarnit.net`; from
    `localhost` the cookie is cross-site and browsers may drop it.
- **Fits:** you, today, with your models and no install.

### 3. Local pi harness over a WebSocket

`pi --mode rpc` already speaks JSON lines on stdin and stdout. A bridge turns that into a
WebSocket the editor connects to.

- **Bridges, from least to most code:**
  - [websocketd](https://github.com/joewalnes/websocketd): runs a command per connection and
    relays lines; it can also serve the editor's files from the same origin. One command, no
    code. Flag names to confirm with `websocketd --help`.
  - [maniacalmorgan/pi-web](https://github.com/maniacalmorgan/pi-web) `server.mjs`: a small
    relay that keeps one long-lived pi process; a good reference if one process per
    connection is wrong.
  - [pi-rpc-web](https://pi.dev/packages/pi-rpc-web) and the other pi web UIs
    ([agegr](https://github.com/agegr/pi-web), [ravshansbox](https://pi.dev/packages/pi-web),
    [karutoil](https://github.com/karutoil/pi-web)) are full chat apps; useful to read, not to
    embed. Pi itself has no HTTP server; the `pi web` pull request was auto-closed in August.
- **Models:** whatever pi is configured for, including the gateway, with no CORS work.
- **Tree access:** indirect. Raw RPC has no editor tools, so the editor sends the tree as text
  with each prompt and parses fenced `boxes-proposal` JSON blocks out of the replies. A skill
  in `.agents/skills/` teaches the format; no pi extension code.
- **Project access:** all of pi: `read`, `grep`, `bash`, skills, MCP servers, web search.
- **Credentials:** none in the browser. The socket must be bound to `127.0.0.1` and check the
  `Origin` header, because any web page can open a WebSocket to localhost, and this one
  controls an agent with a shell.
- **Fits:** heavy research sessions on your own machine.

### 4. Remote pi harness

Option 3 on another machine (`ng`, `x1-cg9`, a box), reached over the network.

- **Reach:** Tailscale, an SSH tunnel, or a Cloudflare Tunnel with an Access application in
  front, which `cfa` already does for other hosts. With Access in front the browser
  authenticates by login cookie, as in option 2B.
- **Project access:** that machine's checkout, not yours. Edits to files there need a
  commit-and-pull to reach your laptop.
- **Fits:** a long-running partner that keeps working while the laptop sleeps; the phone as
  the editor.

### 5. Agent on Cloudflare

The loop runs in a Worker as a Cloudflare Agents SDK agent (a Durable Object), with the
gateway bound directly and a WebSocket to the browser.

- **Models:** the gateway, through a binding, with no CORS and no secret in the browser.
- **Tree access:** native tools, like option 1, sent over the agent's WebSocket.
- **Project access:** only what is uploaded or synced: R2, or a Git-compatible store. No local
  files. A shell needs a separate Sandbox container.
- **Credentials:** Access login on the editor's host; the Worker holds the rest.
- **Cost:** the most new code and infrastructure of any option, and a second place the
  project's files must live.
- **Fits:** a public editor where you pay for the model and users bring nothing.

### 6. An outside harness drives the editor

Claude Code, Amp or pi stays in its own window and reaches the editor through tools, such as
an MCP server that relays to the open page.

- Needs a relay process, because a page cannot be an MCP server itself.
- Splits the conversation from the canvas again, which is the blocker the design set out to
  remove. Worth keeping only as an integration path for people who already live in one of
  those tools.

## Comparison

| | 1 Provider | 2 Your gateway | 3 Local pi | 4 Remote pi | 5 Cloudflare agent | 6 Outside harness |
| --- | --- | --- | --- | --- | --- | --- |
| Install or run | Nothing | Nothing | pi + bridge | pi + bridge + tunnel | Worker deploy | Harness + relay |
| Secret in the browser | User's key | Token (A) or none (B) | None | None | None | None |
| Editor tools as real tool calls | Yes | Yes | No, fenced blocks | No, fenced blocks | Yes | Yes |
| Reads project files | Picked folder, Chromium | Picked folder, Chromium | Yes | Remote checkout | Synced copy | Yes |
| Shell | No | No | Yes | Yes | Sandbox only | Yes |
| Web research | Provider tool | Provider tool, if routed | Yes | Yes | Yes | Yes |
| Works on a phone | Yes | Yes | No | Yes | Yes | No |
| Works for the public | Yes, bring a key | No | No | No | Yes | No |
| New code | Agent loop | Agent loop + cfa apply | Proposal parsing | Same + tunnel | Worker + agent | Relay + tools |

## What the options share

- **One partner UI.** Talk line, ghosts, review keys and presence are the same whichever
  transport is underneath; the transport is a setting.
- **One proposal format.** Native tool calls (options 1, 2, 5, 6) and fenced blocks (3, 4)
  both produce the same proposal objects, so the editor validates and applies them in one
  place.
- **One provider setting.** A base URL, a wire format (Anthropic or OpenAI-compatible), an
  auth method (header value, or `credentials: "include"`) and a model list. The gateway, a
  provider key and a local Ollama are three rows of the same setting.
- **Import code goes away in every option.** Reading `index.html` is a request to the agent,
  answered by a file tool, not a parser in the editor.

## Applying and checking the gateway change

Applying is a change to shared infrastructure, so it waits for your approval:

```sh
cd ~/src/nix/cfa && nix develop -c tofu plan
```

The plan should show one new ruleset (`kabarnit_net_response_headers`) and one in-place update
to `cloudflare_zero_trust_access_application.ai_gateway` adding `cors_headers`. If the plan
says the zone already has an `http_response_headers_transform` entrypoint made in the
dashboard, import it instead of creating a second.

After apply, two checks from a terminal:

```sh
# Preflight: expect 200 with access-control-allow-origin: http://127.0.0.1:8000
curl -si -X OPTIONS https://ai.kabarnit.net/compat/v1/chat/completions \
  -H 'Origin: http://127.0.0.1:8000' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: authorization,content-type' | grep -i '^access-control\|^HTTP'

# Real request: expect exactly one access-control-allow-origin header
curl -si https://ai.kabarnit.net/compat/v1/chat/completions \
  -H 'Origin: http://127.0.0.1:8000' -H 'content-type: application/json' \
  -H "Authorization: $(cat ~/.config/sops-nix/secrets/rendered/pi-ai-gateway-access.json)" \
  -d '{}' | grep -i '^access-control\|^HTTP'
```

## Unknowns to settle by testing

1. **Whether zone response-header rules run on the gateway's custom hostname.** AI Gateway's
   Access integration created `ai.kabarnit.net`; if its responses skip the zone's rulesets,
   the second curl shows no header, and the fallback is a small Worker in front of the
   gateway.
2. **Whether Access also adds CORS headers to non-preflight responses.** If it does, the
   response may carry two `Access-Control-Allow-Origin` headers, which browsers reject. The
   second curl shows it; the fix is to drop the response rule.
3. **Whether streaming survives both rules.** A streamed completion from the page, not curl,
   is the real test.
4. **Which credential to use in the browser.** Option 2A needs a new service token and policy
   in `cfa`; option 2B needs the editor on a `kabarnit.net` host. Both are small, but they are
   different changes.
