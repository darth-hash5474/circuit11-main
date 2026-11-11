import assert from 'node:assert/strict';
import test from 'node:test';
import { LOCKED_MESSAGE } from './auth.ts';
import { makeClient, makeWorld, EMAIL, SSO_SECRET } from './test-helpers.ts';
import { verifySsoToken } from './sso.ts';

type World = Awaited<ReturnType<typeof makeWorld>>;
const actions = async (w: World): Promise<string[]> =>
  (await w.db.query<{ action: string }>('SELECT action FROM audit_log')).rows.map((r) => r.action);
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function withKey(world: World) {
  const c = world.client();
  await c.emailIn(world.mailer);
  const made = await c.post('/api/auth/key/reset');
  assert.equal(made.status, 200, made.text);
  return { c, key: made.json.key as string };
}
/** A new signed-in-by-email session that has not entered the key. */
async function emailOnly(world: World) {
  const c = world.client();
  assert.equal((await c.emailIn(world.mailer)).status, 200);
  return c;
}

// ------------------------------------------------------------------------- step 1: the emailed code
test('only the operator address gets a code, and every address gets the same answer', async () => {
  const w = await makeWorld();
  const real = await w.client().post('/api/auth/email', { email: EMAIL });
  const other = await w.client().post('/api/auth/email', { email: 'stranger@example.com' });
  await wait();
  assert.equal(real.status, 200);
  assert.deepEqual(real.json, other.json);
  assert.equal(w.mailer.sent.length, 1);
  assert.equal(w.mailer.sent[0]!.to, EMAIL);
});

test('the address match ignores case and spaces', async () => {
  const w = await makeWorld();
  await w.client().post('/api/auth/email', { email: `  ${EMAIL.toUpperCase()} ` });
  await wait();
  assert.equal(w.mailer.sent.length, 1);
});

test('a wrong code is refused, and the right one starts a locked session', async () => {
  const w = await makeWorld();
  const c = w.client();
  await c.post('/api/auth/email', { email: EMAIL });
  await wait();
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: 'AAAAAAAA' })).status, 401);
  assert.equal((await c.get('/api/auth/me')).json.authenticated, false);
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: w.mailer.lastCode().toLowerCase() })).status, 200);
  const me = (await c.get('/api/auth/me')).json;
  assert.equal(me.authenticated, true);
  assert.equal(me.unlocked, false);
  assert.equal((await c.get('/api/links')).status, 403);
});

test('a code works once only', async () => {
  const w = await makeWorld();
  await w.client().emailIn(w.mailer);
  assert.equal((await w.client().post('/api/auth/email/verify', { email: EMAIL, code: w.mailer.lastCode() })).status, 401);
});

test('a new code cancels the older one', async () => {
  const w = await makeWorld();
  const c = w.client();
  await c.post('/api/auth/email', { email: EMAIL });
  await wait();
  const first = w.mailer.lastCode();
  await c.post('/api/auth/email', { email: EMAIL });
  await wait();
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: first })).status, 401);
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: w.mailer.lastCode() })).status, 200);
});

test('five wrong guesses burn the code, even if the right one follows', async () => {
  const w = await makeWorld();
  const c = w.client();
  await c.post('/api/auth/email', { email: EMAIL });
  await wait();
  const good = w.mailer.lastCode();
  for (let i = 0; i < 5; i++) await c.post('/api/auth/email/verify', { email: EMAIL, code: 'BBBBBBBB' });
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: good })).status, 401);
});

test('an expired code is refused', async () => {
  const w = await makeWorld();
  const c = w.client();
  await c.post('/api/auth/email', { email: EMAIL });
  await wait();
  await w.db.query('UPDATE login_codes SET expires_at = 1');
  assert.equal((await c.post('/api/auth/email/verify', { email: EMAIL, code: w.mailer.lastCode() })).status, 401);
});

test('codes are stored hashed, never in plain text', async () => {
  const w = await makeWorld();
  await w.client().post('/api/auth/email', { email: EMAIL });
  await wait();
  const stored = (await w.db.query<{ code_hash: string }>('SELECT code_hash FROM login_codes')).rows[0]!.code_hash;
  assert.equal(stored.length, 64);
  assert.ok(!stored.includes(w.mailer.lastCode()));
});

