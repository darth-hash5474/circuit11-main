// Shared setup for the server tests: a real Postgres engine in memory, and a small client.
import type { Hono } from 'hono';
import { createApp, CSRF_HEADER, CSRF_VALUE } from './app.ts';
import type { Config } from './config.ts';
import { pgliteDb } from './db.ts';
import type { Mail, Mailer } from './mailer.ts';
import { migrate } from './migrations.ts';

export const EMAIL = 'orders@example.com';

/** Collects the emails the server would send, so tests can read them. */
export class CaptureMailer implements Mailer {
  sent: Mail[] = [];
  async send(mail: Mail): Promise<void> {
    this.sent.push(mail);
  }
}

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    production: false,
    port: 0,
    databaseUrl: undefined,
    trustProxy: false,
    clientIpHeader: '',
    orderEmail: EMAIL,
    resendKey: '',
    resendFrom: '',
    staticDir: '/nonexistent-static-dir',
    host: '127.0.0.1',
    canonicalHost: 'circuit11.com',
    redirectHosts: ['www.circuit11.com', 'devforgeict.com', 'prairiewebstudio.com'],
    toolsHost: 'tools.example.com',
    tools: { receptionist: 'http://receptionist.test', outreach: 'http://outreach.test' },
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    contactTo: 'inbox@example.com',
    ordersEnabled: true,
    ...overrides,
  };
}

export async function makeWorld(overrides: Partial<Config> = {}) {
  const config = testConfig(overrides);
  const db = await pgliteDb();
  await migrate(db);
  const mailer = new CaptureMailer();
  const app = createApp({ config });
  return { config, db, app, mailer, client: () => makeClient(app) };
}

export interface Reply {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
  text: string;
  headers: Headers;
}

export function makeClient(app: Hono<never> | { request: Hono['request'] }) {
  async function call(method: string, path: string, body?: unknown, extra: Record<string, string> = {}): Promise<Reply> {
    const headers: Record<string, string> = { [CSRF_HEADER]: CSRF_VALUE, ...extra };
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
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
  };
}
