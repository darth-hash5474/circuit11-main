// The cart's server side: turns a cart into a Stripe Checkout session, and records what Stripe says happened.
//
// Prices only ever come from the catalog here, never from the browser, so a visitor can't change what something costs.
// Stripe is called over plain HTTPS (no SDK), and its webhook is checked with its signature before anything is believed.
import crypto from 'node:crypto';
import { DEFAULT_TAX_CODE, LISTINGS, SHOP_OPEN, type Listing } from '../src/data/bots.ts';
import type { Config } from './config.ts';
import type { Db, Queryable } from './db.ts';
import type { Mailer } from './mailer.ts';

export class ShopError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface CartLine {
  kind: 'listing';
  slug: string;
}
export interface PricedLine extends CartLine {
  name: string;
  onceCents: number;
  monthlyCents: number;
  taxCode: string;
}
export interface Catalog {
  open: boolean;
  listings: Pick<Listing, 'slug' | 'name' | 'priceCents' | 'monthlyCents' | 'taxCode'>[];
}
export const realCatalog: Catalog = { open: SHOP_OPEN, listings: LISTINGS };

const MAX_LINES = 10;
const TOLERANCE_S = 300;

/** What a cart really costs, from the catalog. Throws ShopError for anything that can't be bought. */
export function priceCart(catalog: Catalog, raw: unknown): PricedLine[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new ShopError('Your cart is empty.');
  if (raw.length > MAX_LINES) throw new ShopError('That is too many items for one order.');
  const seen = new Set<string>();
  const lines: PricedLine[] = [];
  for (const item of raw) {
    const kind = (item as CartLine)?.kind;
    const slug = (item as CartLine)?.slug;
    if (kind !== 'listing' || typeof slug !== 'string') throw new ShopError('Something in your cart is not recognised.');
    if (seen.has(`${kind}:${slug}`)) continue;
    seen.add(`${kind}:${slug}`);
    const found = catalog.listings.find((l) => l.slug === slug);
    if (!found) throw new ShopError('Something in your cart is no longer available.');
    const once = found.priceCents ?? 0;
    const monthly = found.monthlyCents ?? 0;
    if (once <= 0 && monthly <= 0) throw new ShopError(`${found.name} can't be bought online yet. Ask us about it instead.`);
    lines.push({ kind, slug, name: found.name, onceCents: once, monthlyCents: monthly, taxCode: found.taxCode ?? DEFAULT_TAX_CODE });
  }
  return lines;
}

/** Stripe's checkout form body for a priced cart. A cart with a monthly item is a subscription; otherwise a one-time payment. */
export function checkoutParams(lines: PricedLine[], base: string): URLSearchParams {
  const p = new URLSearchParams();
  const subscription = lines.some((l) => l.monthlyCents > 0);
  p.set('mode', subscription ? 'subscription' : 'payment');
  p.set('success_url', `${base}/success?session_id={CHECKOUT_SESSION_ID}`);
  p.set('cancel_url', `${base}/cart`);
  p.set('billing_address_collection', 'auto');
  if (!subscription) p.set('customer_creation', 'always');
  let i = 0;
  const add = (name: string, cents: number, monthly: boolean, taxCode: string): void => {
    p.set(`line_items[${i}][quantity]`, '1');
    p.set(`line_items[${i}][price_data][currency]`, 'usd');
    p.set(`line_items[${i}][price_data][unit_amount]`, String(cents));
    p.set(`line_items[${i}][price_data][product_data][name]`, name);
    p.set(`line_items[${i}][price_data][product_data][tax_code]`, taxCode);
    if (monthly) p.set(`line_items[${i}][price_data][recurring][interval]`, 'month');
    i++;
  };
  for (const l of lines) {
    if (l.onceCents > 0) add(l.name, l.onceCents, false, l.taxCode);
    if (l.monthlyCents > 0) add(`${l.name} (monthly)`, l.monthlyCents, true, l.taxCode);
  }
  p.set('metadata[items]', lines.map((l) => `${l.kind}:${l.slug}`).join(',').slice(0, 480));
  return p;
}

/** Checks Stripe's `Stripe-Signature` header against the exact bytes received. */
export function verifySignature(rawBody: string, header: string | undefined, secret: string, nowS = Date.now() / 1000): boolean {
  if (!header || !secret) return false;
  let t = '';
  const sigs: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=');
    if (k === 't' && v) t = v;
    if (k === 'v1' && v) sigs.push(v);
  }
  if (!t || sigs.length === 0 || !Number.isFinite(Number(t)) || Math.abs(nowS - Number(t)) > TOLERANCE_S) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();
  return sigs.some((s) => {
    const got = Buffer.from(s, 'hex');
    return got.length === expected.length && crypto.timingSafeEqual(got, expected);
  });
}

interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
}
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

