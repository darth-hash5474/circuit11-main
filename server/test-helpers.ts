// Shared setup for the server tests: a real Postgres engine in memory, and a client that keeps its cookie.
import type { Hono } from 'hono';
import { createApp, CSRF_HEADER, CSRF_VALUE, SESSION_COOKIE } from './app.ts';
import { Auth } from './auth.ts';
import type { Config } from './config.ts';
import { Contacts } from './contact.ts';
import type { Mailer } from './contact.ts';
import { pgliteDb } from './db.ts';
import { Links } from './links.ts';
import { migrate } from './migrations.ts';
import * as totp from './totp.ts';

export const EMAIL = 'operator@example.com';
export const PASSWORD = 'correct horse battery 42';

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    production: false,
    port: 0,
    databaseUrl: undefined,
    dataKey: Buffer.alloc(32, 7),
    cookieSecure: false,
    trustProxy: false,
    requireMfa: true,
    mfaWindowS: 4 * 3600,
    staticDir: '/nonexistent-static-dir',
    canonicalHost: 'devforgeict.com',
    redirectHosts: new Set(['www.devforgeict.com']),
    resendApiKey: undefined,
    resendFrom: undefined,
    contactTo: 'operator@example.com',
    scryptN: 1024, // fast hashing in tests only; production uses 2^15
    sessionTtlS: 7 * 24 * 3600,
    ...overrides,
  };
}

export async function makeWorld(overrides: Partial<Config> = {}, opts: { mailer?: Mailer | null } = {}) {
  const config = testConfig(overrides);
  const db = await pgliteDb();
  await migrate(db);
  const auth = new Auth(db, config);
  const links = new Links(db);
  await links.seedDefaults();
  const contacts = new Contacts(db, config.dataKey, opts.mailer ?? null);
  const app = createApp({ config, auth, links, contacts });
  await auth.createOperator(EMAIL, PASSWORD);
  return { config, db, auth, links, contacts, app, client: () => makeClient(app) };
}

type World = Awaited<ReturnType<typeof makeWorld>>;

/** A client signed in with the authenticator set up and unlocked, the state the dashboard needs. */
export async function unlockedClient(world: World) {
  const c = world.client();
  const login = await c.login();
  if (login.status !== 200) throw new Error(`login failed: ${login.text}`);
  const begun = await c.post('/api/auth/mfa/begin', { password: PASSWORD });
  if (begun.status !== 200) throw new Error(`mfa begin failed: ${begun.text}`);
  const done = await c.post('/api/auth/mfa/confirm', { code: totp.codeAt(begun.json.secret as string) });
  if (done.status !== 200) throw new Error(`mfa confirm failed: ${done.text}`);
  return c;
}

export interface Reply {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
  text: string;
  headers: Headers;
}

export function makeClient(app: Hono<never> | { request: Hono['request'] }) {
  let cookie = '';
  async function call(method: string, path: string, body?: unknown, extra: Record<string, string> = {}): Promise<Reply> {
    const headers: Record<string, string> = { [CSRF_HEADER]: CSRF_VALUE, ...extra };
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    const match = set && new RegExp(`^${SESSION_COOKIE}=([^;]*)`).exec(set);
    if (match) cookie = match[1] ? `${SESSION_COOKIE}=${match[1]}` : '';
    const text = await res.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      // not JSON
    }
    return { status: res.status, json, text, headers: res.headers };
  }
  return {
    call,
    get: (path: string) => call('GET', path),
    post: (path: string, body: unknown = {}) => call('POST', path, body),
    put: (path: string, body: unknown = {}) => call('PUT', path, body),
    del: (path: string) => call('DELETE', path),
    /** The raw session token in this client's cookie. */
    token: () => cookie.slice(SESSION_COOKIE.length + 1),
    login: (password = PASSWORD, email = EMAIL) => call('POST', '/api/auth/login', { email, password }),
  };
}