test('requests for codes are rate limited per address and per hour', async () => {
  const w = await makeWorld();
  const c = w.client();
  for (let i = 0; i < 5; i++) assert.equal((await c.post('/api/auth/email', { email: EMAIL })).status, 200);
  assert.equal((await c.post('/api/auth/email', { email: EMAIL })).status, 429);
  await wait();
  assert.equal(w.mailer.sent.length, 5);
});

test('the session cookie is HttpOnly, SameSite=Lax, and Secure when configured', async () => {
  const w = await makeWorld();
  const set = (await w.client().emailIn(w.mailer)).headers.get('set-cookie')!;
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=Lax/i);
  assert.doesNotMatch(set, /Secure/i);
  const s = await makeWorld({ cookieSecure: true });
  assert.match((await s.client().emailIn(s.mailer)).headers.get('set-cookie')!, /Secure/i);
});

test('changing requests without the anti-forgery header are blocked', async () => {
  const w = await makeWorld();
  const res = await w.app.request('/api/auth/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL }),
  });
  assert.equal(res.status, 403);
});

// ------------------------------------------------------------------------- step 3: the key
test('with no key yet, the key step says so, and a reset by email creates the first one', async () => {
  const w = await makeWorld();
  const c = await emailOnly(w);
  assert.equal((await c.get('/api/auth/me')).json.key.state, 'none');
  assert.equal((await c.post('/api/auth/key', { key: 'dfk_whatever' })).status, 403);
  const made = await c.post('/api/auth/key/reset');
  assert.equal(made.status, 200);
  assert.match(made.json.key, /^dfk_[A-Za-z0-9_-]{32}$/);
  assert.equal((await c.get('/api/links')).status, 200);
});

test('the key is shown once and stored only as a hash', async () => {
  const w = await makeWorld();
  const { c, key } = await withKey(w);
  const stored = (await w.db.query<{ key_hash: string }>('SELECT key_hash FROM operator_keys')).rows[0]!.key_hash;
  assert.equal(stored.length, 64);
  assert.ok(!stored.includes(key));
  assert.ok(!JSON.stringify((await c.get('/api/auth/me')).json).includes(key));
});

test('a later sign-in needs the key; the wrong key does not unlock', async () => {
  const w = await makeWorld();
  const { key } = await withKey(w);
  const next = await emailOnly(w);
  assert.equal((await next.get('/api/links')).status, 403);
  assert.equal((await next.get('/api/links')).json.error, LOCKED_MESSAGE);
  assert.equal((await next.post('/api/auth/key', { key: 'dfk_wrong' })).status, 401);
  assert.equal((await next.get('/api/links')).status, 403);
  assert.equal((await next.post('/api/auth/key', { key })).status, 200);
  assert.equal((await next.get('/api/links')).status, 200);
  assert.ok((await actions(w)).includes('key.unlocked'));
});

test('five wrong keys lock the account for a while, even for the right key', async () => {
  const w = await makeWorld();
  const { key } = await withKey(w);
  const next = await emailOnly(w);
  for (let i = 0; i < 5; i++) assert.equal((await next.post('/api/auth/key', { key: 'dfk_nope' })).status, 401);
  const locked = await next.post('/api/auth/key', { key });
  assert.equal(locked.status, 401);
  assert.match(locked.json.error, /Too many wrong keys/);
  assert.equal((await next.get('/api/links')).status, 403);
});

test("one session's unlock does not unlock another", async () => {
  const w = await makeWorld();
  await withKey(w);
  const other = await emailOnly(w);
  assert.equal((await other.get('/api/links')).status, 403);
});

test('the session that is waiting for the key expires after 30 minutes', async () => {
  const w = await makeWorld();
  await withKey(w);
  const c = await emailOnly(w);
  await w.db.query('UPDATE sessions SET expires_at = 1');
  assert.deepEqual((await c.get('/api/auth/me')).json, { authenticated: false });
});

