// Shared setup for the server tests: a real Postgres engine in memory, and a client that keeps its cookie.
import type { Hono } from 'hono';
import { createApp, CSRF_HEADER, CSRF_VALUE, SESSION_COOKIE } from './app.ts';
import { Auth } from './auth.ts';
import type { Config } from './config.ts';
import { pgliteDb } from './db.ts';
import { Links } from './links.ts';
import type { Mail, Mailer } from './mailer.ts';
import { migrate } from './migrations.ts';

export const EMAIL = 'operator@example.com';
export const SSO_SECRET = 'x'.repeat(40);

/** Collects the emails the server would send, so tests can read the code out of them. */
export class CaptureMailer implements Mailer {
  sent: Mail[] = [];
  async send(mail: Mail): Promise<void> {
    this.sent.push(mail);
  }
  lastCode(): string {
    const m = /sign-in code is ([A-Z0-9]{8})/.exec(this.sent.filter((x) => x.subject.includes('sign-in code')).at(-1)?.text ?? '');
    if (!m) throw new Error('no sign-in code was emailed');
    return m[1]!;
  }
}

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    production: false,
    port: 0,
    databaseUrl: undefined,
    dataKey: Buffer.alloc(32, 7),
    cookieSecure: false,
    trustProxy: false,
    clientIpHeader: '',
    operatorEmail: EMAIL,
    resendKey: '',
    resendFrom: '',
    keyTtlS: 20 * 24 * 3600,
    ssoApps: { outreach: { url: 'https://outreach.example.com/sso', secret: SSO_SECRET } },
    ssoWarnings: [],
    staticDir: '/nonexistent-static-dir',
    host: '127.0.0.1',
    canonicalHost: 'circuit11.com',
    redirectHosts: ['www.circuit11.com', 'devforgeict.com', 'prairiewebstudio.com'],
    toolsHost: 'tools.example.com',
    tools: { receptionist: 'http://receptionist.test', outreach: 'http://outreach.test' },
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    contactTo: 'inbox@example.com',
    dashboardEnabled: true,
    dashboardMissing: [],
    sessionTtlS: 12 * 3600,
    pendingSessionTtlS: 30 * 60,
    ...overrides,
  };
}

export async function makeWorld(overrides: Partial<Config> = {}) {
  const config = testConfig(overrides);
  const db = await pgliteDb();
  await migrate(db);
  const mailer = new CaptureMailer();
  const auth = new Auth(db, config, mailer);
  await auth.ensureOperator();
  const links = new Links(db);
  await links.seedDefaults();
  const app = createApp({ config, auth, links });
  return { config, db, auth, links, app, mailer, client: () => makeClient(app) };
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
    /** Steps 1 and 2: ask for a code and enter it. The session is still locked afterwards. */
    emailIn: async (mailer: CaptureMailer, email = EMAIL) => {
      await call('POST', '/api/auth/email', { email });
      await new Promise((r) => setTimeout(r, 20)); // the send is not awaited by the route
      return call('POST', '/api/auth/email/verify', { email, code: mailer.lastCode() });
    },
  };
}
