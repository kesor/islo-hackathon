// Guard test: no source file under src/ may add an empty catch block.
// This file scans sources and compares the number of matches against zero,
// so a bare mention of the pattern elsewhere is not enough to count as a guard.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const EMPTY_CATCH = 'catch (e) {}';
const EXPECTED = 0;
const ROOTS = ['src'];

async function collect(dir, out) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, out);
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs') || entry.name.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

export async function scan() {
  const files = [];
  for (const root of ROOTS) await collect(root, files);
  let hits = 0;
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    hits += text.split(EMPTY_CATCH).length - 1;
  }
  return hits;
}

assert.equal(await scan(), EXPECTED, 'empty catch blocks found in src/');
