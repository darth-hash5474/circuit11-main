import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { DeskFlyAIClient, DeskFlyAIError, OPERATIONS, SCOPES, SpecError, normalizeBaseUrl, parseAgentsFile, type AgentBuild } from "../src/sdk/index.js";
import { TOKENS, startFakeServer, type FakeServer } from "./fake-server.js";

const build = (name: string, extra: Partial<AgentBuild> = {}): AgentBuild =>
  ({ name, base: "scheduler", personality: "friendly", skills: ["handoff"], knowledge: [{ type: "faq", label: "Hours", text: "9-6" }], ...extra });

let server: FakeServer;
const client = (token = TOKENS.full.secret, extra = {}) => new DeskFlyAIClient({ baseUrl: server.url, token, ...extra });
before(async () => { server = await startFakeServer(); });
after(() => server.close());

describe("connecting", () => {
  test("whoami reports the token and sends it as a bearer header", async () => {
    const info = await client().whoami();
    assert.deepEqual(info.scopes, ["agents:read", "agents:write", "runs:execute"]);
    assert.equal(info.name, "ci");
  });

  test("the base URL gets /api/v1 added once", () => {
    assert.equal(normalizeBaseUrl("https://ai.circuit11.com"), "https://ai.circuit11.com/api/v1");
    assert.equal(normalizeBaseUrl("https://ai.circuit11.com/"), "https://ai.circuit11.com/api/v1");
    assert.equal(normalizeBaseUrl("https://ai.circuit11.com/api/v1/"), "https://ai.circuit11.com/api/v1");
  });

  test("a token is never sent over plaintext HTTP to another machine", () => {
    assert.throws(() => normalizeBaseUrl("http://ai.circuit11.com"), /plaintext/);
    assert.throws(() => normalizeBaseUrl("http://10.0.0.5:8000"), /plaintext/);
    assert.throws(() => normalizeBaseUrl("ftp://ai.circuit11.com"), /plaintext/);
    assert.throws(() => normalizeBaseUrl("not a url"), /valid URL/);
    for (const ok of ["http://localhost:8000", "http://127.0.0.1:1", "http://[::1]:8000", "http://dev.localhost"]) {
      assert.doesNotThrow(() => normalizeBaseUrl(ok), ok);
    }
  });

  test("an empty token is refused up front", () => {
    assert.throws(() => new DeskFlyAIClient({ baseUrl: server.url, token: "" }), /token is required/);
  });

  test("bad, expired and missing tokens become typed errors", async () => {
    await assert.rejects(client("cmt_nope").whoami(), (e: DeskFlyAIError) => e instanceof DeskFlyAIError && e.status === 401 && e.code === "invalid_token");
    await assert.rejects(client(TOKENS.expired.secret).agents.list(), (e: DeskFlyAIError) => e.code === "token_expired");
  });

  test("an unreachable server is a status-0 network_error that doesn't leak the token", async () => {
    const dead = new DeskFlyAIClient({ baseUrl: "http://127.0.0.1:1", token: TOKENS.full.secret });
    await assert.rejects(dead.whoami(), (e: DeskFlyAIError) => e.status === 0 && e.code === "network_error" && !e.message.includes(TOKENS.full.secret));
  });

  test("a slow server times out", async () => {
    const slow: typeof fetch = (_url, init) => new Promise((_res, rej) => init?.signal?.addEventListener("abort", () => rej(init.signal!.reason)));
    await assert.rejects(client(TOKENS.full.secret, { fetch: slow, timeoutMs: 20 }).whoami(), (e: DeskFlyAIError) => e.code === "timeout");
  });

  test("redirects are never followed with the token attached", async () => {
    let seen: RequestInit | undefined;
    const spy: typeof fetch = async (_u, init) => { seen = init; return new Response("{}", { status: 200 }); };
    await client(TOKENS.full.secret, { fetch: spy }).whoami();
    assert.equal(seen?.redirect, "error");
  });
});

describe("agents", () => {
  before(() => { server.agents.length = 0; });

  test("create, get, update, list, delete", async () => {
    const c = client();
    const made = await c.agents.create(build("Front desk"));
    assert.match(made.id, /^ag_/);
    assert.equal(made.build.guardrails?.[0], "locked_rule");               // the server normalizes
    assert.equal((await c.agents.get(made.id)).name, "Front desk");
    const changed = await c.agents.update(made.id, build("Front desk", { personality: "professional" }));
    assert.equal(changed.build.personality, "professional");
    assert.equal((await c.agents.list()).length, 1);
    await c.agents.delete(made.id);
    assert.deepEqual(await c.agents.list(), []);
  });

  test("a missing agent is a 404 agent_not_found", async () => {
    await assert.rejects(client().agents.get("nope"), (e: DeskFlyAIError) => e.status === 404 && e.code === "agent_not_found");
  });

  test("a read-only token is refused a write and told which scope it needs", async () => {
    await assert.rejects(client(TOKENS.readonly.secret).agents.create(build("X")),
      (e: DeskFlyAIError) => e.status === 403 && e.code === "insufficient_scope" && e.requiredScope === "agents:write");
    assert.equal((await client(TOKENS.readonly.secret).agents.list()).length, 0);
  });

  test("ids are URL-encoded, never concatenated", async () => {
    await assert.rejects(client().agents.get("../token"), (e: DeskFlyAIError) => e.status === 404);
    assert.ok(server.requests.some((r) => r.path.includes("..%2Ftoken")));
  });

  test("a run returns the reply, and limits arrive as typed errors", async () => {
    const c = client();
    const a = await c.agents.create(build("Runner"));
    const ok = await c.agents.run(a.id, { messages: [{ role: "user", content: "hours?" }], requestId: "r1" });
    assert.equal(ok.reply, "We're open 9-6.");
    await assert.rejects(c.agents.run(a.id, { messages: [{ role: "user", content: "x" }], requestId: "broke" }),
      (e: DeskFlyAIError) => e.status === 402 && e.code === "credits_exhausted" && /upgrade tier/.test(e.message));
    await assert.rejects(c.agents.run(a.id, { messages: [{ role: "user", content: "x" }], requestId: "dup" }),
      (e: DeskFlyAIError) => e.status === 409 && e.code === "request_already_processed");
  });
});

