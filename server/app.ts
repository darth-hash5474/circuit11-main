// The HTTP app: the operator API under /api, redirects, and the built site.
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { compress } from 'hono/compress';
import { onRequestPost } from '../functions/api/contact.ts';
import { toolsProxy, type Forward } from './tools.ts';
import { Shop, ShopError } from './shop.ts';
import type { Config } from './config.ts';
import { UserError } from './errors.ts';
import { RateLimiter } from './ratelimit.ts';
import { loadRedirects } from './redirects.ts';
import { serveNotFound, serveStatic } from './static.ts';

export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'prairie-dashboard';

type Env = { Variables: Record<string, never> };

export interface Deps {
  config: Config;
  /** How requests reach the tools. Tests replace it. */
  toolsForward?: Forward;
  /** The cart's checkout and Stripe webhook. Without one, checkout still works but orders are not recorded. */
  shop?: Shop;
}

export function createApp({ config, toolsForward, shop: maybeShop }: Deps): Hono<Env> {
  const app = new Hono<Env>();
  const contactLimits = new RateLimiter(5, 3600, 30); // contact form sends, per address
  const contactGlobal = new RateLimiter(60, 3600, 300); // all contact sends together: caps Resend spend and confirmation-email abuse
  const redirects = loadRedirects(config.staticDir);
  const shop = maybeShop ?? new Shop({ db: null, config });
  const checkoutLimits = new RateLimiter(20, 3600, 30); // checkout attempts, per address

  const clientIp = (c: Context<Env>): string => {
    if (config.trustProxy && config.clientIpHeader) {
      // Only the one header the host overwrites on every request. Anything else (X-Forwarded-For) a visitor can forge.
      const named = c.req.header(config.clientIpHeader)?.split(',')[0]?.trim();
      if (named) return named;
    } else if (config.trustProxy) {
      const fly = c.req.header('fly-client-ip'); // set by Fly's proxy, so it can't be spoofed like X-Forwarded-For
      if (fly) return fly;
      const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
      if (forwarded) return forwarded;
    }
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  };

  const readJson = async (c: Context<Env>): Promise<Record<string, unknown>> => {
    try {
      const value: unknown = await c.req.json();
      if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
    } catch {
      // fall through
    }
    throw new UserError('That request was not understood.');
  };

  app.onError((err, c) => {
    if (err instanceof UserError) return c.json({ error: err.message }, err.status as 400);
    console.error(err);
    return c.json({ error: 'Something went wrong. Please try again.' }, 500);
  });

  // ----------------------------------------------------------------------- every response
  app.use('*', compress());
  app.use('*', async (c, next) => {
    await next();
    c.header('x-content-type-options', 'nosniff');
    c.header('x-frame-options', 'DENY');
    // A safe subset of CSP: it blocks framing, plugins and <base> tag tricks without risking the site's own scripts.
    c.header('content-security-policy', "base-uri 'self'; object-src 'none'; frame-ancestors 'none'");
    c.header('referrer-policy', 'strict-origin-when-cross-origin');
    c.header('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (config.production) c.header('strict-transport-security', 'max-age=31536000; includeSubDomains');
  });

  // ----------------------------------------------------------------------- hostnames and health
  app.use('*', async (c, next) => {
    const host = (c.req.header('host') ?? '').split(':')[0]!.toLowerCase();
    if (config.redirectHosts.includes(host)) {
      const url = new URL(c.req.url);
      return c.redirect(`https://${config.canonicalHost}${url.pathname}${url.search}`, 301);
    }
    await next();
  });
  app.use('*', toolsProxy(config, clientIp, toolsForward));
  app.get('/healthz', (c) => c.text('ok', 200, { 'cache-control': 'no-store' }));

  // ----------------------------------------------------------------------- the contact form
  // Registered before the /api middleware below: it is a public form, so it takes no sign-in and no dashboard header.
  app.post('/api/contact', bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'That request is too large.' }, 413) }), async (c) => {
    if (!contactLimits.allow(clientIp(c)) || !contactGlobal.allow('all')) return c.json({ error: 'Too many messages. Please try again later.' }, 429);
    const res = await onRequestPost({
      request: c.req.raw,
      env: { RESEND_API_KEY: config.resendKey, RESEND_FROM: config.resendFrom, CONTACT_TO: config.contactTo },
    });
    res.headers.set('cache-control', 'no-store');
    return res;
  });
  app.all('/api/contact', (c) => c.json({ error: 'Use POST.' }, 405, { allow: 'POST' }));

  // The shop. Both routes are public and sit before the dashboard gate below: a customer is not signed in, and Stripe sends
  // no dashboard header. The webhook is believed only after its signature checks out against the exact bytes Stripe sent.
  const shopReply = async (c: Context<Env>, run: () => Promise<unknown>): Promise<Response> => {
    try {
      return c.json((await run()) as object, 200, { 'cache-control': 'no-store' });
    } catch (err) {
      if (err instanceof ShopError) return c.json({ error: err.message }, err.status as 400, { 'cache-control': 'no-store' });
      throw err;
    }
  };
  app.post('/api/checkout', bodyLimit({ maxSize: 8 * 1024, onError: (c) => c.json({ error: 'That request is too large.' }, 413) }), async (c) => {
    if (c.req.header(CSRF_HEADER) !== CSRF_VALUE) return c.json({ error: 'That request was blocked.' }, 403);
    if (!checkoutLimits.allow(clientIp(c))) return c.json({ error: 'Too many tries. Please wait a while and try again.' }, 429);
    const body = await readJson(c);
    return shopReply(c, () => shop.checkout(body.items));
  });
  app.post('/api/stripe/webhook', bodyLimit({ maxSize: 1024 * 1024, onError: (c) => c.json({ error: 'Too large.' }, 413) }), async (c) => {
    const raw = await c.req.text();
    return shopReply(c, async () => ({ received: true, ...(await shop.handleWebhook(raw, c.req.header('stripe-signature'))) }));
  });

  // There is no sign-in, admin or dashboard API on this server: every other /api path is unknown.
  app.use('/api/*', async (c, next) => {
    c.header('cache-control', 'no-store');
    await next();
  });

  app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));

  // ----------------------------------------------------------------------- the site
  app.all('*', async (c) => {
    const pathname = new URL(c.req.url).pathname;
    const rule = redirects.get(pathname);
    if (rule) return c.redirect(rule.to, rule.status);
    return (await serveStatic(config.staticDir, pathname, c.req.method)) ?? serveNotFound(config.staticDir, c.req.method);
  });

  return app;
}
