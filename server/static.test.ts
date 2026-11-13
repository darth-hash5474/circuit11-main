import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from './app.ts';
import { Auth } from './auth.ts';
import { pgliteDb } from './db.ts';
import { Links } from './links.ts';
import { ConsoleMailer } from './mailer.ts';
import { migrate } from './migrations.ts';
import { parseRedirects } from './redirects.ts';
import { testConfig } from './test-helpers.ts';

/** A tiny built site, with a secret file one level ABOVE it that must never be served. */
async function site() {
  const outer = mkdtempSync(path.join(tmpdir(), 'pws-'));
  const dist = path.join(outer, 'dist');
  mkdirSync(path.join(dist, 'faq'), { recursive: true });
  mkdirSync(path.join(dist, 'assets'), { recursive: true });
  writeFileSync(path.join(outer, 'secret.txt'), 'TOP SECRET');
  writeFileSync(path.join(dist, 'index.html'), '<h1>home</h1>');
  writeFileSync(path.join(dist, 'faq', 'index.html'), '<h1>faq</h1>');
  writeFileSync(path.join(dist, '404.html'), '<h1>missing</h1>');
  writeFileSync(path.join(dist, 'assets', 'index-AbCd1234.js'), 'console.log(1)');
  writeFileSync(path.join(dist, 'assets', 'logo.svg'), '<svg/>');
  writeFileSync(
    path.join(dist, '_redirects'),
    ['# comment', '/demo/plumbing https://plumbing.example.com 302', '/payment https://buy.example.com/one 302',
     '/payment https://buy.example.com/two 302', '/services.html /services 301', '/bad-status /x 999'].join('\n')
  );
  const config = testConfig({ staticDir: dist });
  const db = await pgliteDb();
  await migrate(db);
  const app = createApp({ config, auth: new Auth(db, config, new ConsoleMailer()), links: new Links(db) });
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

test('the real public/_redirects parses and keeps the payment and retired-marketplace links', () => {
  const rules = parseRedirects(readFileSync(path.resolve('public/_redirects'), 'utf8'));
  assert.ok(rules.get('/payment')?.to.startsWith('https://buy.stripe.com/'));
  assert.equal(rules.get('/services.html')?.to, '/bots');
  assert.equal(rules.get('/marketplace')?.to, '/bots');
  assert.equal(rules.get('/sell')?.to, '/bots');
});
