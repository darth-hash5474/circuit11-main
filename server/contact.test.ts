import assert from 'node:assert/strict';
import test from 'node:test';
import type { TestContext } from 'node:test';
import { MFA_REQUIRED_MESSAGE } from './auth.ts';
import { cleanContact, Contacts, LIMITS, resendMailer } from './contact.ts';
import type { ContactInput, Mailer } from './contact.ts';
import { sha256 } from './crypto.ts';
import { migrate } from './migrations.ts';
import { makeWorld, unlockedClient } from './test-helpers.ts';

type World = Awaited<ReturnType<typeof makeWorld>>;

const FORM = {
  customerName: 'Jane Farmer',
  business: 'Farmer Plumbing',
  email: 'jane@example.com',
  phone: '(316) 555-0123',
  address: 'Wichita, KS',
  message: 'I need a website for my plumbing business.',
  _gotcha: '',
};

let counter = 0;
/** A fresh address each call, so one test's posts don't count against another's limit. */
const freshIp = (): string => `198.51.100.${(counter += 1) % 250}`;

/** Posts the way the public form does: JSON, no dashboard header, address from the proxy. */
async function send(world: World, body: unknown, headers: Record<string, string> = {}) {
  const res = await world.app.request('/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': freshIp(), ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  let json: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    json = await res.clone().json();
  } catch {
    // not JSON
  }
  return { status: res.status, json };
}