// ----------------------------------------------------------------------------- BotGuard subscriptions
// BotGuard (the Discord bot) creates its own Checkout sessions tagged with the Discord server id. Those server ids
// arrive here, in the signed webhook, and are the only thing that switches a server to Pro or back to Free. The bot
// owns the `guild_settings` table (it creates it on start); this server only upserts the billing columns.
const BIGINT_MAX = 9223372036854775807n;
const GRACE_S = 3 * 24 * 3600; // keep Pro a little past the period end, so a late renewal webhook never cuts a paying server off
const PROVISIONAL_S = 45 * 24 * 3600; // until the subscription event gives the real period end

/** The Discord server id from Stripe metadata, or null. Kept as a string: ids are bigger than JS numbers. */
export function guildIdOf(metadata: unknown): string | null {
  const m = (metadata ?? {}) as Record<string, unknown>;
  if (m.product !== 'botguard') return null;
  const id = str(m.guild_id);
  if (!/^\d{5,20}$/.test(id) || BigInt(id) > BIGINT_MAX) return null;
  return id;
}

const iso = (epochS: number): string => new Date(epochS * 1000).toISOString();

/** Period end in epoch seconds, from either Stripe API shape (top-level, or on the first subscription item). */
function periodEnd(sub: Record<string, unknown>): number | null {
  if (typeof sub.current_period_end === 'number') return sub.current_period_end;
  const first = ((sub.items as { data?: unknown[] } | undefined)?.data ?? [])[0] as Record<string, unknown> | undefined;
  return typeof first?.current_period_end === 'number' ? first.current_period_end : null;
}

async function botguardCheckoutDone(tx: Queryable, guildId: string, session: Record<string, unknown>, now: number): Promise<void> {
  await tx.query(
    `INSERT INTO guild_settings (guild_id, tier, tier_expires_at, stripe_customer_id, stripe_sub_id, trial_used, created_at, updated_at)
     VALUES ($1, 'pro', $2, $3, $4, $5, $6, $6)
     ON CONFLICT (guild_id) DO UPDATE SET
       tier = 'pro',
       -- the subscription event may already have set the exact period end for this subscription: keep it
       tier_expires_at = CASE WHEN guild_settings.stripe_sub_id = EXCLUDED.stripe_sub_id AND guild_settings.tier_expires_at IS NOT NULL
                              THEN guild_settings.tier_expires_at ELSE EXCLUDED.tier_expires_at END,
       stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, guild_settings.stripe_customer_id),
       stripe_sub_id = COALESCE(EXCLUDED.stripe_sub_id, guild_settings.stripe_sub_id),
       trial_used = GREATEST(guild_settings.trial_used, EXCLUDED.trial_used),
       updated_at = EXCLUDED.updated_at`,
    [guildId, iso(now + PROVISIONAL_S), str(session.customer) || null, str(session.subscription) || null, 0, iso(now)],
  );
}

async function botguardSubscriptionChanged(tx: Queryable, type: string, sub: Record<string, unknown>, now: number): Promise<void> {
  const guildId = guildIdOf(sub.metadata);
  if (!guildId) return; // not a BotGuard subscription (for example one from this site's own cart)
  const subId = str(sub.id);
  const status = str(sub.status);
  const ended = type === 'customer.subscription.deleted' || ['canceled', 'unpaid', 'incomplete_expired', 'paused'].includes(status);
  if (ended) {
    // Only the subscription the server currently has can downgrade it; an old cancelled one must not.
    await tx.query(
      `UPDATE guild_settings SET tier = 'free', tier_expires_at = NULL, updated_at = $3 WHERE guild_id = $1 AND stripe_sub_id = $2`,
      [guildId, subId, iso(now)],
    );
    return;
  }
  if (!['active', 'trialing', 'past_due'].includes(status)) return; // 'incomplete': nothing paid yet
  const end = periodEnd(sub);
  const expires = iso((end ?? now + PROVISIONAL_S) + GRACE_S);
  await tx.query(
    `INSERT INTO guild_settings (guild_id, tier, tier_expires_at, stripe_customer_id, stripe_sub_id, trial_used, created_at, updated_at)
     VALUES ($1, 'pro', $2, $3, $4, $5, $6, $6)
     ON CONFLICT (guild_id) DO UPDATE SET tier = 'pro', tier_expires_at = EXCLUDED.tier_expires_at,
       stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, guild_settings.stripe_customer_id),
       stripe_sub_id = EXCLUDED.stripe_sub_id,
       trial_used = GREATEST(guild_settings.trial_used, EXCLUDED.trial_used), updated_at = EXCLUDED.updated_at`,
    [guildId, expires, str(sub.customer) || null, subId, sub.trial_end ? 1 : 0, iso(now)],
  );
}

export class Shop {
  private db: Db | null;
  private config: Config;
  private mailer: Mailer | null;
  private fetcher: typeof fetch;
  private catalog: Catalog;

  constructor(opts: { db: Db | null; config: Config; mailer?: Mailer | null; fetcher?: typeof fetch; catalog?: Catalog }) {
    this.db = opts.db;
    this.config = opts.config;
    this.mailer = opts.mailer ?? null;
    this.fetcher = opts.fetcher ?? fetch;
    this.catalog = opts.catalog ?? realCatalog;
  }

