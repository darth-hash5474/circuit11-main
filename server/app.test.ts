import assert from 'node:assert/strict';
import test from 'node:test';
import { MFA_REQUIRED_MESSAGE } from './auth.ts';
import { cleanLink, DEFAULT_LINKS } from './links.ts';
import * as totp from './totp.ts';
import { EMAIL, makeClient, makeWorld, PASSWORD } from './test-helpers.ts';

type World = Awaited<ReturnType<typeof makeWorld>>;
const wrongCode = (good: string): string => (good === '000000' ? '111111' : '000000');

/** Sign in and finish authenticator setup. Returns the client, the secret, recovery codes and the code used. */
async function enrolled(world: World) {
  const c = world.client();
  assert.equal((await c.login()).status, 200);
  const begun = await c.post('/api/auth/mfa/begin', { password: PASSWORD });
  assert.equal(begun.status, 200, begun.text);
  const secret: string = begun.json.secret;
  const code = totp.codeAt(secret);
  const done = await c.post('/api/auth/mfa/confirm', { code });
  assert.equal(done.status, 200, done.text);
  return { c, secret, code, recovery: done.json.recoveryCodes as string[] };
}
const auditActions = async (world: World): Promise<string[]> =>
  (await world.db.query<{ action: string }>('SELECT action FROM audit_log')).rows.map((r) => r.action);

// ------------------------------------------------------------------------- links and seeding
test('the defaults are copied in once and deleted ones stay deleted', async () => {
  const world = await makeWorld();
  assert.deepEqual((await world.links.list()).map((l) => l.label), DEFAULT_LINKS.map((l) => l.label));
  const first = (await world.links.list())[0]!;
  await world.links.remove(first.id);
  await world.links.seedDefaults();
  const after = await world.links.list();
  assert.equal(after.length, DEFAULT_LINKS.length - 1);
  assert.ok(!after.some((l) => l.id === first.id));
});

test('link validation allows plain https only and trims input', () => {
  assert.deepEqual(cleanLink({ label: '  Neon ', url: ' https://console.neon.tech ', note: ' db ' }), {
    label: 'Neon',
    url: 'https://console.neon.tech/',
    note: 'db',
  });
  for (const bad of [
    { label: 'x', url: 'http://example.com' },
    { label: 'x', url: 'javascript:alert(1)' },
    { label: 'x', url: 'data:text/html,hi' },
    { label: 'x', url: 'https://user:pw@example.com' },
    { label: 'x', url: 'not a url' },
    { label: '', url: 'https://example.com' },
    { label: 'x'.repeat(61), url: 'https://example.com' },
    { label: 'x', url: 'https://example.com', note: 'n'.repeat(201) },
    null,
  ]) {
    assert.throws(() => cleanLink(bad), `should reject ${JSON.stringify(bad)}`);
  }
});

// ------------------------------------------------------------------------- signing in
test('wrong password and unknown email get the same answer', async () => {
  const world = await makeWorld();
  const wrongPassword = await world.client().login('wrong password here!');
  const unknownEmail = await world.client().login(PASSWORD, 'nobody@example.com');
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal(wrongPassword.json.error, unknownEmail.json.error);
});

test('the session cookie is HttpOnly, SameSite=Lax, and Secure when configured', async () => {
  const plain = await (await makeWorld()).client().login();
  const set = plain.headers.get('set-cookie')!;
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=Lax/i);
  assert.doesNotMatch(set, /Secure/i);
  const secure = await (await makeWorld({ cookieSecure: true })).client().login();
  assert.match(secure.headers.get('set-cookie')!, /Secure/i);
});

test('changing requests without the anti-forgery header are blocked', async () => {
  const world = await makeWorld();
  const res = await world.app.request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  assert.equal(res.status, 403);
});

test('ten wrong passwords lock the address out, even for the right password', async () => {
  const world = await makeWorld();
  const c = world.client();
  for (let i = 0; i < 10; i++) assert.equal((await c.login('wrong password here!')).status, 401);
  const blocked = await c.login();
  assert.equal(blocked.status, 429);
});

test('logging out ends the session', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  const token = c.token();
  assert.equal((await c.post('/api/auth/logout')).status, 200);
  assert.equal(await world.auth.sessionFor(token), null);
  assert.equal((await c.get('/api/links')).status, 401);
});

test('expired sessions are refused', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  await world.db.query('UPDATE sessions SET expires_at = 1');
  assert.deepEqual((await c.get('/api/auth/me')).json, { authenticated: false });
  assert.equal((await c.get('/api/links')).status, 401);
});

