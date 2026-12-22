#!/usr/bin/env node
/* boxes serve: a static server for the editor plus the two project endpoints the
   partner uses. No dependencies; binds to 127.0.0.1 only.

     node boxes/serve.mjs [dir] [--port 8000]

   dir defaults to the repository root (the parent of boxes/).
   GET  /api/grep?pattern=…&path=…  matching lines in project text files
   GET  /api/skills                 names of .agents/skills/<name>/SKILL.md
   POST /api/pair-rules {rules}      writes pair.rules.md in dir
   Everything else is a file under dir. The gateway's CORS list allows
   http://127.0.0.1:8000 and http://localhost:8000, so keep the default port. */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const portAt = args.indexOf("--port");
const port = portAt >= 0 ? Number(args.splice(portAt, 2)[1]) : 8000;
const root = path.resolve(args[0] || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png"
};
const SKIP_DIRS = new Set([".git", "node_modules", ".amp"]);
const TEXT_EXT = new Set([".md", ".txt", ".html", ".htm", ".json", ".js", ".mjs", ".css", ".csv", ".jsonl", ".yaml", ".yml"]);
const MAX_MATCHES = 200;
const RULES_HEADER = `# Project rules for the partner

# One rule per line. The editor reads this file and also keeps rules saved with
# :remember in this browser's localStorage (boxes-and-arrows:pair-rules).
`;

/* A request path inside root, or null when it would leave it. */
function inside(rel) {
  const full = path.resolve(root, "." + path.posix.normalize("/" + decodeURIComponent(rel)));
  return full === root || full.startsWith(root + path.sep) ? full : null;
}

function* textFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* textFiles(path.join(dir, entry.name));
    } else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase())) {
      yield path.join(dir, entry.name);
    }
  }
}

function grep(pattern, rel) {
  let re;
  try { re = new RegExp(pattern, "i"); } catch { re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); }
  const start = inside(rel || "");
  if (!start || !fs.existsSync(start)) return `No such path: ${rel}`;
  const files = fs.statSync(start).isDirectory() ? textFiles(start) : [start];
  const out = [];
  for (const file of files) {
    if (fs.statSync(file).size > 2_000_000) continue;
    const lines = fs.readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < lines.length && out.length < MAX_MATCHES; i++) {
      if (re.test(lines[i])) out.push(`${path.relative(root, file)}:${i + 1}: ${lines[i].slice(0, 300)}`);
    }
    if (out.length >= MAX_MATCHES) { out.push(`… stopped at ${MAX_MATCHES} matches; narrow the pattern or path`); break; }
  }
  return out.length ? out.join("\n") : "No matches";
}

function listSkills() {
  const dir = path.join(root, ".agents", "skills");
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, "SKILL.md")))
      .map(entry => entry.name)
      .sort();
  } catch { return []; }
}

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/grep") {
    const pattern = url.searchParams.get("pattern");
    if (!pattern) return send(res, 400, "pattern is required");
    return send(res, 200, grep(pattern, url.searchParams.get("path")));
  }
  if (url.pathname === "/api/skills") {
    return send(res, 200, JSON.stringify(listSkills()), TYPES[".json"]);
  }
  if (url.pathname === "/api/pair-rules" && req.method === "POST") {
    // Any page can reach localhost; only the editor's own origin may write.
    if (req.headers.origin !== `http://${req.headers.host}`) return send(res, 403, "Wrong origin");
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 100_000) req.destroy(); });
    req.on("end", () => {
      let rules;
      try { rules = String(JSON.parse(body).rules || ""); } catch { return send(res, 400, "Expected {\"rules\": \"…\"}"); }
      fs.writeFileSync(path.join(root, "pair.rules.md"), RULES_HEADER + (rules.trim() ? "\n" + rules.trim() + "\n" : ""));
      send(res, 200, "ok");
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
  const file = inside(url.pathname);
  if (!file || !fs.existsSync(file)) return send(res, 404, "Not found");
  if (fs.statSync(file).isDirectory()) {
    const index = path.join(file, "index.html");
    if (url.pathname.endsWith("/") && fs.existsSync(index)) return send(res, 200, fs.readFileSync(index), TYPES[".html"]);
    return send(res, 200, fs.readdirSync(file).sort().join("\n"));
  }
  send(res, 200, fs.readFileSync(file), TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`boxes: serving ${root}\n  http://127.0.0.1:${port}/boxes-and-arrows.html`);
});