const stored = async (world: World) =>
  (await world.db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM contact_submissions')).rows[0]!.n;

function recordingMailer() {
  const sent: ContactInput[] = [];
  const mailer: Mailer = async (mail) => {
    sent.push(mail);
  };
  return { sent, mailer };
}

const quietly = (t: TestContext) => t.mock.method(console, 'error', () => {});

// ------------------------------------------------------------------------- the public form
test('a valid message is stored, emailed, and answered with ok', async () => {
  const { sent, mailer } = recordingMailer();
  const world = await makeWorld({ trustProxy: true }, { mailer });
  // No dashboard CSRF header here: the public form never sends one.
  const res = await send(world, FORM, { 'user-agent': 'TestBrowser/1.0' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.json, { ok: true });

  const { rows } = await world.db.query<Record<string, unknown>>('SELECT * FROM contact_submissions');
  assert.equal(rows.length, 1);
  const row = rows[0]!;
  assert.equal(row.name, 'Jane Farmer');
  assert.equal(row.email, 'jane@example.com');
  assert.equal(row.business, 'Farmer Plumbing');
  assert.equal(row.phone, '(316) 555-0123');
  assert.equal(row.address, 'Wichita, KS');
  assert.equal(row.message, 'I need a website for my plumbing business.');
  assert.equal(row.user_agent, 'TestBrowser/1.0');
  assert.equal(row.read_at, null);
  assert.ok(Math.abs((row.created_at as number) - Date.now() / 1000) < 30);

  await world.contacts.idle();
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.name, 'Jane Farmer');
  assert.equal(sent[0]!.message, 'I need a website for my plumbing business.');
});

test('invalid messages are rejected and nothing is stored or emailed', async () => {
  const { sent, mailer } = recordingMailer();
  const world = await makeWorld({ trustProxy: true }, { mailer });
  const bad: [string, unknown][] = [
    ['not JSON', 'hello there'],
    ['empty body', ''],
    ['a JSON array', '[]'],
    ['a JSON string', '"hi"'],
    ['not an email', { ...FORM, email: 'not-an-email' }],
    ['email with a space', { ...FORM, email: 'jane @example.com' }],
    ['a number for the name', { ...FORM, customerName: 123 }],
    ['a list for the message', { ...FORM, message: ['a', 'b'] }],
    ['null for the phone', { ...FORM, phone: null }],
    ['only spaces in the business', { ...FORM, business: '    ' }],
  ];
  for (const field of ['customerName', 'business', 'email', 'phone', 'address', 'message']) {
    bad.push([`${field} missing`, { ...FORM, [field]: undefined }]);
    bad.push([`${field} empty`, { ...FORM, [field]: '' }]);
  }
  const longBy: Record<string, keyof typeof LIMITS> = {
    customerName: 'name',
    business: 'business',
    phone: 'phone',
    address: 'address',
    message: 'message',
  };
  for (const [field, limit] of Object.entries(longBy)) {
    bad.push([`${field} too long`, { ...FORM, [field]: 'x'.repeat(LIMITS[limit] + 1) }]);
  }
  bad.push(['email too long', { ...FORM, email: 'a'.repeat(LIMITS.email) + '@example.com' }]);

  for (const [what, body] of bad) {
    const res = await send(world, body);
    assert.equal(res.status, 400, `${what}: expected 400, got ${res.status}`);
    assert.equal(typeof res.json?.error, 'string', what);
  }
  assert.equal(await stored(world), 0);
  await world.contacts.idle();
  assert.equal(sent.length, 0);
});

test('values at exactly the limits are accepted', async () => {
  const world = await makeWorld({ trustProxy: true });
  const res = await send(world, {
    ...FORM,
    customerName: 'n'.repeat(LIMITS.name),
    business: 'b'.repeat(LIMITS.business),
    phone: '1'.repeat(LIMITS.phone),
    address: 'a'.repeat(LIMITS.address),
    message: 'm'.repeat(LIMITS.message),
    email: 'e'.repeat(LIMITS.email - '@x.co'.length) + '@x.co',
  });
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.equal(await stored(world), 1);
});

test('a filled honeypot gets the normal answer, but nothing is stored or emailed', async () => {
  const { sent, mailer } = recordingMailer();
  const world = await makeWorld({ trustProxy: true }, { mailer });
  const res = await send(world, { ...FORM, _gotcha: 'http://spam.example' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.json, { ok: true });
  assert.equal(await stored(world), 0);
  await world.contacts.idle();
  assert.equal(sent.length, 0);

  // A field holding only spaces is not a bot: that message goes through.
  assert.equal((await send(world, { ...FORM, _gotcha: '   ' })).status, 200);
  assert.equal(await stored(world), 1);
});

test('the sixth message in ten minutes from one address is refused, other addresses are not', async () => {
  const world = await makeWorld({ trustProxy: true });
  const ip = { 'x-forwarded-for': '203.0.113.10' };
  for (let i = 0; i < 5; i += 1) assert.equal((await send(world, FORM, ip)).status, 200, `message ${i + 1}`);
  const sixth = await send(world, FORM, ip);
  assert.equal(sixth.status, 429);
  assert.equal(typeof sixth.json.error, 'string');
  assert.equal(await stored(world), 5);

  assert.equal((await send(world, FORM, { 'x-forwarded-for': '203.0.113.11' })).status, 200);
  assert.equal(await stored(world), 6);
});

test('invalid and honeypot posts use up the limit too', async () => {
  const world = await makeWorld({ trustProxy: true });
  const ip = { 'x-forwarded-for': '203.0.113.20' };
  for (let i = 0; i < 3; i += 1) assert.equal((await send(world, { ...FORM, email: 'nope' }, ip)).status, 400);
  for (let i = 0; i < 2; i += 1) assert.equal((await send(world, { ...FORM, _gotcha: 'x' }, ip)).status, 200);
  assert.equal((await send(world, FORM, ip)).status, 429);
  assert.equal(await stored(world), 0);
});

test('a body over 32KB is refused before anything is stored', async () => {
  const world = await makeWorld({ trustProxy: true });
  const res = await send(world, { ...FORM, message: 'x'.repeat(33 * 1024) });
  assert.equal(res.status, 413);
  assert.equal(await stored(world), 0);
});

test('an email failure still stores the message, and the visitor still gets ok', async (t) => {
  const logged = quietly(t);
  const world = await makeWorld({ trustProxy: true }, {
    mailer: async () => {
      throw new Error('Resend answered 500');
    },
  });
  const res = await send(world, FORM);
  assert.equal(res.status, 200);
  assert.deepEqual(res.json, { ok: true });
  await world.contacts.idle(); // must not throw
  assert.equal(await stored(world), 1);

  // The failure is logged, without the visitor's words in the log.
  assert.equal(logged.mock.callCount(), 1);
  const text = JSON.stringify(logged.mock.calls[0]!.arguments);
  assert.ok(text.includes('Resend answered 500'));
  assert.ok(!text.includes(FORM.message) && !text.includes(FORM.email));
});

test('with email not set up, messages are still stored', async () => {
  const world = await makeWorld({ trustProxy: true }, { mailer: null });
  assert.equal((await send(world, FORM)).status, 200);
  assert.equal(await stored(world), 1);
});

test('the sender is stored as a keyed hash, never as the address', async () => {
  const world = await makeWorld({ trustProxy: true });
  const ip = '203.0.113.77';
  await send(world, FORM, { 'x-forwarded-for': ip, 'user-agent': 'Probe/1.0' });
  await send(world, FORM, { 'x-forwarded-for': ip });
  await send(world, FORM, { 'x-forwarded-for': '203.0.113.78' });

  // Look at every table, in full, for the raw address.
  const tables = (await world.db.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname = 'public'")).rows;
  assert.ok(tables.some((t) => t.tablename === 'contact_submissions'));
  let everything = '';
  for (const { tablename } of tables) {
    const dump = await world.db.query<{ t: string }>(`SELECT t::text AS t FROM "${tablename}" t`);
    everything += dump.rows.map((r) => r.t).join('\n');
  }
  assert.ok(everything.includes('Jane Farmer'), 'the dump should really include the stored rows');
  assert.ok(!everything.includes(ip), 'the raw address must not be anywhere in the database');
  assert.ok(!everything.includes('203.0.113.78'));

  const hashes = (await world.db.query<{ ip_hash: string }>('SELECT ip_hash FROM contact_submissions ORDER BY id')).rows.map((r) => r.ip_hash);
  assert.ok(hashes.every((h) => /^[0-9a-f]{64}$/.test(h)));
  assert.equal(hashes[0], hashes[1], 'the same address always gives the same hash');
  assert.notEqual(hashes[0], hashes[2]);
  assert.equal(hashes[0], world.contacts.hashIp(ip));
  // Not a plain hash anyone could rebuild from the address, and tied to this server's key.
  assert.notEqual(hashes[0], sha256(ip));
  assert.notEqual(hashes[0], new Contacts(world.db, Buffer.alloc(32, 9), null).hashIp(ip));
});

test('the address comes from the proxy header only when the proxy is trusted', async () => {
  const trusting = await makeWorld({ trustProxy: true });
  // Fly's own header wins over X-Forwarded-For, which a visitor can start with whatever they like.
  await send(trusting, FORM, { 'fly-client-ip': '203.0.113.5', 'x-forwarded-for': '6.6.6.6, 203.0.113.5' });
  const trusted = (await trusting.db.query<{ ip_hash: string }>('SELECT ip_hash FROM contact_submissions')).rows[0]!.ip_hash;
  assert.equal(trusted, trusting.contacts.hashIp('203.0.113.5'));

  const open = await makeWorld({ trustProxy: false });
  await send(open, FORM, { 'fly-client-ip': '203.0.113.5', 'x-forwarded-for': '6.6.6.6' });
  const ignored = (await open.db.query<{ ip_hash: string }>('SELECT ip_hash FROM contact_submissions')).rows[0]!.ip_hash;
  assert.equal(ignored, open.contacts.hashIp('unknown'));
});

test('text is cleaned: control characters in single-line fields become spaces, lines in the message are kept', () => {
  const clean = cleanContact({
    ...FORM,
    customerName: '  Jane\r\nBcc: evil@example.com  ',
    message: ' line one\r\nline two\u0000\u0007 ',
  });
  assert.equal(clean.name, 'Jane Bcc: evil@example.com');
  assert.equal(clean.message, 'line one\nline two');
});

// ------------------------------------------------------------------------- the dashboard side
const gated: { what: string; call: (c: ReturnType<World['client']>) => Promise<{ status: number; json: any }> }[] = [
  { what: 'GET /api/contact-submissions', call: (c) => c.get('/api/contact-submissions') },
  { what: 'PATCH /api/contact-submissions/:id', call: (c) => c.call('PATCH', '/api/contact-submissions/1', { read: true }) },
  { what: 'DELETE /api/contact-submissions/:id', call: (c) => c.del('/api/contact-submissions/1') },
];

test('list, mark read and delete need a sign-in (401) and the authenticator (403)', async () => {
  const world = await makeWorld({ trustProxy: true });
  await send(world, FORM);

  const anonymous = world.client();
  const locked = world.client();
  assert.equal((await locked.login()).status, 200); // password only: signed in, not unlocked

  for (const { what, call } of gated) {
    const a = await call(anonymous);
    assert.equal(a.status, 401, `${what} anonymous`);
    const l = await call(locked);
    assert.equal(l.status, 403, `${what} locked`);
    assert.equal(l.json.error, MFA_REQUIRED_MESSAGE, `${what} locked message`);
  }
  // Nothing was changed or removed by the refused calls.
  const { rows } = await world.db.query<{ read_at: number | null }>('SELECT read_at FROM contact_submissions');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.read_at, null);

  const open = await unlockedClient(world);
  assert.equal((await gated[0]!.call(open)).status, 200);
  assert.equal((await gated[1]!.call(open)).status, 200);
  assert.equal((await gated[2]!.call(open)).status, 200);
});

test('changes still need the dashboard header, even when unlocked', async () => {
  const world = await makeWorld({ trustProxy: true });
  await send(world, FORM);
  const c = await unlockedClient(world);
  const cookie = `ps_session=${c.token()}`;
  const patch = await world.app.request('/api/contact-submissions/1', {
    method: 'PATCH',
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ read: true }),
  });
  assert.equal(patch.status, 403);
  const del = await world.app.request('/api/contact-submissions/1', { method: 'DELETE', headers: { cookie } });
  assert.equal(del.status, 403);
  assert.equal(await stored(world), 1);
});

