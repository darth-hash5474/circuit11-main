// The cart's server side: turns a cart into a Stripe Checkout session, and records what Stripe says happened.
//
// Prices only ever come from the catalog here, never from the browser, so a visitor can't change what something costs.
// Stripe is called over plain HTTPS (no SDK), and its webhook is checked with its signature before anything is believed.
import crypto from 'node:crypto';
import { ADDONS, SHOP_OPEN, TEMPLATES, type Addon, type Template } from '../src/data/catalog.ts';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import type { Mailer } from './mailer.ts';

export class ShopError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface CartLine {
  kind: 'template' | 'addon';
  slug: string;
}
export interface PricedLine extends CartLine {
  name: string;
  onceCents: number;
  monthlyCents: number;
}
export interface Catalog {
  open: boolean;
  templates: Pick<Template, 'slug' | 'name' | 'priceCents'>[];
  addons: Pick<Addon, 'slug' | 'name' | 'onceCents' | 'monthlyCents'>[];
}
export const realCatalog: Catalog = { open: SHOP_OPEN, templates: TEMPLATES, addons: ADDONS };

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
    if ((kind !== 'template' && kind !== 'addon') || typeof slug !== 'string') throw new ShopError('Something in your cart is not recognised.');
    if (seen.has(`${kind}:${slug}`)) continue;
    seen.add(`${kind}:${slug}`);
    const found = kind === 'template' ? catalog.templates.find((t) => t.slug === slug) : catalog.addons.find((a) => a.slug === slug);
    if (!found) throw new ShopError('Something in your cart is no longer available.');
    const once = kind === 'template' ? (found as Template).priceCents ?? 0 : (found as Addon).onceCents ?? 0;
    const monthly = kind === 'addon' ? (found as Addon).monthlyCents ?? 0 : 0;
    if (once <= 0 && monthly <= 0) throw new ShopError(`${found.name} can't be bought online yet. Ask us about it instead.`);
    lines.push({ kind, slug, name: found.name, onceCents: once, monthlyCents: monthly });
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
  const add = (name: string, cents: number, monthly: boolean): void => {
    p.set(`line_items[${i}][quantity]`, '1');
    p.set(`line_items[${i}][price_data][currency]`, 'usd');
    p.set(`line_items[${i}][price_data][unit_amount]`, String(cents));
    p.set(`line_items[${i}][price_data][product_data][name]`, name);
    if (monthly) p.set(`line_items[${i}][price_data][recurring][interval]`, 'month');
    i++;
  };
  for (const l of lines) {
    if (l.onceCents > 0) add(l.name, l.onceCents, false);
    if (l.monthlyCents > 0) add(`${l.name} (monthly)`, l.monthlyCents, true);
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
      } else if (event.type === 'checkout.session.async_payment_failed') {
        await tx.query("UPDATE orders SET status = 'failed', updated_at = $2 WHERE stripe_session_id = $1", [str(o.id), now]);
      } else if (event.type === 'charge.refunded') {
        await tx.query("UPDATE orders SET status = 'refunded', updated_at = $2 WHERE payment_intent = $1 AND $3::boolean", [str(o.payment_intent), now, o.refunded === true]);
      }
      return true;
    });
    if (notify && this.mailer && this.config.operatorEmail) {
      const n = notify as { email: string; name: string; amount: number; items: string };
      await this.mailer
        .send({
          to: this.config.operatorEmail,
          subject: `New order: $${(n.amount / 100).toFixed(2)}`,
          text: `A customer paid.\n\nCustomer: ${n.name || '(no name)'} <${n.email || 'no email'}>\nTotal today: $${(n.amount / 100).toFixed(2)}\nItems: ${n.items || '(unknown)'}\n\nOpen the Stripe dashboard for the full receipt.`,
        })
        .catch((err: unknown) => console.error('Order email failed', err)); // the order is saved either way
    }
    return { handled };
  }

  async orders(limit = 50): Promise<Record<string, unknown>[]> {
    if (!this.db) return [];
    const r = await this.db.query('SELECT id, stripe_session_id, email, name, mode, amount_cents, status, items, created_at FROM orders ORDER BY id DESC LIMIT $1', [limit]);
    return r.rows;
  }
}
