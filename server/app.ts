// The HTTP app: the operator API under /api, redirects, and the built site.
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { compress } from 'hono/compress';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { Auth, MFA_REQUIRED_MESSAGE } from './auth.ts';
import type { Session } from './auth.ts';
import type { Config } from './config.ts';
import { cleanContact } from './contact.ts';
import type { Contacts } from './contact.ts';
import { UserError } from './errors.ts';
import { Links } from './links.ts';
import { RateLimiter } from './ratelimit.ts';
import { loadRedirects } from './redirects.ts';
import { serveNotFound, serveStatic } from './static.ts';

export const SESSION_COOKIE = 'ps_session';
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'prairie-dashboard';

type Env = { Variables: { session: Session | null; token: string | undefined } };

export interface Deps {
  config: Config;
  auth: Auth;
  links: Links;
  contacts: Contacts;
}

export function createApp({ config, auth, links, contacts }: Deps): Hono<Env> {
  const app = new Hono<Env>();
  const loginLimits = new RateLimiter(10, 900, 100); // failed logins and wrong codes, per address
  const contactLimits = new RateLimiter(5, 600, 20); // contact form posts (every one counts), per address
  const redirects = loadRedirects(config.staticDir);

  const clientIp = (c: Context<Env>): string => {
    if (config.trustProxy) {
      // Fly sets this one itself. X-Forwarded-For can start with whatever the visitor sent, so it comes second.
      const fly = c.req.header('fly-client-ip')?.trim();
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
  app.use('*', async (c, next) => {
    await next();
    c.header('x-content-type-options', 'nosniff');
    c.header('x-frame-options', 'DENY');
    c.header('referrer-policy', 'strict-origin-when-cross-origin');
    c.header('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (config.production) c.header('strict-transport-security', 'max-age=31536000; includeSubDomains');
  });

  // Old and alternate hostnames go to the real address, keeping the path and query.
  app.use('*', async (c, next) => {
    const url = new URL(c.req.url);
    if (config.redirectHosts.has(url.hostname.toLowerCase())) {
      return c.redirect(`https://${config.canonicalHost}${url.pathname}${url.search}`, 301);
    }
    await next();
  });
  app.use('*', compress());
  app.get('/healthz', (c) => {
    c.header('cache-control', 'no-store');
    return c.text('ok');
  });

  // ----------------------------------------------------------------------- the API
  app.use('/api/*', bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'That request is too large.' }, 413) }));
  app.use('/api/*', async (c, next) => {
    c.header('cache-control', 'no-store');
    // Changing requests must carry a header a cross-site form or image can't send. The public contact form is
    // the one exception: it has no session to protect, and its limits and honeypot are what guard it.
    const isContactForm = c.req.method === 'POST' && c.req.path === '/api/contact';
    if (!isContactForm && !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header(CSRF_HEADER) !== CSRF_VALUE) {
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
  const needUnlocked = (c: Context<Env>): Session => {
    const { session } = needSession(c);
    if (!auth.unlocked(session)) throw new UserError(MFA_REQUIRED_MESSAGE, 403);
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

  app.post('/api/auth/login', async (c) => {
    const body = await readJson(c);
    const token = await guarded(c, async () => {
      const made = await auth.login(text(body.email, 254), text(body.password));
      if (!made) throw new UserError("That email and password don't match.", 401);
      return made;
    });
    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: config.cookieSecure,
      path: '/',
      maxAge: config.sessionTtlS,
    });
    return c.json({ ok: true });
  });

  app.post('/api/auth/logout', async (c) => {
    await auth.logout(c.get('token'));
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

  app.get('/api/auth/me', async (c) => {
    const session = c.get('session');
    if (!session) return c.json({ authenticated: false });
    return c.json({
      authenticated: true,
      email: session.email,
      unlocked: auth.unlocked(session),
      mfa: { ...(await auth.mfaStatus(session.operatorId)), required: config.requireMfa },
    });
  });

  app.post('/api/auth/mfa/begin', async (c) => {
    const { session } = needSession(c);
    const body = await readJson(c);
    return c.json(
      await guarded(c, async () => {
        if (!(await auth.authenticate(session.email, text(body.password)))) {
          throw new UserError("That password isn't right.");
        }
        const made = await auth.mfaBegin(session.operatorId, session.email);
        return { secret: made.secret, otpauthUri: made.otpauthUri };
      })
    );
  });

  app.post('/api/auth/mfa/confirm', async (c) => {
    const { session, token } = needSession(c);
    const body = await readJson(c);
    const recoveryCodes = await guarded(c, () => auth.mfaConfirm(session.operatorId, token, text(body.code, 20)));
    return c.json({ recoveryCodes, unlocked: true });
  });

  app.post('/api/auth/mfa/verify', async (c) => {
    const { session, token } = needSession(c);
    const body = await readJson(c);
    await guarded(c, () => auth.mfaVerify(session.operatorId, token, text(body.code, 20)));
    return c.json({ unlocked: true });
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

  // ----------------------------------------------------------------------- the contact form
  app.post('/api/contact', async (c) => {
    // Every post counts toward the limit, valid or not, so probing for what gets through costs tries too.
    const ip = clientIp(c);
    if (!contactLimits.allow(ip)) {
      throw new UserError('Too many messages from your connection. Please try again later, or email us directly.', 429);
    }
    const body = await readJson(c);
    // Real visitors never fill this in. Bots get the same answer as everyone, and nothing is stored.
    if (typeof body._gotcha === 'string' && body._gotcha.trim() !== '') return c.json({ ok: true });
    await contacts.submit(cleanContact(body), ip, c.req.header('user-agent') ?? '');
    return c.json({ ok: true });
  });

  // ----------------------------------------------------------------------- the messages
  const submissionId = (c: Context<Env>): number => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id < 1) throw new UserError('That message was not found.', 404);
    return id;
  };
  const whole = (raw: string | undefined, fallback: number, min: number, max: number): number => {
    const n = Number(raw);
    return raw !== undefined && raw !== '' && Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  app.get('/api/contact-submissions', async (c) => {
    needUnlocked(c);
    const limit = whole(c.req.query('limit'), 25, 1, 100);
    const offset = whole(c.req.query('offset'), 0, 0, 1_000_000);
    return c.json({ ...(await contacts.list(limit, offset)), limit, offset });
  });

  app.patch('/api/contact-submissions/:id', async (c) => {
    needUnlocked(c);
    const id = submissionId(c);
    const { read } = await readJson(c);
    if (typeof read !== 'boolean') throw new UserError('Say whether the message is read or unread.');
    const submission = await contacts.setRead(id, read);
    if (!submission) throw new UserError('That message was not found.', 404);
    return c.json(submission);
  });

  app.delete('/api/contact-submissions/:id', async (c) => {
    needUnlocked(c);
    const id = submissionId(c);
    if (!(await contacts.remove(id))) throw new UserError('That message was not found.', 404);
    await auth.audit('contact.deleted', { id });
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