  get checkoutOpen(): boolean {
    return this.catalog.open && Boolean(this.config.stripeSecretKey);
  }

  /** Creates a Stripe Checkout session for the cart and returns the address to send the visitor to. */
  async checkout(rawCart: unknown): Promise<{ url: string }> {
    if (!this.checkoutOpen) throw new ShopError('The shop is not open yet. Please get in touch and we will set you up.', 503);
    const lines = priceCart(this.catalog, rawCart);
    const res = await this.fetcher('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: `Bearer ${this.config.stripeSecretKey}`, 'content-type': 'application/x-www-form-urlencoded' },
      body: checkoutParams(lines, `https://${this.config.canonicalHost}`).toString(),
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as { url?: string };
    if (!res.ok || !body.url) {
      console.error('Stripe checkout session failed', res.status);
      throw new ShopError('We could not start the checkout. Please try again in a moment.', 502);
    }
    return { url: body.url };
  }

  /** Handles one verified Stripe webhook delivery. Idempotent: an event id already seen changes nothing. */
  async handleWebhook(rawBody: string, signature: string | undefined): Promise<{ handled: boolean }> {
    if (!this.db || !this.config.stripeWebhookSecret) throw new ShopError('Orders are not set up on this server yet.', 503);
    if (!verifySignature(rawBody, signature, this.config.stripeWebhookSecret)) throw new ShopError('Bad signature.', 400);
    let event: StripeEvent;
    try {
      event = JSON.parse(rawBody) as StripeEvent;
    } catch {
      throw new ShopError('Bad payload.', 400);
    }
    if (!event?.id || !event.type || !event.data?.object) throw new ShopError('Bad payload.', 400);

    let notify: { email: string; name: string; amount: number; items: string } | null = null;
    const handled = await this.db.transaction(async (tx) => {
      const fresh = await tx.query('INSERT INTO stripe_events (id, type, received_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [event.id, event.type, Date.now() / 1000]);
      if (fresh.rowCount === 0) return false; // a retry of something already handled
      const o = event.data.object;
      const now = Date.now() / 1000;
      if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
        const paid = o.payment_status === 'paid' || event.type === 'checkout.session.async_payment_succeeded';
        const details = (o.customer_details ?? {}) as Record<string, unknown>;
        const items = str((o.metadata as Record<string, unknown> | undefined)?.items).split(',').filter(Boolean);
        const amount = typeof o.amount_total === 'number' ? o.amount_total : 0;
        await tx.query(
          `INSERT INTO orders (stripe_session_id, payment_intent, email, name, mode, amount_cents, currency, status, items, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $10)
           ON CONFLICT (stripe_session_id) DO UPDATE SET status = EXCLUDED.status, updated_at = EXCLUDED.updated_at,
             payment_intent = COALESCE(EXCLUDED.payment_intent, orders.payment_intent)`,
          [str(o.id), str(o.payment_intent) || null, str(details.email), str(details.name), str(o.mode) || 'payment', amount,
           str(o.currency) || 'usd', paid ? 'paid' : 'pending', JSON.stringify(items), now],
        );
        if (paid) notify = { email: str(details.email), name: str(details.name), amount, items: items.join(', ') };
        // A trial checkout owes nothing today ('no_payment_required'): the server still gets Pro, and the order email still goes out.
        const trialStart = o.payment_status === 'no_payment_required';
        const guildId = guildIdOf(o.metadata);
        if (guildId && (paid || trialStart)) await botguardCheckoutDone(tx, guildId, o, now);
        if (guildId && trialStart && !notify) notify = { email: str(details.email), name: str(details.name), amount, items: `${items.join(', ')} (free trial started)` };
      } else if (event.type === 'checkout.session.async_payment_failed') {
        await tx.query("UPDATE orders SET status = 'failed', updated_at = $2 WHERE stripe_session_id = $1", [str(o.id), now]);
      } else if (event.type.startsWith('customer.subscription.')) {
        await botguardSubscriptionChanged(tx, event.type, o, now);
      } else if (event.type === 'charge.refunded') {
        await tx.query("UPDATE orders SET status = 'refunded', updated_at = $2 WHERE payment_intent = $1 AND $3::boolean", [str(o.payment_intent), now, o.refunded === true]);
      }
      return true;
    });
    if (notify && this.mailer && this.config.orderEmail) {
      const n = notify as { email: string; name: string; amount: number; items: string };
      await this.mailer
        .send({
          to: this.config.orderEmail,
          subject: `New order: $${(n.amount / 100).toFixed(2)}`,
          text: `A customer paid.\n\nCustomer: ${n.name || '(no name)'} <${n.email || 'no email'}>\nTotal today: $${(n.amount / 100).toFixed(2)}\nItems: ${n.items || '(unknown)'}\n\nOpen the Stripe dashboard for the full receipt.`,
        })
        .catch((err: unknown) => console.error('Order email failed', err)); // the order is saved either way
    }
    return { handled };
  }
}