test('the list is newest first, paged, and counts unread across all pages', async () => {
  const world = await makeWorld({ trustProxy: true });
  for (let i = 1; i <= 7; i += 1) {
    await world.contacts.submit(
      { name: `Person ${i}`, email: `p${i}@example.com`, business: 'Business', phone: '555', address: 'Wichita, KS', message: `Message ${i}` },
      freshIp(),
      'UA'
    );
  }
  const c = await unlockedClient(world);
  assert.equal((await c.call('PATCH', '/api/contact-submissions/2', { read: true })).status, 200);
  assert.equal((await c.call('PATCH', '/api/contact-submissions/5', { read: true })).status, 200);

  const first = await c.get('/api/contact-submissions?limit=3&offset=0');
  assert.equal(first.status, 200);
  assert.equal(first.json.total, 7);
  assert.equal(first.json.unread, 5);
  assert.equal(first.json.limit, 3);
  assert.equal(first.json.offset, 0);

  const ids: number[] = [];
  for (const offset of [0, 3, 6]) {
    const page = await c.get(`/api/contact-submissions?limit=3&offset=${offset}`);
    ids.push(...page.json.submissions.map((s: { id: number }) => s.id));
  }
  assert.deepEqual(ids, [7, 6, 5, 4, 3, 2, 1]);
  assert.equal((await c.get('/api/contact-submissions?limit=3&offset=9')).json.submissions.length, 0);

  // Odd paging values are clamped or defaulted, never an error.
  assert.equal((await c.get('/api/contact-submissions?limit=1000')).json.limit, 100);
  assert.equal((await c.get('/api/contact-submissions?limit=0')).json.limit, 1);
  assert.equal((await c.get('/api/contact-submissions?limit=abc&offset=-5')).json.limit, 25);
  assert.equal((await c.get('/api/contact-submissions?offset=-5')).json.offset, 0);

  // What the dashboard gets: the message, never the hashed address or the browser string.
  const one = first.json.submissions[0];
  assert.deepEqual(Object.keys(one).sort(), ['address', 'business', 'createdAt', 'email', 'id', 'message', 'name', 'phone', 'readAt']);
  assert.equal(one.name, 'Person 7');
});

