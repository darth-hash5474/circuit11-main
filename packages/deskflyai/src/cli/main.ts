import { readFile } from "node:fs/promises";
import { DeskFlyAIClient, DeskFlyAIError, SpecError, parseAgentsFile, type ApplyEntry, type ApplyResult } from "../sdk/index.js";
import { UsageError, parseArgs, type Parsed } from "./args.js";
import { ConfigError, configPath, deleteConfig, loadConfig, saveConfig } from "./config.js";
import { agentDetail, agentsTable, planText, tokenDetail } from "./format.js";

export const VERSION = "0.1.0";
export const DEFAULT_URL = "https://ai.circuit11.com";

/** Exit codes. Scripts can rely on these; they are part of the CLI's contract. */
export const EXIT = {
  OK: 0,
  ERROR: 1,          // anything unexpected, or an unreadable config file
  USAGE: 2,          // wrong command or options
  AUTH: 3,           // not logged in, or the token is invalid, expired or revoked
  FORBIDDEN: 4,      // the token lacks the scope for this
  NOT_FOUND: 5,
  INVALID: 6,        // the server or the file rejected the request (including a plan with problems)
  UNAVAILABLE: 7,    // network trouble, a timeout, rate limiting or a server error: retrying may work
  CHANGES: 10,       // `agents apply --dry-run --detailed-exitcode`: the plan has changes to make
} as const;

export interface IO {
  stdout(text: string): void;
  stderr(text: string): void;
  env: Record<string, string | undefined>;
  readStdin(): Promise<string>;
  fetch?: typeof fetch;
}

export const HELP = `deskflyai ${VERSION}: command line for the DeskFlyAI API

Usage:
  deskflyai login [--url URL] [--token-stdin | --token TOKEN]
  deskflyai logout
  deskflyai whoami
  deskflyai agents list
  deskflyai agents get <id>
  deskflyai agents apply -f <file|-> [--dry-run [--detailed-exitcode]]
  deskflyai agents delete <id> --yes

Options:
  --json          Print machine-readable JSON (errors go to stderr as JSON)
  --url URL       Server to use (default ${DEFAULT_URL}; or set DESKFLYAI_URL)
  -f, --file F    agents.json to apply ("-" reads standard input)
  --dry-run       Show what apply would change and write nothing
  --detailed-exitcode
                  With --dry-run: exit 10 if there are changes to make
  -y, --yes       Confirm a delete
  -h, --help      Show this help
  --version       Show the version

Environment:
  DESKFLYAI_TOKEN    API token (overrides the saved login)
  DESKFLYAI_URL      Server URL (overrides the saved login)

The saved login is ~/.config/deskflyai/config.json (mode 0600).
Prefer \`login --token-stdin\` or DESKFLYAI_TOKEN: a --token on the command line lands in your shell history.

Exit codes:
  0 ok   1 error   2 usage   3 not logged in / bad token   4 token lacks the scope
  5 not found   6 rejected (invalid request or plan)   7 network, rate limit or server error
  10 changes pending (--dry-run --detailed-exitcode)
`;

export async function main(argv: string[], io: IO): Promise<number> {
  let json = argv.includes("--json");
  try {
    const parsed = parseArgs(argv);
    json = parsed.flags.json === true;
    return await run(parsed, io);
  } catch (error) {
    return report(error, json, io);
  }
}

function out(io: IO, json: boolean, value: unknown, human: string): void {
  io.stdout((json ? JSON.stringify(value, null, 2) : human) + "\n");
}

async function run(p: Parsed, io: IO): Promise<number> {
  const json = p.flags.json === true;
  if (p.flags.version) {
    io.stdout(`${VERSION}\n`);
    return EXIT.OK;
  }
  const [cmd, sub, ...rest] = p.positionals;
  if (p.flags.help) {
    io.stdout(HELP);
    return EXIT.OK;
  }
  if (!cmd) {
    io.stderr(HELP);          // a bare `deskflyai` is a usage error, so an empty variable in a script can't pass silently
    return EXIT.USAGE;
  }

  if (cmd === "login") return login(p, io, json);
  if (cmd === "logout") {
    const removed = await deleteConfig(io.env);
    out(io, json, { ok: true, removed }, removed ? "Logged out. The saved token was removed." : "Not logged in.");
    return EXIT.OK;
  }

  if (cmd === "whoami") {
    const { client, url } = await connect(p, io);
    const info = await client.whoami();
    out(io, json, { ...info, url }, tokenDetail(info, url));
    return EXIT.OK;
  }

  if (cmd === "agents") {
    // Check the command line and read the file first, so a usage mistake is reported as one (exit 2)
    // even when you aren't logged in, and a bad file never costs a request.
    switch (sub) {
      case "list":
        if (rest.length) throw new UsageError("Usage: deskflyai agents list");
        break;
      case "get":
      case "delete":
      case "apply":
        break;
      default:
        throw new UsageError(sub ? `Unknown command: agents ${sub}` : "Missing command. Try: agents list|get|apply|delete");
    }
    if (sub === "get") one(rest, "agents get <id>");
    if (sub === "delete") {
      one(rest, "agents delete <id> --yes");
      if (!p.flags.yes) throw new UsageError("Deleting is permanent. Pass --yes to confirm.");
    }
    const entries = sub === "apply" ? await readEntries(p, io) : [];
    const { client } = await connect(p, io);
    switch (sub) {
      case "list": {
        const agents = await client.agents.list();
        out(io, json, { agents }, agentsTable(agents));
        return EXIT.OK;
      }
      case "get": {
        const agent = await client.agents.get(rest[0]);
        out(io, json, agent, agentDetail(agent));
        return EXIT.OK;
      }
      case "delete": {
        await client.agents.delete(rest[0]);
        out(io, json, { deleted: rest[0] }, `Deleted ${rest[0]}.`);
        return EXIT.OK;
      }
      default:
        return apply(p, client, entries, json, io);
    }
  }
  throw new UsageError(`Unknown command: ${cmd}`);
}

