/** A small stand-in for the Cortex Mods /api/v1 server, routed from the generated OPERATIONS table so it
 *  can't drift from the spec. It mirrors the real rules the SDK and CLI depend on: scopes, expiry, the error
 *  envelope, normalization (so idempotent apply is really exercised) and apply's match-by-name behavior. */
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { OPERATIONS } from "../src/sdk/generated.js";

const secret = (tag: string) => `cmt_${tag.padEnd(8, "0")}_${"x".repeat(43)}`;
export const TOKENS = {
  full: { secret: secret("aaaa1111"), id: "aaaa1111", name: "ci", scopes: ["agents:read", "agents:write", "runs:execute"], expires: 1_800_000_000 },
  readonly: { secret: secret("bbbb2222"), id: "bbbb2222", name: "viewer", scopes: ["agents:read"], expires: 1_800_000_000 },
  expired: { secret: secret("cccc3333"), id: "cccc3333", name: "old", scopes: ["agents:read"], expires: 1_600_000_000 },
};
const JOBS = ["scheduler", "support"];
const LOCKED = "locked_rule";

type Build = { name: string; base: string | null; personality: string | null; skills: string[]; knowledge: unknown[]; guardrails: string[]; integrations: string[] };
interface Stored { id: string; build: Build; created_at: number; updated_at: number }

export interface FakeServer {
  url: string;
  requests: { method: string; path: string }[];
  agents: Stored[];
  writes: number;
  close(): Promise<void>;
}

function normalize(input: any): Build {
  if (input.base && !JOBS.includes(input.base)) throw new Error(`That setup isn't valid: unknown job '${input.base}'`);
  return {
    name: String(input.name ?? ""), base: input.base ?? null, personality: input.personality ?? null,
    skills: input.skills ?? [], knowledge: input.knowledge ?? [], integrations: input.integrations ?? [],
    guardrails: [LOCKED, ...(input.guardrails ?? []).filter((g: string) => g !== LOCKED)],
  };
}
const FIELDS = ["name", "base", "personality", "skills", "knowledge", "guardrails", "integrations"] as const;