test('marking read and unread works, keeps the first read time, and rejects nonsense', async () => {
  const world = await makeWorld({ trustProxy: true });
  await send(world, FORM);
  const c = await unlockedClient(world);

  const read = await c.call('PATCH', '/api/contact-submissions/1', { read: true });
  assert.equal(read.status, 200);
  assert.equal(typeof read.json.readAt, 'number');
  const again = await c.call('PATCH', '/api/contact-submissions/1', { read: true });
  assert.equal(again.json.readAt, read.json.readAt);
  assert.equal((await c.get('/api/contact-submissions')).json.unread, 0);

  const unread = await c.call('PATCH', '/api/contact-submissions/1', { read: false });
  assert.equal(unread.json.readAt, null);
  assert.equal((await c.get('/api/contact-submissions')).json.unread, 1);

  for (const body of [{}, { read: 'yes' }, { read: 1 }, { read: null }]) {
    assert.equal((await c.call('PATCH', '/api/contact-submissions/1', body)).status, 400, JSON.stringify(body));
  }
  for (const id of ['999', 'abc', '0', '-1', '1.5']) {
    assert.equal((await c.call('PATCH', `/api/contact-submissions/${id}`, { read: true })).status, 404, id);
  }
});

test('deleting removes the message, leaves a note without its contents, and a second delete is a 404', async () => {
  const world = await makeWorld({ trustProxy: true });
  await send(world, FORM);
  await send(world, { ...FORM, customerName: 'Second Person' });
  const c = await unlockedClient(world);

  assert.equal((await c.del('/api/contact-submissions/1')).status, 200);
  const list = await c.get('/api/contact-submissions');
  assert.deepEqual(list.json.submissions.map((s: { name: string }) => s.name), ['Second Person']);
  assert.equal(list.json.total, 1);
  assert.equal((await c.del('/api/contact-submissions/1')).status, 404);
  assert.equal((await c.del('/api/contact-submissions/abc')).status, 404);

  const audit = (await world.db.query<{ action: string; details: string }>("SELECT action, details::text AS details FROM audit_log WHERE action = 'contact.deleted'")).rows;
  assert.equal(audit.length, 1);
  assert.deepEqual(JSON.parse(audit[0]!.details), { id: 1 });
});