// ------------------------------------------------------------------------- the lock
test('the dashboard is locked until the authenticator code is entered', async () => {
  const world = await makeWorld();
  const anon = world.client();
  assert.equal((await anon.get('/api/links')).status, 401);
  assert.deepEqual((await anon.get('/api/auth/me')).json, { authenticated: false });

  const c = world.client();
  await c.login();
  const me = (await c.get('/api/auth/me')).json;
  assert.equal(me.authenticated, true);
  assert.equal(me.unlocked, false);
  assert.equal(me.mfa.enrolled, false);
  for (const reply of [
    await c.get('/api/links'),
    await c.post('/api/links', { label: 'x', url: 'https://example.com' }),
    await c.put('/api/links/1', { label: 'x', url: 'https://example.com' }),
    await c.del('/api/links/1'),
  ]) {
    assert.equal(reply.status, 403);
    assert.equal(reply.json.error, MFA_REQUIRED_MESSAGE);
  }
  assert.equal((await world.links.list()).length, DEFAULT_LINKS.length); // nothing changed
});

test('setup needs the password again and a correct first code', async () => {
  const world = await makeWorld();
  const c = world.client();
  await c.login();
  assert.equal((await c.post('/api/auth/mfa/begin', { password: 'wrong password here!' })).status, 400);
  const begun = (await c.post('/api/auth/mfa/begin', { password: PASSWORD })).json;
  assert.match(begun.otpauthUri, /^otpauth:\/\/totp\//);
  assert.equal((await c.post('/api/auth/mfa/confirm', { code: wrongCode(totp.codeAt(begun.secret)) })).status, 400);
  assert.equal((await c.get('/api/auth/me')).json.mfa.enrolled, false);
  assert.equal((await c.get('/api/links')).status, 403);
});

test('enrolling unlocks the session and shows eight recovery codes once', async () => {
  const world = await makeWorld();
  const { c, recovery } = await enrolled(world);
  assert.equal(recovery.length, totp.RECOVERY_CODE_COUNT);
  assert.equal((await c.get('/api/links')).status, 200);
  const me = (await c.get('/api/auth/me')).json;
  assert.equal(me.unlocked, true);
  assert.equal(me.mfa.enrolled, true);
  assert.equal(me.mfa.recoveryCodesLeft, totp.RECOVERY_CODE_COUNT);
  assert.ok(!JSON.stringify(me).includes(recovery[0]!));
  assert.ok((await auditActions(world)).includes('mfa.enrolled'));
});

test('setup cannot be started again once enrolled', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  const again = await c.post('/api/auth/mfa/begin', { password: PASSWORD });
  assert.equal(again.status, 400);
  assert.match(again.json.error, /already set up/);
});

test('every new login starts locked, and a fresh code unlocks it', async () => {
  const world = await makeWorld();
  const { secret } = await enrolled(world);
  const next = world.client();
  await next.login();
  assert.equal((await next.get('/api/links')).status, 403);
  const next30s = totp.codeAt(secret, Date.now() + 30_000);
  assert.equal((await next.post('/api/auth/mfa/verify', { code: next30s })).status, 200);
  assert.equal((await next.get('/api/links')).status, 200);
  assert.ok((await auditActions(world)).includes('mfa.unlocked'));
});

test("one session's unlock does not unlock another", async () => {
  const world = await makeWorld();
  await enrolled(world);
  const other = world.client();
  await other.login();
  assert.equal((await other.get('/api/links')).status, 403);
});

test('a code that was already used cannot be replayed', async () => {
  const world = await makeWorld();
  const { code } = await enrolled(world);
  const again = world.client();
  await again.login();
  assert.equal((await again.post('/api/auth/mfa/verify', { code })).status, 400);
  assert.equal((await again.get('/api/links')).status, 403);
});

test('a recovery code works exactly once', async () => {
  const world = await makeWorld();
  const { recovery } = await enrolled(world);
  const first = world.client();
  await first.login();
  assert.equal((await first.post('/api/auth/mfa/verify', { code: recovery[0] })).status, 200);
  assert.equal((await first.get('/api/auth/me')).json.mfa.recoveryCodesLeft, totp.RECOVERY_CODE_COUNT - 1);
  const second = world.client();
  await second.login();
  assert.equal((await second.post('/api/auth/mfa/verify', { code: recovery[0] })).status, 400);
  assert.equal((await second.post('/api/auth/mfa/verify', { code: recovery[1]!.toUpperCase() })).status, 200);
  assert.ok((await auditActions(world)).includes('mfa.recovery_code_used'));
});

test('five wrong codes lock out even the right one', async () => {
  const world = await makeWorld();
  const { secret } = await enrolled(world);
  const c = world.client();
  await c.login();
  const good = totp.codeAt(secret, Date.now() + 30_000);
  for (let i = 0; i < 5; i++) assert.equal((await c.post('/api/auth/mfa/verify', { code: wrongCode(good) })).status, 400);
  const locked = await c.post('/api/auth/mfa/verify', { code: good });
  assert.equal(locked.status, 400);
  assert.match(locked.json.error, /Too many wrong codes/);
  assert.ok((await c.get('/api/auth/me')).json.mfa.lockedForS > 0);
  assert.equal((await c.get('/api/links')).status, 403);
});

