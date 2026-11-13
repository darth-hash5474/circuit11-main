// The public side of the server: health check, hostnames, the contact form, and running without the dashboard.
import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { makeWorld, testConfig } from './test-helpers.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

interface Sent {
  url: string;
  auth: string | null;
  body: Record<string, unknown>;
}
function stubResend(status = 200): Sent[] {
  const sent: Sent[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    sent.push({
      url: String(url),
      auth: new Headers(init?.headers).get('authorization'),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    return new Response('{}', { status });
  }) as typeof fetch;
  return sent;
}

const form = {
  customerName: 'Ann',
  business: "Ann's Cafe",
  email: 'ann@example.com',
  phone: '555-0100',
  address: 'Wichita, KS',
  message: 'I need a site.',
};
const post = (app: ReturnType<typeof createApp>, body: unknown, headers: Record<string, string> = {}) =>
  app.request('/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

test('the health check answers ok and is never cached', async () => {
  const { app } = await makeWorld();
  const res = await app.request('/healthz');
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'ok');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('other hostnames are redirected to the main one, keeping path and query', async () => {
  const { app } = await makeWorld();
  for (const host of ['www.devforgeict.com', 'prairiewebstudio.com']) {
    const res = await app.request('http://x/services?plan=a', { headers: { host } });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://devforgeict.com/services?plan=a');
  }
  assert.notEqual((await app.request('/healthz', { headers: { host: 'devforgeict.com' } })).status, 301);
});

test('the contact form needs no sign-in or dashboard header, and sends both emails', async () => {
  const sent = stubResend();
  const { app } = await makeWorld({ resendKey: 'rk', resendFrom: 'hi@devforgeict.com' });
  const res = await post(app, form);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(sent.length, 2);
  assert.equal(sent[0]!.auth, 'Bearer rk');
  assert.deepEqual(sent[0]!.body.to, ['inbox@example.com']);
  assert.deepEqual(sent[1]!.body.to, ['ann@example.com']);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('the contact form rejects bad input and ignores the honeypot', async () => {
  const sent = stubResend();
  const { app } = await makeWorld({ resendKey: 'rk', resendFrom: 'hi@devforgeict.com' });
  assert.equal((await post(app, { ...form, email: 'nope' })).status, 400);
  assert.equal((await post(app, { ...form, message: '' })).status, 400);
  assert.equal((await post(app, [1])).status, 400);
  assert.equal((await post(app, { ...form, _gotcha: 'bot' })).status, 200);
  assert.equal(sent.length, 0);
});

test('a failed lead email is reported, and the form cannot be abused to send forever', async () => {
  stubResend(500);
  const { app } = await makeWorld({ resendKey: 'rk', resendFrom: 'hi@devforgeict.com' });
  assert.equal((await post(app, form)).status, 502);
  for (let i = 0; i < 4; i++) await post(app, form);
  assert.equal((await post(app, form)).status, 429);
});

test('the contact form refuses big bodies and other methods', async () => {
  stubResend();
  const { app } = await makeWorld({ resendKey: 'rk', resendFrom: 'hi@devforgeict.com' });
  assert.equal((await post(app, { ...form, message: 'x'.repeat(70_000) })).status, 413);
  const get = await app.request('/api/contact');
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
});

test('the contact form rate limit uses the address Fly reports when behind the proxy', async () => {
  stubResend();
  const { app } = await makeWorld({ trustProxy: true, resendKey: 'rk', resendFrom: 'hi@devforgeict.com' });
  for (let i = 0; i < 5; i++) assert.equal((await post(app, form, { 'fly-client-ip': '1.1.1.1' })).status, 200);
  assert.equal((await post(app, form, { 'fly-client-ip': '1.1.1.1' })).status, 429);
  assert.equal((await post(app, form, { 'fly-client-ip': '2.2.2.2', 'x-forwarded-for': '1.1.1.1' })).status, 200);
});

test('without the dashboard settings the site and contact form still run, and the dashboard says it is off', async () => {
  const sent = stubResend();
  const app = createApp({ config: testConfig({ resendKey: 'rk', resendFrom: 'hi@devforgeict.com' }), auth: null, links: null });
  assert.equal((await app.request('/healthz')).status, 200);
  assert.equal((await post(app, form)).status, 200);
  assert.equal(sent.length, 2);
  for (const path of ['/api/auth/me', '/api/links', '/api/auth/email', '/api/nope']) {
    const res = await app.request(path, { method: path.endsWith('email') ? 'POST' : 'GET', headers: { 'x-requested-with': 'prairie-dashboard' } });
    assert.equal(res.status, 503, path);
  }
});

test('production without dashboard settings switches the dashboard off instead of crashing', () => {
  const config = loadConfig({ NODE_ENV: 'production', RESEND_API_KEY: 'k', RESEND_FROM: 'a@b.co' }, '/tmp');
  assert.equal(config.dashboardEnabled, false);
  assert.deepEqual(config.dashboardMissing, ['DATABASE_URL', 'DATA_KEY', 'OPERATOR_EMAIL']);
  assert.equal(config.host, '0.0.0.0');
});

test('production with everything set turns the dashboard on', () => {
  const config = loadConfig(
    {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://x',
      DATA_KEY: Buffer.alloc(32, 1).toString('base64'),
      OPERATOR_EMAIL: 'Me@Example.com',
      RESEND_API_KEY: 'k',
      RESEND_FROM: 'a@b.co',
    },
    '/tmp'
  );
  assert.equal(config.dashboardEnabled, true);
  assert.equal(config.operatorEmail, 'me@example.com');
});

test('production adds HSTS, and every response carries the security headers', async () => {
  const { app } = await makeWorld({ production: true });
  const res = await app.request('/healthz');
  assert.match(res.headers.get('strict-transport-security')!, /max-age=31536000/);
  assert.equal(res.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
});

test('responses are gzipped when the browser asks', async () => {
  const { app } = await makeWorld();
  const res = await app.request('/api/links', { headers: { 'accept-encoding': 'gzip' } });
  assert.ok(res.status === 401);
  assert.equal(res.headers.get('content-encoding'), 'gzip');
});

test('a bad SSO_APPS value never stops the server from loading its config', () => {
  const good = 'a'.repeat(32);
  const base = { NODE_ENV: 'production' };
  // The shell often strips the quotes, which leaves something that is not JSON.
  const stripped = loadConfig({ ...base, SSO_APPS: '{portal:{url:https://p.example/sso,secret:x}}' }, '/tmp');
  assert.deepEqual(stripped.ssoApps, {});
  assert.match(stripped.ssoWarnings[0] ?? '', /not valid JSON/);
  // One bad entry is skipped, the good one is kept.
  const mixed = loadConfig(
    { ...base, SSO_APPS: JSON.stringify({ ok: { url: 'https://o.example/sso', secret: good }, short: { url: 'https://s.example/sso', secret: 'x' }, plain: { url: 'http://p.example', secret: good } }) },
    '/tmp',
  );
  assert.deepEqual(Object.keys(mixed.ssoApps), ['ok']);
  assert.equal(mixed.ssoWarnings.length, 2);
  for (const odd of ['[]', '"text"', 'null', '{"x":null}']) {
    assert.doesNotThrow(() => loadConfig({ ...base, SSO_APPS: odd }, '/tmp'), odd);
  }
});

// ------------------------------------------------------------------------- tools.circuit11.com
interface Hit {
  url: string;
  method: string;
  host: string | null;
  forwarded: string | null;
  body: string;
}
function stubTool(reply: () => Response): Hit[] {
  const hits: Hit[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const h = new Headers(init?.headers);
    hits.push({
      url: String(url), method: String(init?.method), host: h.get('host'), forwarded: h.get('x-forwarded-for'),
      body: init?.body ? new TextDecoder().decode(init.body as ArrayBuffer) : '',
    });
    return reply();
  }) as typeof fetch;
  return hits;
}

test('a tool is reached at tools.<host>/<tool>, with the prefix removed and the host kept', async () => {
  const { app } = await makeWorld();
  const hits = stubTool(() => new Response('<p>hi</p>', { status: 200, headers: { 'content-type': 'text/html' } }));
  const res = await app.request('http://x/receptionist/businesses/3?msg=a', { headers: { host: 'tools.example.com' } });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '<p>hi</p>');
  assert.equal(hits[0]!.url, 'http://receptionist.test/businesses/3?msg=a');
  assert.equal(hits[0]!.host, 'tools.example.com');
});

test('posts, cookies and redirects pass through a tool unchanged', async () => {
  const { app } = await makeWorld();
  const hits = stubTool(
    () => new Response(null, { status: 303, headers: { location: '/outreach/campaigns/1', 'set-cookie': 'outreach_session=abc; Path=/outreach; HttpOnly' } }),
  );
  const res = await app.request('http://x/outreach/campaigns', {
    method: 'POST', headers: { host: 'tools.example.com', 'content-type': 'application/x-www-form-urlencoded' }, body: 'name=t',
  });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/outreach/campaigns/1');
  assert.match(res.headers.get('set-cookie') ?? '', /outreach_session=abc; Path=\/outreach/);
  assert.equal(hits[0]!.method, 'POST');
  assert.equal(hits[0]!.body, 'name=t');
});

test('the tools host only serves known tools, and other hosts never reach them', async () => {
  const { app } = await makeWorld();
  const hits = stubTool(() => new Response('x'));
  assert.equal((await app.request('http://x/nothing', { headers: { host: 'tools.example.com' } })).status, 404);
  const root = await app.request('http://x/', { headers: { host: 'tools.example.com' } });
  assert.equal(root.status, 302);
  assert.equal(root.headers.get('location'), 'https://devforgeict.com/addons');
  const bare = await app.request('http://x/outreach', { headers: { host: 'tools.example.com' } });
  assert.equal(bare.status, 301);
  assert.equal(bare.headers.get('location'), '/outreach/');
  await app.request('http://x/outreach/', { headers: { host: 'circuit11.test' } });
  assert.equal(hits.length, 0);
});

test('a tool that is down gives a plain message, not a crash', async () => {
  const { app } = await makeWorld();
  globalThis.fetch = (async () => {
    throw new Error('connect ECONNREFUSED');
  }) as typeof fetch;
  const res = await app.request('http://x/receptionist/', { headers: { host: 'tools.example.com' } });
  assert.equal(res.status, 502);
});
