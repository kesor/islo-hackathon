# Pair server and harness

Status: **proposal, not built.** The partner itself ships in the browser (`pair.js`,
`render-ghosts.js`; rules in `BEHAVIOUR.md` §5.10 and
`DESIGN.md` §6.6). It calls an OpenAI-compatible
endpoint straight from the page, with tools that read the tree, read project files and
skills, grep through `boxes/serve.mjs`, and propose. This file covers what is still missing: a
local server that runs a full agent harness, so the partner can use a shell, the whole
filesystem and the web, and so other agents can be the partner.

## Why

The browser loop is blocked in three places:

| Blocker today | What it costs | Answer here |
| --- | --- | --- |
| The partner can only read and grep text files | `f` cannot search the web or extract a quote from a PDF for `citation-verify` | A harness with a shell and web search (§3) |
| The session lives in one browser tab | Closing the tab loses the conversation; the tree sits only in `localStorage` | A server that keeps the session and `diagram.json` per directory (§1) |
| Only one model loop can be the partner | Claude Code, Amp or pi cannot review the tree with the same ghosts and keys | An MCP endpoint with the same tools (§4) |

The CRT import parsing has been removed from the editor core; the browser reads and
writes `diagram-*.json` only.

## 1. Shape

```
 browser (editor)  ⇄  ws://127.0.0.1:7777/pair  ⇄  boxes server  ⇄  agent harness (pi)
   owns the document      one socket per tab          owns the session,    reads the tree,
   applies proposals                                   files, adapters      writes proposals
```

- **The browser owns the document** and stays usable from `file://`. With no server it
  keeps the current browser loop; the chip says which one is in use.
- **The server owns the agent session, the project files and the adapters.** It never
  writes the document; it sends proposals, and the browser applies them on accept, so
  there is one writer and only stale proposals, never merge conflicts.
- The editor gains no dependency: the browser's `WebSocket` is enough. Pi, its SDK and
  the adapters live only in the server, a separate Node package in `boxes/server/` that
  grows out of `boxes/serve.mjs`.
- `boxes serve [dir]` serves the editor, keeps `diagram.json` on disk in that directory
  (saved through the socket as well as `localStorage`), and binds to `127.0.0.1` with a
  random token in the URL it prints.

## 2. Protocol

JSON messages over one WebSocket. Every browser message carries the document revision.

Browser to server:

| Message | When |
| --- | --- |
| `hello { doc, view, selection, rev }` | Connect |
| `changed { rev, patch }` | After each commit (debounced 300 ms; full snapshot every 50 revisions) |
| `focus { selection, view }` | Selection, fold or isolation changed |
| `talk { text, anchor, mentions }` | `Enter` in the talk line |
| `verb { name, scope }` | `q`, `w`, `e`, `f`, `:expand …` |
| `decided { item, decision, edited?, reason? }` | Accept, reject, edit, reply |
| `steer { text }`, `stop {}` | While running |

Server to browser:

| Message | Effect |
| --- | --- |
| `presence { reading: [ids], status }` | Moves the cursor, updates the chip |
| `say { text, mentions, anchor }` | Message toast and thread |
| `point { targets, text }` | Glow and message |
| `propose { proposal }` | Ghosts appear; proposals are sealed |
| `revise { proposalId, items }` | Ghosts update in place, revision dot |
| `withdraw { proposalId, reason }` | Ghosts fade |
| `done { summary }` | Chip back to idle |

These map one to one onto what `pair.js` already does in its browser loop, so the
browser side is a transport swap: the same `addProposal`, `reviseProposal` and
`withdrawProposal` calls, fed from the socket instead of tool calls.

## 3. Pi as the default harness

Pi is built to be embedded: the SDK runs an agent session in the server process, and
extensions register tools, add skills and steer a running agent
([pi SDK](https://pi.dev/docs/latest/sdk), [extensions](https://pi.dev/docs/latest/extensions),
[RPC mode](https://pi.dev/docs/latest/rpc)). One extension, `boxes-pair`, registers the
same tree tools the browser loop has today (`tree_read`, `tree_view`, `propose`,
`revise`, `withdraw`, `point`, `reserve`) and forwards them over the socket. Pi adds its
own `read`, `grep`, `ls` and shell on the project directory, a web search for `f`, and
loads `.agents/skills` as pi skills in place of the browser's `read_skill`. The session
resumes per directory, so coming back tomorrow keeps the conversation.

## 4. Other harnesses

The server also exposes the same tools as an MCP server on the same port. Claude Code,
Amp or any MCP client can then be the partner, with the same ghosts and keys.

## 5. The CRT adapter

The editor core knows nothing about `index.html`. If a server-side `:import index.html`
is added later, it runs a CRT adapter on the server and turns the result into a diagram
file or proposal; the browser receives only diagram JSON.

## 6. Edge cases

- The socket drops mid-run: sealed proposals stay; the chip says `partner offline`; the
  server resumes the session on reconnect and resends unsealed work as new proposals.
- Two tabs on one document: the server accepts one writer tab; the other shows
  `read only · another tab is editing`.
- No code path from a server message reaches `commitDocument` without your decision.

## 7. Checks

| Goal | Check |
| --- | --- |
| Find evidence on the web | `f` on C50 with the server running returns a reference with a URL and exact quote |
| Use another agent | Connect Claude Code over MCP, `q` on a link; badges appear as with pi |
| Import without a core parser | The core has no `crt.js`; conversion happens outside the browser and writes diagram JSON |
| Work without the server | Open from `file://`; every DESIGN check passes and the browser loop still answers |
