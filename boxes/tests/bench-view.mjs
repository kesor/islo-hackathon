// Command-line benchmark for the pure view model.
// Usage: node boxes/tests/bench-view.mjs
// Generates 500 nodes, 800 links and several folds, then times computeView.

import { performance } from "node:perf_hooks";
import { loadModules } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "graph", "store", "view"]);

const NODE_COUNT = 500;
const LINK_COUNT = 800;
const FOLDS = [500, 450, 300, 200, 100]; // several nested/deep branches
const RUNS = 25;
const WARMUP = 5;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function buildFixtureDoc() {
  const nodes = [];
  for (let i = 1; i <= NODE_COUNT; i++) {
    nodes.push(BA.makeNode({
      id: i,
      x: (i % 25) * 240,
      y: Math.floor((i - 1) / 25) * 140,
      header: `N${i}`,
      text: `Benchmark card ${i} with representative wrapped text.`
    }));
  }
  const links = [];
  const seen = new Set();
  const add = (source, target) => {
    if (source === target || source <= 0 || target <= 0 || source > NODE_COUNT || target > NODE_COUNT) return false;
    if (source > target) [source, target] = [target, source]; // keep acyclic direction
    const key = `${source}>${target}`;
    if (seen.has(key)) return false;
    seen.add(key);
    links.push(BA.makeLink({ id: links.length + 1, source, target }));
    return true;
  };
  // Two deep upstream chains plus parent links give large exclusive feeder sets.
  for (let i = 2; i <= NODE_COUNT; i++) {
    add(Math.max(1, i - 2), i);
  }
  // Fill to exactly LINK_COUNT links with deterministic long edges.
  const rand = rng(20261219);
  let guard = 0;
  while (links.length < LINK_COUNT && guard < 20000) {
    guard++;
    const a = 1 + Math.floor(rand() * NODE_COUNT);
    const b = 1 + Math.floor(rand() * NODE_COUNT);
    add(a, b);
  }
  return { version: 3, nodes, links, nextNodeId: NODE_COUNT + 1, nextLinkId: links.length + 1, deleted: { nodes: [], links: [] } };
}

const doc = buildFixtureDoc();
const view = { folded: FOLDS, isolate: null };
const model = BA.computeView(doc, view);
if (doc.nodes.length !== NODE_COUNT || doc.links.length !== LINK_COUNT) {
  throw new Error(`fixture size mismatch: ${doc.nodes.length} nodes, ${doc.links.length} links`);
}
if (model.foldCounts.size !== FOLDS.length) {
  throw new Error(`expected ${FOLDS.length} visible fold targets with counts, got ${model.foldCounts.size}`);
}

// Confirm repeated badge queries reuse the cached feeder set from the single adjacency build.
const sampleId = FOLDS[0];
if (model.feedersOf(sampleId) !== model.feedersOf(sampleId)) {
  throw new Error("feedersOf should reuse the cached set");
}

for (let i = 0; i < WARMUP; i++) BA.computeView(doc, view);
const times = [];
for (let i = 0; i < RUNS; i++) {
  const t0 = performance.now();
  BA.computeView(doc, view);
  times.push(performance.now() - t0);
}
times.sort((a, b) => a - b);
const sum = times.reduce((a, b) => a + b, 0);
const median = times[Math.floor(times.length / 2)];
const p95 = times[Math.floor(times.length * 0.95)];
const mean = sum / times.length;
const summary = {
  fixture: { nodes: doc.nodes.length, links: doc.links.length, folds: FOLDS.length },
  runs: RUNS,
  warmup: WARMUP,
  visibleNodesAfterFolds: model.visibleCount,
  foldCounts: Object.fromEntries([...model.foldCounts.entries()]),
  totalNodeMs: {
    min: Number(times[0].toFixed(3)),
    median: Number(median.toFixed(3)),
    mean: Number(mean.toFixed(3)),
    p95: Number(p95.toFixed(3)),
    max: Number(times[times.length - 1].toFixed(3))
  }
};
console.log(JSON.stringify(summary, null, 2));
console.log(`computeView: 500 nodes, 800 links, 5 folds — median ${median.toFixed(3)} ms, mean ${mean.toFixed(3)} ms (${RUNS} runs)`);
