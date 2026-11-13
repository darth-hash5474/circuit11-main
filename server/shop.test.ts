// The cart's server side: pricing from the catalog, the Stripe checkout request, and the signed webhook.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createApp, CSRF_HEADER, CSRF_VALUE } from './app.ts';
import { checkoutParams, priceCart, Shop, verifySignature, type Catalog } from './shop.ts';
import { makeWorld } from './test-helpers.ts';

const SECRET = 'whsec_test_secret';
const catalog: Catalog = {
  open: true,
  listings: [
    { slug: 'chair', name: 'Chair', priceCents: 90000 },
    { slug: 'torque', name: 'Torque' }, // no price: can't be bought online
    { slug: 'care-plan', name: 'Care plan', monthlyCents: 10000 },
    { slug: 'setup', name: 'Setup', priceCents: 5000 },
  ],
};

function sign(body: string, secret = SECRET, t = Math.floor(Date.now() / 1000)): string {
  return `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;
}

async function shopWorld(over: { open?: boolean; key?: string } = {}) {
  const world = await makeWorld({ stripeSecretKey: over.key ?? 'sk_test_x', stripeWebhookSecret: SECRET });
  const calls: { url: string; auth: string | null; body: URLSearchParams }[] = [];
  const fetcher = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), auth: new Headers(init?.headers).get('authorization'), body: new URLSearchParams(String(init?.body)) });
    return new Response(JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/abc' }), { status: 200 });
  }) as typeof fetch;
  const shop = new Shop({ db: world.db, config: world.config, mailer: world.mailer, fetcher, catalog: { ...catalog, open: over.open ?? true } });
  const app = createApp({ config: world.config, shop });
  return { ...world, shop, app, calls };
}

const post = (app: { request: (u: string, i?: RequestInit) => Response | Promise<Response> }, path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(`http://x${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

// ------------------------------------------------------------------------- pricing
test('a cart is priced from the catalog and refuses what cannot be bought', () => {
  const lines = priceCart(catalog, [{ kind: 'listing', slug: 'chair' }, { kind: 'listing', slug: 'care-plan' }, { kind: 'listing', slug: 'chair' }]);
  assert.deepEqual(lines.map((l) => [l.slug, l.onceCents, l.monthlyCents]), [['chair', 90000, 0], ['care-plan', 0, 10000]]); // the duplicate is dropped
  assert.throws(() => priceCart(catalog, []), /empty/);
  assert.throws(() => priceCart(catalog, 'x'), /empty/);
  assert.throws(() => priceCart(catalog, [{ kind: 'listing', slug: 'torque' }]), /can't be bought online/);
  assert.throws(() => priceCart(catalog, [{ kind: 'listing', slug: 'nope' }]), /no longer available/);
  assert.throws(() => priceCart(catalog, [{ kind: 'gift', slug: 'chair' }]), /not recognised/);
  assert.throws(() => priceCart(catalog, Array.from({ length: 11 }, () => ({ kind: 'listing', slug: 'setup' }))), /too many/);
});

test('a cart with a monthly item is a subscription, anything else a one-time payment', () => {
  const sub = checkoutParams(priceCart(catalog, [{ kind: 'listing', slug: 'chair' }, { kind: 'listing', slug: 'care-plan' }]), 'https://circuit11.com');
  assert.equal(sub.get('mode'), 'subscription');
  assert.equal(sub.get('line_items[0][price_data][unit_amount]'), '90000');
  assert.equal(sub.get('line_items[0][price_data][recurring][interval]'), null);
  assert.match(sub.get('line_items[0][price_data][product_data][tax_code]') ?? '', /^txcd_\d+$/);
  assert.match(sub.get('line_items[1][price_data][product_data][tax_code]') ?? '', /^txcd_\d+$/);
  assert.equal(sub.get('line_items[1][price_data][unit_amount]'), '10000');
  assert.equal(sub.get('line_items[1][price_data][recurring][interval]'), 'month');
  assert.equal(sub.get('metadata[items]'), 'listing:chair,listing:care-plan');
  assert.equal(sub.get('success_url'), 'https://circuit11.com/success?session_id={CHECKOUT_SESSION_ID}');
  const once = checkoutParams(priceCart(catalog, [{ kind: 'listing', slug: 'chair' }]), 'https://circuit11.com');
  assert.equal(once.get('mode'), 'payment');
  assert.equal(once.get('customer_creation'), 'always');
});

// ------------------------------------------------------------------------- checkout
test('checkout asks Stripe for a session priced by the server, whatever the browser claims', async () => {
  const { app, calls } = await shopWorld();
  const res = await post(app, '/api/checkout', { items: [{ kind: 'listing', slug: 'chair', priceCents: 1 }] }, { [CSRF_HEADER]: CSRF_VALUE });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { url: 'https://checkout.stripe.com/c/pay/abc' });
  assert.equal(calls[0]!.url, 'https://api.stripe.com/v1/checkout/sessions');
  assert.equal(calls[0]!.auth, 'Bearer sk_test_x');
  assert.equal(calls[0]!.body.get('line_items[0][price_data][unit_amount]'), '90000');
});

test('checkout is refused while the shop is closed, without the browser header, and for a cart that cannot be bought', async () => {
  const closed = await shopWorld({ open: false });
  assert.equal((await post(closed.app, '/api/checkout', { items: [{ kind: 'listing', slug: 'chair' }] }, { [CSRF_HEADER]: CSRF_VALUE })).status, 503);
  const nokey = await shopWorld({ key: '' });
  assert.equal((await post(nokey.app, '/api/checkout', { items: [{ kind: 'listing', slug: 'chair' }] }, { [CSRF_HEADER]: CSRF_VALUE })).status, 503);
  const { app, calls } = await shopWorld();
  assert.equal((await post(app, '/api/checkout', { items: [{ kind: 'listing', slug: 'chair' }] })).status, 403);
  assert.equal((await post(app, '/api/checkout', { items: [{ kind: 'listing', slug: 'torque' }] }, { [CSRF_HEADER]: CSRF_VALUE })).status, 400);
  assert.equal(calls.length, 0);
});

// ------------------------------------------------------------------------- signature
test('only a correctly signed, recent delivery is believed', () => {
  const body = '{"id":"evt_1"}';
  const now = 1_800_000_000;
  const header = sign(body, SECRET, now);
  assert.equal(verifySignature(body, header, SECRET, now), true);
  assert.equal(verifySignature(body + ' ', header, SECRET, now), false); // changed body
  assert.equal(verifySignature(body, header, 'other', now), false); // wrong secret
  assert.equal(verifySignature(body, header, SECRET, now + 301), false); // too old
  assert.equal(verifySignature(body, undefined, SECRET, now), false);
  assert.equal(verifySignature(body, 't=abc,v1=zz', SECRET, now), false);
  assert.equal(verifySignature(body, `${header},v1=${'0'.repeat(64)}`, SECRET, now), true); // any one of several signatures may match
});

// ------------------------------------------------------------------------- webhook
const completed = (over: Record<string, unknown> = {}, id = 'evt_1') =>
  JSON.stringify({
    id, type: 'checkout.session.completed',
    data: { object: { id: 'cs_1', payment_intent: 'pi_1', mode: 'payment', payment_status: 'paid', amount_total: 90000, currency: 'usd',
      customer_details: { email: 'ann@example.com', name: 'Ann' }, metadata: { items: 'listing:chair' }, ...over } },
  });
const hook = (app: Parameters<typeof post>[0], body: string, header = sign(body)) => post(app, '/api/stripe/webhook', body, { 'stripe-signature': header });

test('a paid checkout is saved as an order and the order email is sent once', async () => {
  const { app, db, mailer } = await shopWorld();
  const body = completed();
  const res = await hook(app, body);
  assert.equal(res.status, 200);
  const rows = (await db.query<{ email: string; status: string; amount_cents: number; items: string[] }>('SELECT * FROM orders')).rows;
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0]!.email, rows[0]!.status, rows[0]!.amount_cents, rows[0]!.items], ['ann@example.com', 'paid', 90000, ['listing:chair']]);
  const order = mailer.sent.filter((m) => m.subject.startsWith('New order'));
  assert.equal(order.length, 1);
  assert.match(order[0]!.text, /Ann <ann@example.com>/);
  // Stripe retrying the same delivery changes nothing and sends nothing more.
  const again = await hook(app, body);
  assert.deepEqual(await again.json(), { received: true, handled: false });
  assert.equal((await db.query('SELECT 1 FROM orders')).rowCount, 1);
  assert.equal(mailer.sent.filter((m) => m.subject.startsWith('New order')).length, 1);
});

