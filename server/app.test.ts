import assert from 'node:assert/strict';
import test from 'node:test';
import { makeClient, makeWorld } from './test-helpers.ts';

test('unknown API paths get a clean JSON answer', async () => {
  const world = await makeWorld();
  const missing = await world.client().get('/api/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'Not found.');
});

test('there is no sign-in, admin, links, orders or SSO API, and no dashboard page', async () => {
  const world = await makeWorld();
  const c = world.client();
  for (const path of ['/api/auth/me', '/api/auth/email', '/api/auth/key', '/api/links', '/api/orders', '/api/sso/outreach']) {
    for (const call of [c.get, c.post]) assert.equal((await call(path)).status, 404, path);
  }
  assert.equal((await world.app.request('/dashboard')).status, 404);
});

test('responses carry basic security headers and API answers are never cached', async () => {
  const world = await makeWorld();
  const res = await makeClient(world.app).get('/api/nope');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});