test('the unlock expires after the window', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  assert.equal((await c.get('/api/links')).status, 200);
  world.config.mfaWindowS = 0;
  assert.equal((await c.get('/api/links')).status, 403);
  assert.equal((await c.get('/api/auth/me')).json.unlocked, false);
});

test('the requirement can be switched off for local development', async () => {
  const world = await makeWorld({ requireMfa: false }); // guard-ok: tests the dev switch
  const c = world.client();
  await c.login();
  assert.equal((await c.get('/api/links')).status, 200);
});

test('the authenticator secret is encrypted at rest and recovery codes are hashed', async () => {
  const world = await makeWorld();
  const { secret, recovery } = await enrolled(world);
  const stored = (await world.db.query<{ secret_enc: string }>('SELECT secret_enc FROM mfa_secrets')).rows[0]!.secret_enc;
  assert.ok(stored.startsWith('v1:') && !stored.includes(secret));
  const hashes = (await world.db.query<{ code_hash: string }>('SELECT code_hash FROM mfa_recovery_codes')).rows;
  assert.equal(hashes.length, totp.RECOVERY_CODE_COUNT);
  assert.ok(hashes.every((h) => h.code_hash.length === 64 && !recovery.includes(h.code_hash)));
});

test('an authenticator reset from the command line clears it and signs everyone out', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  await world.auth.resetAuthenticator();
  assert.equal((await c.get('/api/links')).status, 401);
  const fresh = world.client();
  await fresh.login();
  assert.equal((await fresh.get('/api/auth/me')).json.mfa.enrolled, false);
  assert.ok((await auditActions(world)).includes('mfa.reset_from_command_line'));
});

test('changing the password signs everyone out and only the new one works', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  await world.auth.setPassword('a brand new password 99');
  assert.equal((await c.get('/api/links')).status, 401);
  assert.equal((await world.client().login()).status, 401);
  assert.equal((await world.client().login('a brand new password 99')).status, 200);
});

test('there can only be one operator, with a decent password', async () => {
  const world = await makeWorld();
  await assert.rejects(() => world.auth.createOperator('second@example.com', PASSWORD), /already exists/);
  const empty = await makeWorld();
  await empty.db.query('DELETE FROM operators');
  await assert.rejects(() => empty.auth.createOperator('x@example.com', 'short'), /at least 12/);
  await assert.rejects(() => empty.auth.createOperator('not-an-email', PASSWORD), /valid email/);
});

// ------------------------------------------------------------------------- managing links
test('add, edit and delete links', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  const added = await c.post('/api/links', { label: 'Neon', url: 'https://console.neon.tech', note: 'Database' });
  assert.equal(added.status, 201);
  assert.equal(added.json.position, DEFAULT_LINKS.length + 1);
  const listed = (await c.get('/api/links')).json.links;
  assert.equal(listed.length, DEFAULT_LINKS.length + 1);
  assert.equal(listed.at(-1).label, 'Neon');

  const edited = await c.put(`/api/links/${added.json.id}`, { label: 'Neon console', url: 'https://console.neon.tech/app', note: '' });
  assert.equal(edited.status, 200);
  assert.equal(edited.json.label, 'Neon console');

  assert.equal((await c.del(`/api/links/${added.json.id}`)).status, 200);
  assert.equal((await c.del(`/api/links/${added.json.id}`)).status, 404);
  assert.equal((await c.put('/api/links/999999', { label: 'x', url: 'https://example.com' })).status, 404);
  assert.equal((await c.del('/api/links/abc')).status, 404);
  assert.deepEqual(
    (await auditActions(world)).filter((a) => a.startsWith('link.')),
    ['link.created', 'link.updated', 'link.deleted']
  );
});

test('bad links are refused with a readable message', async () => {
  const world = await makeWorld();
  const { c } = await enrolled(world);
  for (const url of ['http://example.com', 'javascript:alert(1)', 'https://u:p@example.com', 'nonsense']) {
    const res = await c.post('/api/links', { label: 'Bad', url });
    assert.equal(res.status, 400, url);
    assert.ok(typeof res.json.error === 'string' && res.json.error.length > 0);
  }
  assert.equal((await c.post('/api/links', 'not an object' as unknown)).status, 400);
  assert.equal((await world.links.list()).length, DEFAULT_LINKS.length);
});

// ------------------------------------------------------------------------- the rest of the API
test('unknown API paths and oversized bodies get clean JSON answers', async () => {
  const world = await makeWorld();
  const c = world.client();
  const missing = await c.get('/api/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'Not found.');
  const big = await c.post('/api/auth/login', { email: EMAIL, password: 'x'.repeat(40_000) });
  assert.equal(big.status, 413);
});

test('responses carry basic security headers and API answers are never cached', async () => {
  const world = await makeWorld();
  const res = await makeClient(world.app).get('/api/auth/me');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});