test('an unpaid checkout waits, then becomes paid when the payment clears, and a refund is recorded', async () => {
  const { app, db, mailer } = await shopWorld();
  await hook(app, completed({ payment_status: 'unpaid' }, 'evt_a'));
  assert.equal((await db.query<{ status: string }>('SELECT status FROM orders')).rows[0]!.status, 'pending');
  assert.equal(mailer.sent.filter((m) => m.subject.startsWith('New order')).length, 0);
  await hook(app, completed({ payment_status: 'paid' }, 'evt_b').replace('checkout.session.completed', 'checkout.session.async_payment_succeeded'));
  assert.equal((await db.query<{ status: string }>('SELECT status FROM orders')).rows[0]!.status, 'paid');
  await hook(app, JSON.stringify({ id: 'evt_c', type: 'charge.refunded', data: { object: { payment_intent: 'pi_1', refunded: true } } }));
  assert.equal((await db.query<{ status: string }>('SELECT status FROM orders')).rows[0]!.status, 'refunded');
});

test('a webhook with a bad signature, a missing secret, or a mangled body is refused and saves nothing', async () => {
  const { app, db } = await shopWorld();
  const body = completed();
  assert.equal((await hook(app, body, sign(body, 'wrong'))).status, 400);
  assert.equal((await post(app, '/api/stripe/webhook', body)).status, 400);
  assert.equal((await hook(app, 'not json')).status, 400);
  assert.equal((await db.query('SELECT 1 FROM orders')).rowCount, 0);
  const world = await makeWorld(); // no webhook secret configured
  const noSecret = createApp({ config: world.config, shop: new Shop({ db: world.db, config: world.config }) });
  assert.equal((await post(noSecret, '/api/stripe/webhook', body, { 'stripe-signature': sign(body) })).status, 503);
});

