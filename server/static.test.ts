import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from './app.ts';
import { Auth } from './auth.ts';
import type { Config } from './config.ts';
import { Contacts } from './contact.ts';
import { pgliteDb } from './db.ts';
import { Links } from './links.ts';
import { migrate } from './migrations.ts';
import { parseRedirects } from './redirects.ts';
import { testConfig } from './test-helpers.ts';

/** A tiny built site, with a secret file one level ABOVE it that must never be served. */
async function site(overrides: Partial<Config> = {}) {
  const outer = mkdtempSync(path.join(tmpdir(), 'pws-'));
  const dist = path.join(outer, 'dist');
  mkdirSync(path.join(dist, 'faq'), { recursive: true });
  mkdirSync(path.join(dist, 'assets'), { recursive: true });
  writeFileSync(path.join(outer, 'secret.txt'), 'TOP SECRET');
  writeFileSync(path.join(dist, 'index.html'), '<h1>home</h1>');
  writeFileSync(path.join(dist, 'faq', 'index.html'), '<h1>faq</h1>');
  writeFileSync(path.join(dist, '404.html'), '<h1>missing</h1>');
  mkdirSync(path.join(dist, 'big'), { recursive: true });
  writeFileSync(path.join(dist, 'big', 'index.html'), '<p>' + 'a long page '.repeat(400) + '</p>');
  writeFileSync(path.join(dist, 'assets', 'index-AbCd1234.js'), 'console.log(1)');
  writeFileSync(path.join(dist, 'assets', 'logo.svg'), '<svg/>');
  writeFileSync(
    path.join(dist, '_redirects'),
    ['# comment', '/demo/plumbing https://plumbing.example.com 302', '/payment https://buy.example.com/one 302',
     '/payment https://buy.example.com/two 302', '/services.html /services 301', '/bad-status /x 999'].join('\n')
  );
  const config = testConfig({ staticDir: dist, ...overrides });
  const db = await pgliteDb();
  await migrate(db);
  const app = createApp({
    config,
    auth: new Auth(db, config),
    links: new Links(db),
    contacts: new Contacts(db, config.dataKey, null),
  });
  return { app, dist };
}

test('serves pages, folder indexes, and the right caching', async () => {
  const { app } = await site();
  const home = await app.request('/');
  assert.equal(home.status, 200);
  assert.equal(await home.text(), '<h1>home</h1>');
  assert.equal(home.headers.get('cache-control'), 'no-cache');
  assert.match(home.headers.get('content-type')!, /text\/html/);

  assert.equal(await (await app.request('/faq')).text(), '<h1>faq</h1>');
  assert.equal(await (await app.request('/faq/')).text(), '<h1>faq</h1>');

  const hashed = await app.request('/assets/index-AbCd1234.js');
  assert.equal(hashed.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.match(hashed.headers.get('content-type')!, /javascript/);
  assert.equal((await app.request('/assets/logo.svg')).headers.get('cache-control'), 'public, max-age=3600');
});

test('unknown pages get the prerendered 404 with a 404 status', async () => {
  const { app } = await site();
  const res = await app.request('/nope');
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '<h1>missing</h1>');
  assert.equal((await app.request('/faq', { method: 'POST' })).status, 404);
});

test('HEAD returns headers without a body', async () => {
  const { app } = await site();
  const res = await app.request('/faq', { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '');
});

test('paths that try to leave the site folder never reach other files', async () => {
  const { app } = await site();
  for (const evil of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/../../secret.txt',
                      '/%00', '/faq/..%5c..%5csecret.txt', '/%E0%A4%A']) {
    const res = await app.request(evil);
    assert.ok(res.status === 404 || res.status === 400, `${evil} -> ${res.status}`);
    assert.ok(!(await res.text()).includes('TOP SECRET'), evil);
  }
});

test('the old Cloudflare redirects keep working', async () => {
  const { app } = await site();
  const demo = await app.request('/demo/plumbing');
  assert.equal(demo.status, 302);
  assert.equal(demo.headers.get('location'), 'https://plumbing.example.com');
  const old = await app.request('/services.html?utm=1');
  assert.equal(old.status, 301);
  assert.equal(old.headers.get('location'), '/services');
  // first match wins, as on Cloudflare
  assert.equal((await app.request('/payment')).headers.get('location'), 'https://buy.example.com/one');
});

test('the redirect parser ignores comments, wildcards, repeats and bad statuses', () => {
  const rules = parseRedirects('# c\n\n/a /b\n/a /c\n/w/* /x\n/s /t 302\n/bad /t 999\nnot-a-path /t\n');
  assert.deepEqual([...rules.keys()], ['/a', '/s']);
  assert.deepEqual(rules.get('/a'), { to: '/b', status: 301 });
  assert.deepEqual(rules.get('/s'), { to: '/t', status: 302 });
});

test('the real public/_redirects parses and keeps the demo and payment links', () => {
  const rules = parseRedirects(readFileSync(path.resolve('public/_redirects'), 'utf8'));
  assert.equal(rules.get('/demo/plumbing')?.status, 302);
  assert.equal(rules.get('/demo')?.to, '/services');
  assert.ok(rules.get('/payment')?.to.startsWith('https://buy.stripe.com/'));
  assert.equal(rules.get('/services.html')?.to, '/services');
});

test('config files such as _redirects are never served', async () => {
  const { app } = await site();
  assert.equal((await app.request('/_redirects')).status, 404);
  assert.equal((await app.request('/assets/_hidden')).status, 404);
});

test('the health check answers, and does not need a database', async () => {
  const { app } = await site();
  const res = await app.request('/healthz');
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'ok');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('old hostnames get a 301 to the real address, keeping the path and query', async () => {
  const { app } = await site();
  const res = await app.request('http://www.devforgeict.com/faq?x=1');
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://devforgeict.com/faq?x=1');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  // the real address itself is not redirected
  assert.equal((await app.request('http://devforgeict.com/faq')).status, 200);
});

test('production sends HSTS; development does not', async () => {
  const prod = await site({ production: true });
  assert.match((await prod.app.request('/')).headers.get('strict-transport-security') ?? '', /max-age=31536000/);
  const dev = await site();
  assert.equal((await dev.app.request('/')).headers.get('strict-transport-security'), null);
  assert.match((await dev.app.request('/')).headers.get('permissions-policy') ?? '', /camera=\(\)/);
});

test('larger pages are gzipped for browsers that accept it', async () => {
  const { app } = await site();
  const zipped = await app.request('/big', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(zipped.headers.get('content-encoding'), 'gzip');
  const plain = await app.request('/big');
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.ok((await plain.text()).includes('a long page'));
});
