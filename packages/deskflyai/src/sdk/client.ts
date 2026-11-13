import {
  OPERATIONS,
  type Agent,
  type AgentBuild,
  type AgentList,
  type ApplyEntry,
  type ApplyResult,
  type OperationId,
  type RunResult,
  type TokenInfo,
} from "./generated.js";

/** Any failure talking to the API: an HTTP error, a network problem or a timeout. */
export class DeskFlyAIError extends Error {
  /** HTTP status, or 0 when the request never got a response (network error, timeout). */
  readonly status: number;
  /** Stable machine-readable code, e.g. `insufficient_scope`, `agent_not_found`, `credits_exhausted`. */
  readonly code: string;
  /** For `insufficient_scope`: the scope the token is missing. */
  readonly requiredScope?: string;
  /** Seconds to wait before retrying, when the server said so (429). */
  readonly retryAfter?: number;

  constructor(status: number, code: string, message: string, extra: { requiredScope?: string; retryAfter?: number } = {}) {
    super(message);
    this.name = "DeskFlyAIError";
    this.status = status;
    this.code = code;
    this.requiredScope = extra.requiredScope;
    this.retryAfter = extra.retryAfter;
  }
}

export interface ClientOptions {
  /** The API root, e.g. `https://ai.circuit11.com`. `/api/v1` is added if you leave it off. */
  baseUrl: string;
  /** An API token (`cmt_...`). It is only ever sent in the Authorization header. */
  token: string;
  /** Replace the HTTP client (tests, proxies). Defaults to the global `fetch`. */
  fetch?: typeof fetch;
  /** Per-request timeout in milliseconds. Default 60000. */
  timeoutMs?: number;
  userAgent?: string;
}

export interface RunOptions {
  messages: { role: "user" | "assistant"; content: string }[];
  /** Idempotency key: reusing one returns a `request_already_processed` error instead of charging twice. */
  requestId?: string;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** Resolve the API root, and refuse to send a bearer token over plaintext HTTP to anything but this machine. */
export function normalizeBaseUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new TypeError(`Not a valid URL: ${input}`);
  }
  const local = LOCAL_HOSTS.has(url.hostname) || url.hostname.endsWith(".localhost");
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new TypeError("Refusing to send an API token over plaintext HTTP. Use https:// (http:// is allowed only for localhost).");
  }
  let path = url.pathname.replace(/\/+$/, "");
  if (!path.endsWith("/api/v1")) path += "/api/v1";
  return `${url.origin}${path}`;
}

function sub(path: string, params: Record<string, string>): string {
  return path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(params[name] ?? ""));
}

export class DeskFlyAIClient {
  readonly baseUrl: string;
  readonly agents: AgentsApi;
  readonly #token: string;
  readonly #fetch: typeof fetch;
  readonly #timeoutMs: number;
  readonly #userAgent: string;

  constructor(options: ClientOptions) {
    if (!options.token) throw new TypeError("An API token is required.");
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.#token = options.token;
    this.#fetch = options.fetch ?? globalThis.fetch;
    this.#timeoutMs = options.timeoutMs ?? 60_000;
    this.#userAgent = options.userAgent ?? "devforge-deskflyai-sdk/0.1";
    this.agents = new AgentsApi(this);
  }

  /** Describe the token making the call: its name, scopes and expiry. Needs no scope. */
  whoami(): Promise<TokenInfo> {
    return this.request<TokenInfo>("getToken");
  }

  /** @internal One call to the API. `accept` lists extra non-2xx statuses whose JSON body is a normal result. */
  async request<T>(
    op: OperationId,
    options: { params?: Record<string, string>; body?: unknown; accept?: number[] } = {},
  ): Promise<T> {
    const { method, path } = OPERATIONS[op];
    const url = this.baseUrl + sub(path, options.params ?? {});
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.#token}`,
      Accept: "application/json",
      "User-Agent": this.#userAgent,
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";

    let res: Response;
    try {
      res = await this.#fetch(url, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(this.#timeoutMs),
        redirect: "error",      // never follow a redirect with the token attached
      });
    } catch (cause) {
      const timedOut = cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError");
      throw new DeskFlyAIError(0, timedOut ? "timeout" : "network_error",
        timedOut ? `The request timed out after ${this.#timeoutMs} ms.` : `Could not reach ${new URL(url).origin}.`);
    }

    if (res.status === 204) return undefined as T;
    const text = await res.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = undefined;
    }
    if (res.ok || options.accept?.includes(res.status)) return json as T;
    throw errorFrom(res, json);
  }
}

function errorFrom(res: Response, json: unknown): DeskFlyAIError {
  const body = (json ?? {}) as Record<string, any>;
  const retry = Number(res.headers.get("retry-after"));
  const retryAfter = Number.isFinite(retry) && retry > 0 ? retry : undefined;
  if (body.error && typeof body.error === "object") {
    const e = body.error as { code?: string; message?: string; required_scope?: string };
    return new DeskFlyAIError(res.status, e.code ?? "http_error", e.message ?? `HTTP ${res.status}`,
      { requiredScope: e.required_scope, retryAfter });
  }
  if (typeof body.status === "string") {          // run limits: {"status": "credits_exhausted", "action_required": ...}
    const hint = body.action_required ? ` (${String(body.action_required).replace(/_/g, " ")})` : "";
    return new DeskFlyAIError(res.status, body.status, `${body.status.replace(/_/g, " ")}${hint}`, { retryAfter });
  }
  return new DeskFlyAIError(res.status, "http_error", `The server answered HTTP ${res.status}.`, { retryAfter });
}

export class AgentsApi {
  constructor(private readonly client: DeskFlyAIClient) {}

  async list(): Promise<Agent[]> {
    return (await this.client.request<AgentList>("listAgents")).agents;
  }

  get(id: string): Promise<Agent> {
    return this.client.request<Agent>("getAgent", { params: { agent_id: id } });
  }

  create(build: AgentBuild, options: { workspaceId?: number } = {}): Promise<Agent> {
    return this.client.request<Agent>("createAgent", {
      body: { build, ...(options.workspaceId === undefined ? {} : { workspace_id: options.workspaceId }) },
    });
  }

  update(id: string, build: AgentBuild): Promise<Agent> {
    return this.client.request<Agent>("updateAgent", { params: { agent_id: id }, body: { build } });
  }

  async delete(id: string): Promise<void> {
    await this.client.request<void>("deleteAgent", { params: { agent_id: id } });
  }

  /**
   * Make these agents exist exactly as written. Idempotent: applying the same entries twice changes nothing
   * the second time. Nothing is ever deleted. With `dryRun` only the plan is returned (needs just agents:read).
   *
   * An invalid or partly failed apply is a normal result, not an exception: check `result.ok` and `result.items`.
   * Anything else (bad token, missing scope, server trouble) throws a {@link DeskFlyAIError}.
   */
  apply(agents: ApplyEntry[], options: { dryRun?: boolean } = {}): Promise<ApplyResult> {
    return this.client.request<ApplyResult>("applyAgents", {
      body: { agents, dry_run: options.dryRun ?? false },
      accept: [409, 422],
    });
  }

  /** Send messages to an agent and get its reply. Uses one message credit on managed workspaces. */
  run(id: string, options: RunOptions): Promise<RunResult> {
    return this.client.request<RunResult>("runAgent", {
      params: { agent_id: id },
      body: { messages: options.messages, ...(options.requestId ? { request_id: options.requestId } : {}) },
    });
  }
}