test('there is no public order list: orders are read in Stripe, never from this server', async () => {
  const { app } = await shopWorld();
  assert.equal((await app.request('http://x/api/orders')).status, 404);
});

// ------------------------------------------------------------------------- BotGuard subscriptions
// The bot creates this table when it starts; the webhook only upserts its billing columns. Same columns as the bot's schema.
const GUILD_TABLE = `CREATE TABLE guild_settings (
  guild_id BIGINT PRIMARY KEY, game TEXT NOT NULL DEFAULT 'cs2', tier TEXT NOT NULL DEFAULT 'free', tier_expires_at TEXT,
  stripe_customer_id TEXT, stripe_sub_id TEXT, trial_used INTEGER NOT NULL DEFAULT 0, k_factor INTEGER NOT NULL DEFAULT 32,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`;
const GUILD = '1234567890123456789'; // bigger than a JS number can hold exactly
const meta = { product: 'botguard', guild_id: GUILD };
const bgCheckout = (over: Record<string, unknown> = {}, id = 'evt_bg1') =>
  completed({ id: 'cs_bg', mode: 'subscription', customer: 'cus_1', subscription: 'sub_1', metadata: { ...meta, items: 'listing:botguard' }, ...over }, id);
const subEvent = (type: string, sub: Record<string, unknown>, id: string) =>
  JSON.stringify({ id, type, data: { object: { id: 'sub_1', customer: 'cus_1', status: 'active', metadata: meta, ...sub } } });