describe("declarative apply", () => {
  before(() => { server.agents.length = 0; });

  test("apply is idempotent: the second run writes nothing", async () => {
    const c = client();
    const entries = [{ build: build("Alpha") }, { build: build("Beta") }];
    const first = await c.agents.apply(entries);
    assert.deepEqual(first.summary, { create: 2 });
    const writes = server.writes;
    const second = await c.agents.apply(entries);
    assert.deepEqual(second.summary, { noop: 2 });
    assert.equal(server.writes, writes);
    assert.deepEqual(second.items.map((i) => i.id), first.items.map((i) => i.id));
  });

  test("apply updates only what changed, and says which fields", async () => {
    const result = await client().agents.apply([{ build: build("Alpha", { personality: "professional" }) }]);
    assert.equal(result.items[0].action, "update");
    assert.deepEqual(result.items[0].changes, ["personality"]);
  });

  test("dry run reports the plan and writes nothing, and needs only agents:read", async () => {
    const writes = server.writes;
    const plan = await client(TOKENS.readonly.secret).agents.apply([{ build: build("Gamma") }], { dryRun: true });
    assert.equal(plan.dry_run, true);
    assert.equal(plan.applied, false);
    assert.deepEqual(plan.summary, { create: 1 });
    assert.equal(server.writes, writes);
    await assert.rejects(client(TOKENS.readonly.secret).agents.apply([{ build: build("Gamma") }]), (e: DeskFlyAIError) => e.requiredScope === "agents:write");
  });

  test("an invalid entry is a normal result (ok=false), nothing is written, and the good entry waits", async () => {
    const writes = server.writes;
    const r = await client().agents.apply([{ build: build("Good") }, { build: build("Bad", { base: "wizard" }) }]);
    assert.equal(r.ok, false);
    assert.deepEqual(r.items.map((i) => i.action), ["create", "invalid"]);
    assert.equal(server.writes, writes);
  });

  test("duplicate names in one file are a conflict", async () => {
    const r = await client().agents.apply([{ build: build("Twin") }, { build: build("Twin") }], { dryRun: true });
    assert.deepEqual(r.items.map((i) => i.action), ["create", "conflict"]);
  });
});

describe("agents.json parsing", () => {
  const good = { version: 1, agents: [{ build: { name: "A" } }, { id: "ag_1", workspace_id: 2, build: { name: "B" } }] };

  test("accepts the object form and a bare array", () => {
    assert.equal(parseAgentsFile(JSON.stringify(good)).length, 2);
    assert.equal(parseAgentsFile(JSON.stringify(good.agents)).length, 2);
  });

  const bad: [string, unknown, RegExp][] = [
    ["a typo in a top-level key", { agent: [] }, /\$\.agent: unknown key/],
    ["agents not an array", { agents: {} }, /\$\.agents: expected an array/],
    ["an unsupported version", { version: 2, agents: [] }, /version 1/],
    ["a typo in an entry key", { agents: [{ bild: {} }] }, /agents\[0\]\.bild: unknown key/],
    ["a missing build", { agents: [{ id: "x" }] }, /agents\[0\]\.build: expected an object/],
    ["a non-string id", { agents: [{ id: 5, build: {} }] }, /\.id: expected a string/],
    ["a fractional workspace", { agents: [{ workspace_id: 1.5, build: {} }] }, /workspace_id: expected a whole number/],
    ["a non-object entry", { agents: ["x"] }, /agents\[0\]: expected an object/],
  ];
  for (const [name, value, pattern] of bad) {
    test(`rejects ${name}`, () => assert.throws(() => parseAgentsFile(JSON.stringify(value)), (e) => e instanceof SpecError && pattern.test(e.message)));
  }
  test("rejects text that isn't JSON", () => assert.throws(() => parseAgentsFile("{nope"), /not valid JSON/));
});

test("the generated tables match what the fake server routes", () => {
  assert.equal(Object.keys(OPERATIONS).length, 8);
  assert.equal(OPERATIONS.applyAgents.scope, "agents:write");
  assert.equal(SCOPES["billing:exempt"].operatorLevel, true);
  assert.equal(SCOPES["agents:read"].operatorLevel, false);
});
