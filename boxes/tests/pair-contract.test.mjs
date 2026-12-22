import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, installStorage } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "layout", "graph", "store", "view", "actions", "pair", "provider"]);
const raw = loadFixture("diagram2.json");

test("proposal op table drives the tool schema, validator and applier", () => {
  const names = BA.PAIR_OPS.slice();
  assert.deepEqual(Object.keys(BA.PROPOSAL_OPS).sort(), names.slice().sort());
  const defs = BA.buildToolDefs(["clr-audit", "entity-formulation"]);
  const propose = defs.find(d => d.function.name === "propose");
  assert.ok(propose, "propose tool is present");
  assert.deepEqual(propose.function.parameters.properties.items.items.properties.op.enum, names);
  for (const name of names) {
    const op = BA.PROPOSAL_OPS[name];
    assert.equal(typeof op.normalize, "function", `${name} normalizes`);
    assert.equal(typeof op.apply, "function", `${name} applies`);
    assert.ok(propose.function.description.includes(op.signature), `${name} schema text is generated`);
  }
  const skillTool = defs.find(d => d.function.name === "read_skill");
  assert.match(skillTool.function.description, /clr-audit, entity-formulation/);
  assert.doesNotMatch(skillTool.function.description, /narrowest-point/, "skill list comes from the runtime list");
});

test("validator rejects an op outside the table", () => {
  installStorage();
  BA.store.loadState(BA.normalizeState(raw), BA.emptyView());
  const res = BA.validateProposalInput(BA.store.state, { title: "x", items: [{ op: "madeUp" }] }, { proposalId: "p9" });
  assert.equal(res.ok, false);
  assert.match(res.error, /unknown op/);
});

test("provider adapter owns request shape, auth, retry and tool-call decoding", async () => {
  installStorage();
  const requests = [];
  let calls = 0;
  const fetchImpl = async (url, opts) => {
    requests.push({ url, opts });
    calls++;
    if (calls === 1) return { ok: false, status: 500, text: async () => "try again" };
    return {
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: "Done",
            tool_calls: [
              { id: "c1", type: "function", function: { name: "propose", arguments: "{\"title\":\"x\"}" } },
              { id: "c2", type: "function", function: { name: "grep", arguments: "{broken" } }
            ]
          }
        }]
      })
    };
  };
  const provider = BA.createProvider({
    fetchImpl,
    getConfig: () => ({ baseUrl: "https://example.test/v1", model: "m1", token: "secret" }),
    retries: 1,
    retryDelayMs: 0
  });
  const msg = await provider.complete([{ role: "user", content: "go" }], { tools: [{ type: "function", function: { name: "propose" } }] });
  assert.equal(calls, 2, "retries a 500 once");
  assert.equal(requests[0].url, "https://example.test/v1/chat/completions");
  assert.equal(requests[0].opts.headers.Authorization, "secret");
  assert.equal(JSON.parse(requests[0].opts.body).tool_choice, "auto");
  assert.equal(msg.content, "Done");
  assert.deepEqual(msg.toolCalls[0], { id: "c1", name: "propose", args: { title: "x" }, parseError: null });
  assert.match(msg.toolCalls[1].parseError, /JSON|Unexpected|Expected/i);
});

test("a request the browser cannot send names the endpoint and the fix", async () => {
  const provider = BA.createProvider({
    fetchImpl: async () => { throw new TypeError("Failed to fetch"); },
    getConfig: () => ({ baseUrl: "https://example.test/v1", model: "m1", token: "" }),
    retries: 0
  });
  await assert.rejects(provider.complete([{ role: "user", content: "go" }]),
    /Could not reach https:\/\/example\.test\/v1\/chat\/completions \(Failed to fetch\)\. Check the URL with :partner setup/);
});
