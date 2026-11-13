// The HTTP app: the operator API under /api, redirects, and the built site.
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { compress } from 'hono/compress';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { onRequestPost } from '../functions/api/contact.ts';
import { Auth, LOCKED_MESSAGE } from './auth.ts';
import { toolsProxy, type Forward } from './tools.ts';
import { Shop, ShopError } from './shop.ts';
import type { Session } from './auth.ts';
import type { Config } from './config.ts';
import { UserError } from './errors.ts';
import { Links } from './links.ts';
import { RateLimiter } from './ratelimit.ts';
import { loadRedirects } from './redirects.ts';
import { signSsoToken } from './sso.ts';
import { serveNotFound, serveStatic } from './static.ts';

export const SESSION_COOKIE = 'ps_session';
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'prairie-dashboard';

type Env = { Variables: { session: Session | null; token: string | undefined } };

export interface Deps {
  config: Config;
  /** Null when the dashboard is switched off (see config.dashboardMissing). The site and contact form still work. */
  auth: Auth | null;
  links: Links | null;
  /** How requests reach the tools. Tests replace it. */
  toolsForward?: Forward;
  /** The cart's checkout and Stripe webhook. Without one, checkout still works but orders are not recorded. */
  shop?: Shop;
}

export function createApp({ config, auth: maybeAuth, links: maybeLinks, toolsForward, shop: maybeShop }: Deps): Hono<Env> {
  // When these are null, the gate on /api/* below answers 503 before anything uses them.
  const auth = maybeAuth as Auth;
  const links = maybeLinks as Links;
  const app = new Hono<Env>();
  const contactLimits = new RateLimiter(5, 3600, 30); // contact form sends, per address
  const contactGlobal = new RateLimiter(60, 3600, 300); // all contact sends together: caps Resend spend and confirmation-email abuse
  const loginLimits = new RateLimiter(10, 900, 100); // wrong codes and wrong keys, per address
  const codeLimits = new RateLimiter(5, 900, 30); // code requests, per address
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
  const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.slice(0, max) : '');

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

  // The dashboard needs a database and email; without them it says so, and nothing else is affected.
  app.use('/api/*', async (c, next) => {
    if (!maybeAuth || !maybeLinks) return c.json({ error: 'The dashboard is not set up on this server yet.' }, 503);
    await next();
  });

  // ----------------------------------------------------------------------- the API
  app.use('/api/*', bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'That request is too large.' }, 413) }));
  app.use('/api/*', async (c, next) => {
    c.header('cache-control', 'no-store');
    // Changing requests must carry a header a cross-site form or image can't send.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header(CSRF_HEADER) !== CSRF_VALUE) {
      return c.json({ error: 'That request was blocked.' }, 403);
    }
    const token = getCookie(c, SESSION_COOKIE);
    c.set('token', token);
    c.set('session', await auth.sessionFor(token));
    await next();
  });

  const needSession = (c: Context<Env>): { session: Session; token: string } => {
    const session = c.get('session');
    const token = c.get('token');
    if (!session || !token) throw new UserError('Please sign in first.', 401);
    return { session, token };
  };
  app.get('/api/orders', async (c) => {
    needUnlocked(c);
    return c.json({ orders: await shop.orders() });
  });
  const needUnlocked = (c: Context<Env>): Session => {
    const { session } = needSession(c);
    if (!auth.unlocked(session)) throw new UserError(LOCKED_MESSAGE, 403);
    return session;
  };
  /** Wrong guesses from one address are counted together, so guessing codes can't dodge the lockout. */
  const guarded = async <T>(c: Context<Env>, action: () => Promise<T>): Promise<T> => {
    const ip = clientIp(c);
    if (loginLimits.blocked(ip)) throw new UserError('Too many tries. Please wait 15 minutes and try again.', 429);
    try {
      return await action();
    } catch (err) {
      if (err instanceof UserError) loginLimits.allow(ip);
      throw err;
    }
  };

  const startCookie = (c: Context<Env>, token: string): void => {
    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: config.cookieSecure,
      path: '/',
      maxAge: config.sessionTtlS,
    });
  };

  // Step 1. The same answer whether or not the address is the operator's, so it can't be used to probe.
  app.post('/api/auth/email', async (c) => {
    const body = await readJson(c);
    if (!codeLimits.allow(clientIp(c))) throw new UserError('Too many requests. Please wait 15 minutes and try again.', 429);
    // Not awaited: the reply takes the same time for any address.
    void auth.requestCode(text(body.email, 254)).catch((err) => console.error('could not send a sign-in code', err));
    return c.json({ ok: true, message: 'If that address can sign in, a code is on its way.' });
  });

  // Step 2. The emailed code starts a session that is still locked.
  app.post('/api/auth/email/verify', async (c) => {
    const body = await readJson(c);
    const token = await guarded(c, () => auth.verifyCode(text(body.email, 254), text(body.code, 20)));
    startCookie(c, token);
    return c.json({ ok: true });
  });

  // Step 3. The access key unlocks the dashboard.
  app.post('/api/auth/key', async (c) => {
    const { session, token } = needSession(c);
    const body = await readJson(c);
    await guarded(c, () => auth.verifyKey(session, token, text(body.key, 100)));
    return c.json({ unlocked: true });
  });

  // Rotate while signed in with the current key.
  app.post('/api/auth/key/rotate', async (c) => {
    const { session, token } = needSession(c);
    return c.json(await auth.issueKey(session, token, 'rotate'));
  });

  // Lost or expired key: the emailed code from step 2 is the proof, so nothing else is needed.
  app.post('/api/auth/key/reset', async (c) => {
    const { session, token } = needSession(c);
    return c.json(await auth.issueKey(session, token, 'reset'));
  });

  app.post('/api/auth/logout', async (c) => {
    await auth.logout(c.get('token'));
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

  app.get('/api/auth/me', async (c) => {
    const session = c.get('session');
    if (!session) return c.json({ authenticated: false });
    const left = session.keyExpiresAt === null ? null : Math.floor((session.keyExpiresAt - Date.now() / 1000) / 86400);
    return c.json({
      authenticated: true,
      email: session.email,
      unlocked: auth.unlocked(session),
      key: { state: session.keyState, expiresAt: session.keyExpiresAt, daysLeft: left },
      apps: auth.unlocked(session) ? Object.keys(config.ssoApps) : [],
    });
  });

  // Hands a short-lived signed token to another app, so one sign-in here opens it (see sso.ts).
  app.post('/api/sso/:app', async (c) => {
    const session = needUnlocked(c);
    const name = c.req.param('app') ?? '';
    const target = Object.hasOwn(config.ssoApps, name) ? config.ssoApps[name] : undefined;
    if (!target) throw new UserError('That app is not connected.', 404);
    const token = signSsoToken(name, session.email, target.secret, session.keyExpiresAt ?? 0);
    await auth.audit('sso.issued', { app: name });
    return c.json({ url: `${target.url}?token=${encodeURIComponent(token)}` });
  });

  // ----------------------------------------------------------------------- the links
  const linkId = (c: Context<Env>): number => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id < 1) throw new UserError('That link was not found.', 404);
    return id;
  };

  app.get('/api/links', async (c) => {
    needUnlocked(c);
    return c.json({ links: await links.list() });
  });

  app.post('/api/links', async (c) => {
    needUnlocked(c);
    const link = await links.add(await readJson(c));
    await auth.audit('link.created', { id: link.id, label: link.label });
    return c.json(link, 201);
  });

  app.put('/api/links/:id', async (c) => {
    needUnlocked(c);
    const link = await links.update(linkId(c), await readJson(c));
    if (!link) throw new UserError('That link was not found.', 404);
    await auth.audit('link.updated', { id: link.id, label: link.label });
    return c.json(link);
  });

  app.delete('/api/links/:id', async (c) => {
    needUnlocked(c);
    const id = linkId(c);
    if (!(await links.remove(id))) throw new UserError('That link was not found.', 404);
    await auth.audit('link.deleted', { id });
    return c.json({ ok: true });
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
