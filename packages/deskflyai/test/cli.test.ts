import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { EXIT, VERSION, main } from "../src/cli/main.js";
import { TOKENS, startFakeServer, type FakeServer } from "./fake-server.js";

const GOLDEN = new URL("../../test/golden/", import.meta.url);
const UPDATE = process.env.UPDATE_GOLDEN === "1";
const posix = process.platform !== "win32";

let server: FakeServer;
let home: string;
let work: string;
const everything: string[] = [];

const entry = (name: string, extra: object = {}) =>
  ({ build: { name, base: "scheduler", personality: "friendly", skills: ["handoff"], knowledge: [{ type: "faq", label: "Hours", text: "9-6" }], ...extra } });
const file = async (name: string, content: unknown) => {
  const path = join(work, name);
  await writeFile(path, typeof content === "string" ? content : JSON.stringify(content, null, 2));
  return path;
};

async function cli(args: string[], opts: { stdin?: string; env?: Record<string, string> } = {}) {
  let stdout = "", stderr = "";
  const code = await main(args, {
    stdout: (t) => void (stdout += t), stderr: (t) => void (stderr += t),
    env: { XDG_CONFIG_HOME: home, HOME: home, ...opts.env },
    readStdin: async () => opts.stdin ?? "",
  });
  everything.push(stdout, stderr);
  return { code, stdout, stderr };
}

/** Compare a run to its golden file (UPDATE_GOLDEN=1 rewrites them; read the diff before committing). */
async function golden(name: string, args: string[], r: { code: number; stdout: string; stderr: string }) {
  const clean = (s: string) => s.split(server.url).join("http://fake").split(home).join("<CONFIG_HOME>").split(work).join("<WORK>");
  const text = `$ deskflyai ${args.map(clean).join(" ")}\nexit: ${r.code}\n--- stdout ---\n${clean(r.stdout)}--- stderr ---\n${clean(r.stderr)}`;
  const target = new URL(`${name}.txt`, GOLDEN);
  if (UPDATE) { await writeFile(target, text); return; }
  assert.equal(text, await readFile(target, "utf8"), `golden mismatch: ${name} (run with UPDATE_GOLDEN=1 to review)`);
}

async function step(name: string, args: string[], expected: number, opts: Parameters<typeof cli>[1] = {}) {
  const r = await cli(args, opts);
  await golden(name, args, r);
  assert.equal(r.code, expected, `${name}: exit ${r.code}\n${r.stdout}${r.stderr}`);
  return r;
}

before(async () => {
  server = await startFakeServer();
  home = await mkdtemp(join(tmpdir(), "deskflyai-home-"));
  work = await mkdtemp(join(tmpdir(), "deskflyai-work-"));
});
after(async () => {
  await server.close();
  await rm(home, { recursive: true, force: true });
  await rm(work, { recursive: true, force: true });
});

// ---------------------------------------------------------------- usage and help
test("help, version and usage errors", async () => {
  await step("help", ["--help"], EXIT.OK);
  assert.equal((await cli(["--version"])).stdout, `${VERSION}\n`);
  await step("usage-bare", [], EXIT.USAGE);
  await step("usage-unknown-command", ["frobnicate"], EXIT.USAGE);
  await step("usage-unknown-option", ["agents", "list", "--bogus"], EXIT.USAGE);
  await step("usage-missing-agents-subcommand", ["agents"], EXIT.USAGE);
  await step("usage-json-error", ["agents", "frob", "--json"], EXIT.USAGE);
  assert.equal((await cli(["agents", "get"])).code, EXIT.USAGE);
  assert.equal((await cli(["agents", "get", "a", "b"])).code, EXIT.USAGE);
  assert.equal((await cli(["agents", "apply", "--dry-run", "--detailed-exitcode"])).code, EXIT.USAGE);
  assert.equal((await cli(["agents", "apply", "-f", "x", "--detailed-exitcode"])).code, EXIT.USAGE);
  assert.equal((await cli(["--url"])).code, EXIT.USAGE);
  assert.equal((await cli(["--json=yes", "whoami"])).code, EXIT.USAGE);
});

// ---------------------------------------------------------------- login and the config file
test("not logged in is exit 3", async () => {
  await step("whoami-not-logged-in", ["whoami"], EXIT.AUTH);
});