// ------------------------------------------------------------------------- 20-day expiry
test('a key lasts 20 days and then stops working', async () => {
  const w = await makeWorld();
  const { c, key } = await withKey(w);
  const left = (await c.get('/api/auth/me')).json.key;
  assert.equal(left.state, 'active');
  assert.ok(left.daysLeft >= 19 && left.daysLeft <= 20);
  await w.db.query('UPDATE operator_keys SET expires_at = $1', [Date.now() / 1000 - 5]);
  assert.equal((await c.get('/api/links')).status, 403); // an open session locks as soon as the key expires
  assert.equal((await c.get('/api/auth/me')).json.key.state, 'expired');
  const next = await emailOnly(w);
  const refused = await next.post('/api/auth/key', { key });
  assert.equal(refused.status, 403);
  assert.match(refused.json.error, /expired/);
});

test('an expired key is replaced by an email reset, and the new key works for 20 days', async () => {
  const w = await makeWorld();
  const { key: oldKey } = await withKey(w);
  await w.db.query('UPDATE operator_keys SET expires_at = $1', [Date.now() / 1000 - 5]);
  const c = await emailOnly(w);
  const made = await c.post('/api/auth/key/reset');
  assert.equal(made.status, 200);
  assert.notEqual(made.json.key, oldKey);
  assert.equal((await c.get('/api/links')).status, 200);
  assert.equal((await c.get('/api/auth/me')).json.key.state, 'active');
});

test('the lifetime can be configured', async () => {
  const w = await makeWorld({ keyTtlS: 3600 });
  const { c } = await withKey(w);
  assert.equal((await c.get('/api/auth/me')).json.key.daysLeft, 0);
});

// ------------------------------------------------------------------------- rotating
test('rotating needs the current key, replaces it, signs other sessions out and sends a notice', async () => {
  const w = await makeWorld();
  const { c, key } = await withKey(w);
  const other = await emailOnly(w);
  await other.post('/api/auth/key', { key });
  assert.equal((await other.get('/api/links')).status, 200);

  const fresh = await c.post('/api/auth/key/rotate');
  assert.equal(fresh.status, 200);
  assert.notEqual(fresh.json.key, key);
  await wait();
  assert.equal((await c.get('/api/links')).status, 200); // this session stays signed in
  assert.equal((await other.get('/api/links')).status, 401); // the other one is gone
  assert.ok(w.mailer.sent.some((m) => m.subject.includes('rotated')));

  const later = await emailOnly(w);
  assert.equal((await later.post('/api/auth/key', { key })).status, 401); // the old key is dead
  assert.equal((await later.post('/api/auth/key', { key: fresh.json.key })).status, 200);
  assert.ok((await actions(w)).includes('key.rotated'));
});

test('rotating is refused until the key has been entered', async () => {
  const w = await makeWorld();
  await withKey(w);
  const c = await emailOnly(w);
  const refused = await c.post('/api/auth/key/rotate');
  assert.equal(refused.status, 403);
  assert.equal(refused.json.error, LOCKED_MESSAGE);
});

test('a reset by email works without the key, signs others out, and sends a notice', async () => {
  const w = await makeWorld();
  const { c: first } = await withKey(w);
  const c = await emailOnly(w);
  assert.equal((await c.post('/api/auth/key/reset')).status, 200);
  await wait();
  assert.equal((await first.get('/api/links')).status, 401);
  assert.ok(w.mailer.sent.some((m) => m.subject.includes('was reset')));
  assert.ok((await actions(w)).includes('key.reset'));
});

test('a reset clears a lockout', async () => {
  const w = await makeWorld();
  await withKey(w);
  const next = await emailOnly(w);
  for (let i = 0; i < 5; i++) await next.post('/api/auth/key', { key: 'dfk_nope' });
  const made = await next.post('/api/auth/key/reset');
  assert.equal(made.status, 200);
  const again = await emailOnly(w);
  assert.equal((await again.post('/api/auth/key', { key: made.json.key })).status, 200);
});

test('key routes need a signed-in session', async () => {
  const w = await makeWorld();
  const anon = w.client();
  for (const path of ['/api/auth/key', '/api/auth/key/rotate', '/api/auth/key/reset']) {
    assert.equal((await anon.post(path, { key: 'x' })).status, 401, path);
  }
});