function one(args: string[], usage: string): string {
  if (args.length !== 1) throw new UsageError(`Usage: deskflyai ${usage}`);
  return args[0];
}

async function login(p: Parsed, io: IO, json: boolean): Promise<number> {
  const url = String(p.flags.url ?? io.env.DESKFLYAI_URL ?? DEFAULT_URL);
  let token: string;
  if (p.flags["token-stdin"]) token = (await io.readStdin()).trim();
  else token = String(p.flags.token ?? io.env.DESKFLYAI_TOKEN ?? "").trim();
  if (!token) throw new UsageError("No token given. Use --token-stdin, set DESKFLYAI_TOKEN, or pass --token.");
  const client = new DeskFlyAIClient({ baseUrl: url, token, fetch: io.fetch });
  const info = await client.whoami();                    // prove the token works before saving it
  const path = await saveConfig(io.env, { url: client.baseUrl.replace(/\/api\/v1$/, ""), token });
  out(io, json, { ...info, url: client.baseUrl.replace(/\/api\/v1$/, ""), config: path },
    `Logged in.\n${tokenDetail(info, client.baseUrl.replace(/\/api\/v1$/, ""))}\nSaved to ${path} (mode 0600).`);
  return EXIT.OK;
}

async function connect(p: Parsed, io: IO): Promise<{ client: DeskFlyAIClient; url: string }> {
  let url = p.flags.url as string | undefined ?? io.env.DESKFLYAI_URL;
  let token = io.env.DESKFLYAI_TOKEN;
  if (!token || !url) {
    const saved = await loadConfig(io.env);
    token ||= saved?.token;
    url ||= saved?.url;
  }
  if (!token) throw new DeskFlyAIError(401, "not_logged_in", "Not logged in.");
  url ||= DEFAULT_URL;
  return { client: new DeskFlyAIClient({ baseUrl: url, token, fetch: io.fetch }), url };
}

async function readEntries(p: Parsed, io: IO): Promise<ApplyEntry[]> {
  const file = p.flags.file;
  if (typeof file !== "string") throw new UsageError("Usage: deskflyai agents apply -f <file|->");
  if (p.flags["detailed-exitcode"] && !p.flags["dry-run"]) throw new UsageError("--detailed-exitcode only makes sense with --dry-run.");
  const text = file === "-" ? await io.readStdin() : await readFile(file, "utf8").catch((e: NodeJS.ErrnoException) => {
    throw new UsageError(`Cannot read ${file}: ${e.code === "ENOENT" ? "no such file" : e.message}`);
  });
  return parseAgentsFile(text);
}

async function apply(p: Parsed, client: DeskFlyAIClient, entries: ApplyEntry[], json: boolean, io: IO): Promise<number> {
  const dryRun = p.flags["dry-run"] === true;
  const result: ApplyResult = await client.agents.apply(entries, { dryRun });
  out(io, json, result, planText(result));
  if (!result.ok) return EXIT.INVALID;
  if (dryRun && p.flags["detailed-exitcode"] && ((result.summary.create ?? 0) + (result.summary.update ?? 0)) > 0) return EXIT.CHANGES;
  return EXIT.OK;
}

function code(e: DeskFlyAIError): number {
  if (e.status === 401) return EXIT.AUTH;
  if (e.status === 403) return EXIT.FORBIDDEN;
  if (e.status === 404) return EXIT.NOT_FOUND;
  if ([400, 402, 409, 422].includes(e.status)) return EXIT.INVALID;
  if (e.status === 0 || e.status === 429 || e.status >= 500) return EXIT.UNAVAILABLE;
  return EXIT.ERROR;
}

function report(error: unknown, json: boolean, io: IO): number {
  let exit: number = EXIT.ERROR;
  let kind = "error";
  let message = error instanceof Error ? error.message : String(error);
  let hint = "";
  if (error instanceof UsageError) {
    exit = EXIT.USAGE; kind = "usage"; hint = "Run `deskflyai --help` for usage.";
  } else if (error instanceof SpecError) {
    exit = EXIT.INVALID; kind = "invalid_file";
  } else if (error instanceof ConfigError) {
    kind = "config";
  } else if (error instanceof DeskFlyAIError) {
    exit = code(error); kind = error.code;
    if (exit === EXIT.AUTH) {
      hint = error.code === "not_logged_in"
        ? "Run `deskflyai login`, or set DESKFLYAI_TOKEN. Create a token in the operator console first."
        : "Create a new token in the operator console, then run `deskflyai login`.";
    }
    if (error.requiredScope) hint = `Create a token that includes the ${error.requiredScope} scope.`;
    if (error.retryAfter) hint = `Retry in ${error.retryAfter} seconds.`;
  } else if (error instanceof TypeError) {
    exit = EXIT.USAGE; kind = "usage";                // e.g. a malformed or plaintext --url
  }
  if (json) io.stderr(JSON.stringify({ error: { code: kind, message, ...(hint ? { hint } : {}) } }, null, 2) + "\n");
  else io.stderr(`error: ${message}\n${hint ? hint + "\n" : ""}`);
  return exit;
}

export { configPath };