test("login needs a token and a safe URL", async () => {
  await step("login-no-token", ["login", "--url", server.url], EXIT.USAGE);
  const plain = await cli(["login", "--url", "http://deskflyai.example", "--token", TOKENS.full.secret]);
  assert.equal(plain.code, EXIT.USAGE);
  assert.match(plain.stderr, /plaintext/);
});

test("login rejects a bad or expired token and saves nothing", async () => {
  await step("login-bad-token", ["login", "--url", server.url, "--token-stdin"], EXIT.AUTH, { stdin: "cmt_nope\n" });
  await step("login-expired-token", ["login", "--url", server.url, "--token-stdin"], EXIT.AUTH, { stdin: TOKENS.expired.secret });
  await assert.rejects(stat(join(home, "deskflyai", "config.json")), /ENOENT/);
});

test("login saves the config privately and never prints the token", async () => {
  await step("login", ["login", "--url", server.url, "--token-stdin"], EXIT.OK, { stdin: TOKENS.full.secret + "\n" });
  const path = join(home, "deskflyai", "config.json");
  assert.deepEqual(JSON.parse(await readFile(path, "utf8")), { url: server.url, token: TOKENS.full.secret });
  if (posix) {
    assert.equal((await stat(path)).mode & 0o777, 0o600);
    assert.equal((await stat(join(home, "deskflyai"))).mode & 0o777, 0o700);
  }
});

test("whoami uses the saved login", async () => {
  await step("whoami", ["whoami"], EXIT.OK);
  await step("whoami-json", ["whoami", "--json"], EXIT.OK);
});

test("a config file other users can read is refused, with the fix in the message", { skip: !posix }, async () => {
  const path = join(home, "deskflyai", "config.json");
  await chmod(path, 0o644);
  await step("config-too-open", ["whoami"], EXIT.ERROR);
  const viaEnv = await cli(["whoami"], { env: { DESKFLYAI_TOKEN: TOKENS.full.secret, DESKFLYAI_URL: server.url } });
  assert.equal(viaEnv.code, EXIT.OK);                         // env credentials don't touch the file at all
  await chmod(path, 0o600);
  assert.equal((await cli(["whoami"])).code, EXIT.OK);
});

test("env and --url override the saved login", async () => {
  const other = await cli(["whoami", "--json"], { env: { DESKFLYAI_TOKEN: TOKENS.readonly.secret } });
  assert.equal(JSON.parse(other.stdout).name, "viewer");
  assert.equal((await cli(["whoami", "--url", "http://127.0.0.1:1"])).code, EXIT.UNAVAILABLE);
});

// ---------------------------------------------------------------- agents
test("list is empty, then apply plans, applies, and is idempotent", async () => {
  await step("agents-list-empty", ["agents", "list"], EXIT.OK);
  const two = await file("agents.json", { version: 1, agents: [entry("Alpha"), entry("Beta")] });

  await step("apply-dry-run", ["agents", "apply", "-f", two, "--dry-run"], EXIT.OK);
  assert.equal(server.agents.length, 0);
  await step("apply-dry-run-detailed", ["agents", "apply", "-f", two, "--dry-run", "--detailed-exitcode"], EXIT.CHANGES);
  assert.equal(server.agents.length, 0);

  await step("apply-create", ["agents", "apply", "-f", two], EXIT.OK);
  assert.equal(server.agents.length, 2);

  const writes = server.writes;
  await step("apply-again-noop", ["agents", "apply", "-f", two], EXIT.OK);
  await step("apply-dry-run-detailed-clean", ["agents", "apply", "-f", two, "--dry-run", "--detailed-exitcode"], EXIT.OK);
  assert.equal(server.writes, writes, "a second apply must not write");

  const changed = await file("changed.json", { agents: [entry("Alpha", { personality: "professional" }), entry("Beta")] });
  await step("apply-dry-run-update", ["agents", "apply", "-f", changed, "--dry-run", "--detailed-exitcode"], EXIT.CHANGES);
  await step("apply-update", ["agents", "apply", "-f", changed], EXIT.OK);
  await step("apply-json", ["agents", "apply", "-f", changed, "--json"], EXIT.OK);
});

test("apply can read the file from standard input", async () => {
  const r = await cli(["agents", "apply", "-f", "-", "--dry-run", "--json"], { stdin: JSON.stringify([entry("Alpha")]) });
  assert.equal(r.code, EXIT.OK);
  assert.deepEqual(JSON.parse(r.stdout).summary, { update: 1 });      // Alpha was changed to professional above
});

