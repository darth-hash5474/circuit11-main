// The HTTP app: the operator API under /api, redirects, and the built site.
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { Auth, MFA_REQUIRED_MESSAGE } from './auth.ts';
import type { Session } from './auth.ts';
import type { Config } from './config.ts';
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
}

export function createApp({ config, auth, links }: Deps): Hono<Env> {
  const app = new Hono<Env>();
  const loginLimits = new RateLimiter(10, 900, 100); // failed logins and wrong codes, per address
  const redirects = loadRedirects(config.staticDir);

  const clientIp = (c: Context<Env>): string => {
    if (config.trustProxy) {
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