test('the migration is applied once and has the columns the dashboard relies on', async () => {
  const world = await makeWorld();
  await migrate(world.db); // a second start does nothing
  const versions = (await world.db.query<{ version: number }>('SELECT version FROM schema_migrations ORDER BY version')).rows.map((r) => r.version);
  assert.deepEqual(versions, [1, 2]);
  const cols = (await world.db.query<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_name = 'contact_submissions'")).rows.map((r) => r.column_name);
  for (const wanted of ['id', 'name', 'email', 'message', 'created_at', 'read_at', 'ip_hash', 'user_agent']) {
    assert.ok(cols.includes(wanted), `missing column ${wanted}`);
  }
});

// ------------------------------------------------------------------------- the email (Resend)
interface Call {
  url: string;
  headers: Record<string, string>;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}
function fakeResend(failOn: number[] = []) {
  const calls: Call[] = [];
  const send = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    return new Response('{}', { status: failOn.includes(calls.length) ? 500 : 200 });
  }) as unknown as typeof fetch;
  return { calls, send };
}
const MAIL: ContactInput = {
  name: 'Jane Farmer',
  business: 'Farmer <b>Plumbing</b>',
  email: 'jane@example.com',
  phone: '(316) 555-0123',
  address: 'Wichita, KS',
  message: 'Hello <script>alert(1)</script>\nsecond line',
};

test('email is off unless both the key and the sender are set', () => {
  assert.equal(resendMailer({ to: 'me@example.com' }), null);
  assert.equal(resendMailer({ apiKey: 'k', to: 'me@example.com' }), null);
  assert.equal(resendMailer({ from: 'a@example.com', to: 'me@example.com' }), null);
  assert.ok(resendMailer({ apiKey: 'k', from: 'a@example.com', to: 'me@example.com' }));
});

test('the operator is emailed with the visitor as reply-to, then the visitor gets a thank-you', async () => {
  const { calls, send } = fakeResend();
  const mailer = resendMailer({ apiKey: 'key-123', from: 'contact@devforgeict.com', to: 'me@example.com' }, send)!;
  await mailer(MAIL);

  assert.equal(calls.length, 2);
  assert.equal(calls[0]!.url, 'https://api.resend.com/emails');
  assert.equal(calls[0]!.headers.authorization, 'Bearer key-123');
  assert.deepEqual(calls[0]!.body.to, ['me@example.com']);
  assert.equal(calls[0]!.body.reply_to, 'Jane Farmer <jane@example.com>');
  assert.ok(calls[0]!.body.text.includes('second line'));
  // Visitor-supplied text is escaped in the HTML version.
  assert.ok(!calls[0]!.body.html.includes('<script>') && !calls[0]!.body.html.includes('<b>'));
  assert.ok(calls[0]!.body.html.includes('&lt;script&gt;'));
  assert.deepEqual(calls[1]!.body.to, ['jane@example.com']);
  assert.equal(calls[1]!.body.reply_to, 'contact@devforgeict.com');
  assert.ok(!calls[1]!.body.html.includes('<script>'));
});

test('if the operator email fails the mailer rejects and no thank-you goes out', async () => {
  const { calls, send } = fakeResend([1]);
  const mailer = resendMailer({ apiKey: 'k', from: 'a@example.com', to: 'me@example.com' }, send)!;
  await assert.rejects(mailer(MAIL), /500/);
  assert.equal(calls.length, 1);
});

test('if only the thank-you fails, that is swallowed', async (t) => {
  quietly(t);
  const { calls, send } = fakeResend([2]);
  const mailer = resendMailer({ apiKey: 'k', from: 'a@example.com', to: 'me@example.com' }, send)!;
  await mailer(MAIL);
  assert.equal(calls.length, 2);
});