const settings = async (db: { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }) =>
  (await db.query('SELECT guild_id::text AS guild_id, tier, tier_expires_at, stripe_customer_id, stripe_sub_id, trial_used FROM guild_settings')).rows;

test('a BotGuard checkout upgrades that Discord server, keeping its exact id', async () => {
  const { app, db } = await shopWorld();
  await db.query(GUILD_TABLE);
  assert.equal((await hook(app, bgCheckout())).status, 200);
  const [row] = await settings(db);
  assert.deepEqual([row!.guild_id, row!.tier, row!.stripe_customer_id, row!.stripe_sub_id], [GUILD, 'pro', 'cus_1', 'sub_1']);
  assert.ok(new Date(String(row!.tier_expires_at)).getTime() > Date.now() + 30 * 86400_000); // provisional, until the subscription event
  assert.equal((await db.query("SELECT 1 FROM orders WHERE items @> '[\"listing:botguard\"]'::jsonb")).rowCount, 1);
});

test('a free-trial checkout owes nothing today but still upgrades the server and emails the order', async () => {
  const { app, db, mailer } = await shopWorld();
  await db.query(GUILD_TABLE);
  await hook(app, bgCheckout({ payment_status: 'no_payment_required', amount_total: 0 }));
  assert.equal((await settings(db))[0]!.tier, 'pro');
  assert.match(mailer.sent.at(-1)!.text, /free trial started/);
});

test('subscription events set the real period end (plus grace), remember the trial, and survive arriving before the checkout', async () => {
  const { app, db } = await shopWorld();
  await db.query(GUILD_TABLE);
  const end = Math.floor(Date.now() / 1000) + 10 * 86400;
  await hook(app, subEvent('customer.subscription.created', { status: 'trialing', trial_end: end, items: { data: [{ current_period_end: end }] } }, 'evt_s1'));
  let [row] = await settings(db);
  assert.equal(row!.tier, 'pro');
  assert.equal(row!.trial_used, 1);
  const exact = new Date((end + 3 * 86400) * 1000).toISOString();
  assert.equal(row!.tier_expires_at, exact);
  await hook(app, bgCheckout({}, 'evt_c1')); // the checkout arrives second: it must not overwrite the exact expiry
  [row] = await settings(db);
  assert.equal(row!.tier_expires_at, exact);
  assert.equal(row!.trial_used, 1);
});

test('only the current subscription ending downgrades a server', async () => {
  const { app, db } = await shopWorld();
  await db.query(GUILD_TABLE);
  await hook(app, bgCheckout());
  await hook(app, subEvent('customer.subscription.deleted', { id: 'sub_old', status: 'canceled' }, 'evt_d1')); // an old one: ignored
  assert.equal((await settings(db))[0]!.tier, 'pro');
  await hook(app, subEvent('customer.subscription.deleted', { status: 'canceled' }, 'evt_d2'));
  const [row] = await settings(db);
  assert.deepEqual([row!.tier, row!.tier_expires_at], ['free', null]);
});

test('events without a valid BotGuard server id, or for this site\'s own subscriptions, change nothing', async () => {
  const { app, db } = await shopWorld();
  await db.query(GUILD_TABLE);
  for (const [i, m] of [{ product: 'botguard', guild_id: 'abc' }, { product: 'botguard', guild_id: '99999999999999999999999' }, { guild_id: GUILD }, { product: 'other', guild_id: GUILD }].entries()) {
    await hook(app, bgCheckout({ metadata: m }, `evt_x${i}`));
    await hook(app, subEvent('customer.subscription.updated', { metadata: m }, `evt_y${i}`));
  }
  assert.equal((await settings(db)).length, 0);
});

test('a replayed BotGuard webhook changes nothing the second time', async () => {
  const { app, db } = await shopWorld();
  await db.query(GUILD_TABLE);
  const body = bgCheckout();
  await hook(app, body);
  await db.query("UPDATE guild_settings SET tier = 'free'");
  await hook(app, body); // same event id: already handled
  assert.equal((await settings(db))[0]!.tier, 'free');
});