// ------------------------------------------------------------------------- sessions
test('logging out ends the session', async () => {
  const w = await makeWorld();
  const { c } = await withKey(w);
  assert.equal((await c.post('/api/auth/logout')).status, 200);
  assert.equal((await c.get('/api/links')).status, 401);
});

test('an unlocked session lasts 12 hours', async () => {
  const w = await makeWorld();
  const { c } = await withKey(w);
  const row = (await w.db.query<{ expires_at: number }>('SELECT expires_at FROM sessions')).rows[0]!;
  const hours = (row.expires_at - Date.now() / 1000) / 3600;
  assert.ok(hours > 11.9 && hours <= 12);
  await w.db.query('UPDATE sessions SET expires_at = 1');
  assert.equal((await c.get('/api/links')).status, 401);
});

test('changing the operator address signs everything out and drops the key', async () => {
  const w = await makeWorld();
  const { c } = await withKey(w);
  w.config.operatorEmail = 'new@example.com';
  await w.auth.ensureOperator();
  assert.equal((await c.get('/api/links')).status, 401);
  assert.equal((await w.db.query('SELECT 1 FROM operator_keys')).rowCount, 0);
});

test('revoking every session from the command line works', async () => {
  const w = await makeWorld();
  const { c } = await withKey(w);
  await w.auth.revokeAll();
  assert.equal((await c.get('/api/links')).status, 401);
});

// ------------------------------------------------------------------------- the bridge to other apps
test('the bridge needs an unlocked session and a known app', async () => {
  const w = await makeWorld();
  assert.equal((await w.client().post('/api/sso/outreach')).status, 401);
  await withKey(w);
  const locked = await emailOnly(w);
  assert.equal((await locked.post('/api/sso/outreach')).status, 403);
  const { c } = await withKey(w);
  assert.equal((await c.post('/api/sso/nothing')).status, 404);
  assert.equal((await c.post('/api/sso/constructor')).status, 404);
});

test('the bridge token is signed, single-audience, short-lived and capped by the key expiry', async () => {
  const w = await makeWorld();
  const { c } = await withKey(w);
  const reply = await c.post('/api/sso/outreach');
  assert.equal(reply.status, 200);
  const url = new URL(reply.json.url);
  assert.equal(url.origin + url.pathname, 'https://outreach.example.com/sso');
  const token = url.searchParams.get('token')!;
  const p = verifySsoToken(token, 'outreach', SSO_SECRET)!;
  assert.equal(p.sub, EMAIL);
  assert.equal((p.exp as number) - (p.iat as number), 60);
  assert.ok((p.sx as number) - (p.iat as number) <= 8 * 3600);
  assert.equal(verifySsoToken(token, 'other-app', SSO_SECRET), null); // wrong audience
  assert.equal(verifySsoToken(token, 'outreach', 'y'.repeat(40)), null); // wrong secret
  assert.equal(verifySsoToken(token + 'x', 'outreach', SSO_SECRET), null); // tampered
  assert.equal(verifySsoToken(token, 'outreach', SSO_SECRET, Date.now() / 1000 + 120), null); // expired
  assert.ok((await actions(w)).includes('sso.issued'));
});

test('the bridge never outlives the key', async () => {
  const w = await makeWorld({ keyTtlS: 600 });
  const { c } = await withKey(w);
  const token = new URL((await c.post('/api/sso/outreach')).json.url).searchParams.get('token')!;
  const p = verifySsoToken(token, 'outreach', SSO_SECRET)!;
  assert.ok((p.sx as number) - (p.iat as number) <= 600);
});

test('me lists the connected apps only once unlocked', async () => {
  const w = await makeWorld();
  await withKey(w);
  const locked = await emailOnly(w);
  assert.deepEqual((await locked.get('/api/auth/me')).json.apps, []);
  const { c } = await withKey(w);
  assert.deepEqual((await c.get('/api/auth/me')).json.apps, ['outreach']);
});

test('security headers and no-store on the auth API', async () => {
  const w = await makeWorld();
  const res = await makeClient(w.app).get('/api/auth/me');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
});