test("list and get", async () => {
  await step("agents-list", ["agents", "list"], EXIT.OK);
  await step("agents-list-json", ["agents", "list", "--json"], EXIT.OK);
  await step("agents-get", ["agents", "get", "ag_0001"], EXIT.OK);
  await step("agents-get-json", ["agents", "get", "ag_0001", "--json"], EXIT.OK);
  await step("agents-get-missing", ["agents", "get", "ag_9999"], EXIT.NOT_FOUND);
  await step("agents-get-missing-json", ["agents", "get", "ag_9999", "--json"], EXIT.NOT_FOUND);
});

test("an invalid plan exits 6 and changes nothing", async () => {
  const writes = server.writes;
  const bad = await file("bad.json", { agents: [entry("Good"), entry("Bad", { base: "wizard" })] });
  await step("apply-invalid", ["agents", "apply", "-f", bad], EXIT.INVALID);
  await step("apply-invalid-json", ["agents", "apply", "-f", bad, "--json"], EXIT.INVALID);
  assert.equal(server.writes, writes);
  const twins = await file("twins.json", { agents: [entry("Twin"), entry("Twin")] });
  await step("apply-conflict", ["agents", "apply", "-f", twins, "--dry-run"], EXIT.INVALID);
});

test("file problems are caught before any request", async () => {
  const before = server.requests.length;
  await step("apply-missing-file", ["agents", "apply", "-f", join(work, "nope.json")], EXIT.USAGE);
  await step("apply-not-json", ["agents", "apply", "-f", await file("broken.json", "{oops")], EXIT.INVALID);
  await step("apply-bad-shape", ["agents", "apply", "-f", await file("typo.json", { agent: [] })], EXIT.INVALID);
  assert.equal(server.requests.length, before);
});

test("delete needs --yes", async () => {
  await step("delete-no-yes", ["agents", "delete", "ag_0002"], EXIT.USAGE);
  assert.equal(server.agents.length, 2);
  await step("delete", ["agents", "delete", "ag_0002", "--yes"], EXIT.OK);
  await step("delete-json", ["agents", "delete", "ag_0001", "-y", "--json"], EXIT.OK);
  assert.equal(server.agents.length, 0);
  await step("delete-missing", ["agents", "delete", "ag_0002", "--yes"], EXIT.NOT_FOUND);
});

// ---------------------------------------------------------------- scopes and failures
test("a read-only token can plan but not apply, and the error says which scope to get", async () => {
  const viewer = { env: { DESKFLYAI_TOKEN: TOKENS.readonly.secret, DESKFLYAI_URL: server.url } };
  const f = await file("one.json", { agents: [entry("Solo")] });
  await step("scope-dry-run-ok", ["agents", "apply", "-f", f, "--dry-run"], EXIT.OK, viewer);
  await step("scope-apply-forbidden", ["agents", "apply", "-f", f], EXIT.FORBIDDEN, viewer);
  await step("scope-apply-forbidden-json", ["agents", "apply", "-f", f, "--json"], EXIT.FORBIDDEN, viewer);
  await step("scope-delete-forbidden", ["agents", "delete", "x", "--yes"], EXIT.FORBIDDEN, viewer);
});

test("an unreachable server is exit 7", async () => {
  await step("network-error", ["agents", "list"], EXIT.UNAVAILABLE, { env: { DESKFLYAI_TOKEN: TOKENS.full.secret, DESKFLYAI_URL: "http://127.0.0.1:1" } });
});

test("logout removes the saved token", async () => {
  await step("logout", ["logout"], EXIT.OK);
  await assert.rejects(stat(join(home, "deskflyai", "config.json")), /ENOENT/);
  await step("logout-again", ["logout"], EXIT.OK);
  assert.equal((await cli(["agents", "list"])).code, EXIT.AUTH);
});

test("login can take the token from the environment, and --json prints no secret", async () => {
  const r = await cli(["login", "--url", server.url, "--json"], { env: { DESKFLYAI_TOKEN: TOKENS.full.secret } });
  assert.equal(r.code, EXIT.OK);
  assert.equal(JSON.parse(r.stdout).name, "ci");
  assert.ok(!("token" in JSON.parse(r.stdout)));
  await mkdir(join(home, "deskflyai"), { recursive: true });
});

test("no command ever printed a token", () => {
  assert.ok(everything.length > 50);
  for (const secret of Object.values(TOKENS).map((t) => t.secret)) {
    assert.ok(!everything.some((o) => o.includes(secret)), "a token leaked into output");
  }
});
