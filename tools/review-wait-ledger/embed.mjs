#!/usr/bin/env node
/* embed.mjs — regenerate the self-contained data + logic inside index.html.
 *
 *   node tools/review-wait-ledger/embed.mjs            # patch index.html in place
 *   node tools/review-wait-ledger/embed.mjs --check    # exit 1 when index.html is stale
 *
 * Why this exists: the HTML app must work over file:// with zero network and zero
 * build step, so it cannot `import` core.mjs. Rather than hand-maintaining a second
 * copy of the turn clock (which drifts), this script inlines the pure functions of
 * core.mjs verbatim (minus the ESM `export` keywords) into <script id="mirror-core">
 * and inlines the de-identified snapshot into <script id="embedded-data">. The node
 * test suite evaluates that inlined block and asserts the numbers it computes match
 * the CLI's JSON output, so drift is caught by `node --test`.
 */

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildReport, mergeConfig, normalizeSnapshot, DEFAULT_CONFIG } from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, 'fixtures');
const HTML = path.join(HERE, 'index.html');
const CORE = path.join(HERE, 'core.mjs');
export const DEMO_AS_OF = '2026-03-13T17:00:00Z';

export function inlineableCore(coreSource) {
  return coreSource
    .replace(/^export default \{[\s\S]*?\n\};\s*$/m, '')
    .replace(/^export /gm, '')
    .replace(/^#!.*\n/, '')
    .trim();
}

export async function computeEmbedded() {
  const raw = JSON.parse(await readFile(path.join(FIX, 'repo-snapshot.json'), 'utf8'));
  const queueMap = JSON.parse(await readFile(path.join(FIX, 'queue-map.json'), 'utf8'));
  const config = mergeConfig(JSON.parse(await readFile(path.join(FIX, 'config.json'), 'utf8')));
  const { prs, warnings } = normalizeSnapshot(raw, queueMap);
  const report = buildReport({ prs, warnings, asOf: DEMO_AS_OF, config, inputs: {} });
  return {
    as_of: DEMO_AS_OF,
    snapshot: { repo: raw.repo || 'kesor/islo-hackathon', prs },
    queues: queueMap,
    config,
    expected: {
      prs: prs.length,
      merged: report.ledger.completed.n,
      open_non_draft: report.ledger.open_snapshot.open_non_draft,
      open_draft: report.ledger.open_snapshot.open_draft,
      closed_unmerged: report.ledger.open_snapshot.closed_unmerged,
      stale_total: report.board.stale_total,
      median_t1_h: report.ledger.completed.t1_median_h,
      median_t2_h: report.ledger.completed.t2_median_h,
      median_lifetime_h: report.ledger.completed.median_h,
      t1_share: report.ledger.wait_share.t1,
      predicted_wip: report.ledger.little_law.predicted_wip,
    },
  };
}

function patch(html, embedded, core) {
  let out = html;

  const json = JSON.stringify(embedded);
  const dataRe = /(<script id="embedded-data" type="application\/json">)([\s\S]*?)(<\/script>)/;
  if (!dataRe.test(out)) throw new Error('index.html is missing <script id="embedded-data" type="application/json">');
  out = out.replace(dataRe, (_m, a, _b, c) => `${a}\n${json}\n${c}`);

  const coreRe = /(\/\* INLINE_CORE_START \*\/)([\s\S]*?)(\/\* INLINE_CORE_END \*\/)/;
  if (!coreRe.test(out)) throw new Error('index.html is missing the INLINE_CORE markers');
  out = out.replace(coreRe, (_m, a, _b, c) => `${a}\n${core}\n${c}`);

  for (const [key, value] of Object.entries(embedded.expected)) {
    const attr = `data-embedded-${key.replace(/_/g, '-')}`;
    const re = new RegExp(`${attr}="[^"]*"`);
    if (!re.test(out)) throw new Error(`index.html is missing the ${attr} attribute`);
    out = out.replace(re, `${attr}="${value}"`);
  }
  return out;
}

export async function buildHtml(originalHtml) {
  const [coreSource, embedded] = await Promise.all([
    readFile(CORE, 'utf8'),
    computeEmbedded(),
    Promise.resolve(),
  ]);
  const html = originalHtml || (await readFile(HTML, 'utf8'));
  return patch(html, embedded, inlineableCore(coreSource));
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  const current = await readFile(HTML, 'utf8');
  const next = await buildHtml(current);
  if (process.argv.includes('--check')) {
    if (current !== next) {
      console.error('index.html is stale — run: node tools/review-wait-ledger/embed.mjs');
      process.exit(1);
    }
    console.log('index.html is in sync with core.mjs and fixtures/');
  } else {
    await writeFile(HTML, next);
    console.log(`patched ${path.relative(process.cwd(), HTML)} (${next.length} bytes)`);
  }
}