export async function startFakeServer(): Promise<FakeServer> {
  const state = { agents: [] as Stored[], writes: 0, clock: 1_700_000_000, seq: 0, requests: [] as { method: string; path: string }[] };
  const err = (status: number, code: string, message: string, extra: object = {}) =>
    ({ status, body: { error: { code, message, ...extra } } });
  const view = (a: Stored) => ({ id: a.id, name: a.build.name, build: a.build, active: false, workspace_id: 1,
    billing_status: "inactive", created_at: a.created_at, updated_at: a.updated_at });
  const tick = () => (state.clock += 60);

  function plan(entries: any[]) {
    const items: any[] = [];
    const claimed = new Set<string>();
    entries.forEach((entry, index) => {
      const item: any = { index, action: "invalid", name: entry.build?.name ?? "", id: entry.id ?? null, workspace_id: entry.workspace_id ?? null, changes: [], message: null, desired: null };
      items.push(item);
      let desired: Build;
      try { desired = normalize(entry.build); } catch (e) { item.message = (e as Error).message; return; }
      if (!desired.name.trim()) { item.message = "Give the agent a name: apply uses it to find the agent again."; return; }
      let existing = entry.id ? state.agents.find((a) => a.id === entry.id) : undefined;
      if (entry.id && !existing) { item.message = "No agent with that id is visible to this token."; return; }
      if (!entry.id) {
        const matches = state.agents.filter((a) => a.build.name === desired.name);
        if (matches.length > 1) { item.action = "conflict"; item.message = `${matches.length} agents in this workspace are named '${desired.name}'. Add an id to say which one you mean.`; return; }
        existing = matches[0];
      }
      const key = existing ? `id:${existing.id}` : `name:${desired.name}`;
      if (claimed.has(key)) { item.action = "conflict"; item.message = "Another entry in this file refers to the same agent."; return; }
      claimed.add(key);
      Object.assign(item, { name: desired.name, workspace_id: 1, desired });
      if (!existing) { item.action = "create"; return; }
      item.id = existing.id;
      item.changes = FIELDS.filter((f) => JSON.stringify(desired[f]) !== JSON.stringify(existing!.build[f]));
      item.action = item.changes.length ? "update" : "noop";
    });
    return items;
  }

  const handlers: Record<string, (ctx: { params: Record<string, string>; body: any; token: typeof TOKENS.full }) => { status: number; body?: unknown }> = {
    getToken: ({ token }) => ({ status: 200, body: { id: token.id, name: token.name, scopes: [...token.scopes].sort(), expires_at: token.expires, operator_access: false, billing_exempt: false } }),
    listAgents: () => ({ status: 200, body: { agents: state.agents.map(view) } }),
    getAgent: ({ params }) => {
      const a = state.agents.find((x) => x.id === params.agent_id);
      return a ? { status: 200, body: view(a) } : err(404, "agent_not_found", "No agent with that id is visible to this token.");
    },
    createAgent: ({ body }) => {
      let build: Build;
      try { build = normalize(body.build); } catch (e) { return err(422, "agent_rejected", (e as Error).message); }
      const t = tick();
      const a: Stored = { id: `ag_${String(++state.seq).padStart(4, "0")}`, build, created_at: t, updated_at: t };
      state.agents.push(a); state.writes++;
      return { status: 201, body: view(a) };
    },
    updateAgent: ({ params, body }) => {
      const a = state.agents.find((x) => x.id === params.agent_id);
      if (!a) return err(404, "agent_not_found", "No agent with that id is visible to this token.");
      try { a.build = normalize(body.build); } catch (e) { return err(422, "agent_rejected", (e as Error).message); }
      a.updated_at = tick(); state.writes++;
      return { status: 200, body: view(a) };
    },
    deleteAgent: ({ params }) => {
      const i = state.agents.findIndex((x) => x.id === params.agent_id);
      if (i < 0) return err(404, "agent_not_found", "No agent with that id is visible to this token.");
      state.agents.splice(i, 1); state.writes++;
      return { status: 204 };
    },
    runAgent: ({ params, body }) => {
      if (!state.agents.some((x) => x.id === params.agent_id)) return err(404, "agent_not_found", "No agent with that id is visible to this token.");
      if (body.messages?.at(-1)?.role !== "user") return err(422, "invalid_request", "The last message must be from the user.");
      if (body.request_id === "dup") return { status: 409, body: { status: "request_already_processed" } };
      if (body.request_id === "broke") return { status: 402, body: { status: "credits_exhausted", action_required: "upgrade_tier" } };
      return { status: 200, body: { request_id: body.request_id ?? "generated", exempt: false, credits_charged: 1, reply: "We're open 9-6.", answered: true, escalate: false, escalation_reason: "", escalation_summary: "" } };
    },
    applyAgents: ({ body }) => {
      const items = plan(body.agents);
      const blocked = items.some((i) => i.action === "invalid" || i.action === "conflict");
      if (!body.dry_run && !blocked) {
        for (const i of items) {
          if (i.action === "create") {
            const t = tick(); const a: Stored = { id: `ag_${String(++state.seq).padStart(4, "0")}`, build: i.desired, created_at: t, updated_at: t };
            state.agents.push(a); i.id = a.id; state.writes++;
          } else if (i.action === "update") {
            const a = state.agents.find((x) => x.id === i.id)!; a.build = i.desired; a.updated_at = tick(); state.writes++;
          }
        }
      }
      const summary: Record<string, number> = {};
      for (const i of items) { summary[i.action] = (summary[i.action] ?? 0) + 1; delete i.desired; }
      const result = { dry_run: !!body.dry_run, ok: !blocked, applied: !body.dry_run && !blocked, summary, items };
      return { status: blocked && !body.dry_run ? 422 : 200, body: result };
    },
  };

  const routes = Object.entries(OPERATIONS).map(([id, op]) => ({
    id, method: op.method, scope: op.scope as string | null,
    regex: new RegExp("^" + op.path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)") + "$"),
  }));

  async function read(req: IncomingMessage): Promise<any> {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    return chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined;
  }

  const server: Server = createServer(async (req, res) => {
    const path = (req.url ?? "").split("?")[0].replace(/^\/api\/v1/, "") || "/";
    state.requests.push({ method: req.method ?? "", path });
    const send = (status: number, body?: unknown) => {
      res.writeHead(status, body === undefined ? {} : { "content-type": "application/json" });
      res.end(body === undefined ? undefined : JSON.stringify(body));
    };
    const bearer = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ""))?.[1];
    const token = Object.values(TOKENS).find((t) => t.secret === bearer);
    if (!bearer) return send(401, err(401, "unauthenticated", "Send an API token as 'Authorization: Bearer <token>'.").body);
    if (!token) return send(401, err(401, "invalid_token", "This token isn't valid.").body);
    if (token.expires * 1000 < Date.now()) return send(401, err(401, "token_expired", "This token has expired. Create a new one.").body);
    for (const route of routes) {
      const m = route.regex.exec(path);
      if (!m || route.method !== req.method) continue;
      const body = await read(req);
      const needed = route.id === "applyAgents" && body?.dry_run ? "agents:read" : route.scope;
      if (needed && !token.scopes.includes(needed)) {
        return send(403, err(403, "insufficient_scope", `This token needs the '${needed}' scope for that.`, { required_scope: needed }).body);
      }
      const out = handlers[route.id]({ params: { ...m.groups }, body, token });
      return send(out.status, out.body);
    }
    send(404, err(404, "not_found", "Not Found").body);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    url, requests: state.requests,
    get agents() { return state.agents; }, get writes() { return state.writes; },
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}
