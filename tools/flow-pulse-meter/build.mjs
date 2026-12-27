#!/usr/bin/env node
/* Flow Pulse Meter — sync the shared core engine and demo fixtures into index.html.
 *
 * The browser UI ships as ONE self-contained HTML file with no external requests.
 * To keep one source of truth, this dev script embeds:
 *   1. core.mjs (with its `export` keywords stripped) into <script id="fpm-core">
 *   2. fixtures/before.json + fixtures/after.json into the demo JSON <script> blocks
 *
 * Usage:
 *   node tools/flow-pulse-meter/build.mjs           # rewrite index.html in place
 *   node tools/flow-pulse-meter/build.mjs --check   # verify index.html is in sync (exit 1 if not)
 *
 * Zero dependencies. Not needed at runtime: index.html works standalone.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE_PATH = path.join(HERE, 'core.mjs');
const HTML_PATH = path.join(HERE, 'index.html');
const BEFORE_PATH = path.join(HERE, 'fixtures', 'before.json');
const AFTER_PATH = path.join(HERE, 'fixtures', 'after.json');

export function stripCoreForBrowser(source) {
  const stripped = source
    .replace(/^export\s+/gm, '')
    .replace(/^#!.*\n/, '');
  const banned = [
    [/\bimport\s+[\w{*]/m, 'import statement'],
    [/\bexport\s+/m, 'export keyword'],
    [/\brequire\s*\(/, 'require()'],
    [/\bprocess\s*\./, 'process access'],
    [/\bnode:/, 'node: builtin'],
    [/<\/script/i, 'literal </script'],
  ];
  for (const [pattern, label] of banned) {
    if (pattern.test(stripped)) {
      throw new Error(`core.mjs cannot be embedded in the browser: found ${label}.`);
    }
  }
  // Syntax check: compiles as a classic script body.
  // eslint-disable-next-line no-new-func
  new Function(`${stripped}\n;return { SCHEMA, buildReport, compareReports, percentile };`);
  return stripped.trimEnd();
}

function embedJson(text) {
  const parsed = JSON.parse(text);
  return JSON.stringify(parsed).replace(/<\//g, '<\\/');
}

function replaceBlock(html, name, payload) {
  const startMarker = `<!-- @${name}:start -->`;
  const endMarker = `<!-- @${name}:end -->`;
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`index.html is missing markers ${startMarker} … ${endMarker}`);
  }
  return html.slice(0, start + startMarker.length) + `\n${payload}\n` + html.slice(end);
}

export function buildIndexHtml() {
  const coreSource = readFileSync(CORE_PATH, 'utf8');
  const core = stripCoreForBrowser(coreSource);
  const beforeJson = embedJson(readFileSync(BEFORE_PATH, 'utf8'));
  const afterJson = embedJson(readFileSync(AFTER_PATH, 'utf8'));
  let html = readFileSync(HTML_PATH, 'utf8');
  html = replaceBlock(html, 'fpm-core', `<script id="fpm-core">\n${core}\n</script>`);
  html = replaceBlock(html, 'fpm-demo-before', `<script id="fpm-demo-before" type="application/json">${beforeJson}</script>`);
  html = replaceBlock(html, 'fpm-demo-after', `<script id="fpm-demo-after" type="application/json">${afterJson}</script>`);
  return html;
}

const isEntry = (() => {
  try {
    return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();

if (isEntry) {
  const check = process.argv.includes('--check');
  const current = readFileSync(HTML_PATH, 'utf8');
  const next = buildIndexHtml();
  if (check) {
    if (current === next) {
      process.stdout.write('index.html is in sync with core.mjs and fixtures/*.json\n');
    } else {
      process.stderr.write('index.html is OUT OF SYNC — run: node tools/flow-pulse-meter/build.mjs\n');
      process.exitCode = 1;
    }
  } else {
    writeFileSync(HTML_PATH, next);
    const kb = (Buffer.byteLength(next, 'utf8') / 1024).toFixed(1);
    process.stdout.write(`wrote index.html (${kb} KiB) with embedded core + demo fixtures\n`);
  }
}
