import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanLink, DEFAULT_LINKS } from './links.ts';
import { makeClient, makeWorld } from './test-helpers.ts';

type World = Awaited<ReturnType<typeof makeWorld>>;

/** Email code, then a freshly reset key: returns a fully unlocked client and the key. */
async function enrolled(world: World) {
  const c = world.client();
  assert.equal((await c.emailIn(world.mailer)).status, 200);
  const made = await c.post('/api/auth/key/reset');
  assert.equal(made.status, 200, made.text);
  return { c, key: made.json.key as string };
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
  const big = await c.post('/api/auth/email', { email: 'x'.repeat(40_000) });
  assert.equal(big.status, 413);
});

test('responses carry basic security headers and API answers are never cached', async () => {
  const world = await makeWorld();
  const res = await makeClient(world.app).get('/api/auth/me');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});
