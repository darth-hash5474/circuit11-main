// tools.circuit11.com/<tool>: forwards each tool's path to the app that runs it, over Fly's private network.
// The tools know they are mounted under /<tool> (BASE_PATH), so the prefix is removed here and they add it back to every
// link they write. Cookies, redirects and the Host header pass through unchanged, so each tool's own sign-in works as is.
import type { Context, MiddlewareHandler } from 'hono';
import type { Config } from './config.ts';

const HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-authorization', 'te', 'trailer']);
const MAX_BODY = 512 * 1024;
const TIMEOUT_MS = 120_000; // a lead search can take a minute or two

export function toolsProxy(config: Config, clientIp: (c: Context) => string): MiddlewareHandler {
  return async (c, next) => {
    const host = (c.req.header('host') ?? '').split(':')[0]!.toLowerCase();
    if (host !== config.toolsHost) return next();

    const url = new URL(c.req.url);
    const [, name = '', ...parts] = url.pathname.split('/');
    const upstream = config.tools[name];
    if (!upstream) {
      if (url.pathname === '/') return c.redirect(`https://${config.canonicalHost}/addons`, 302);
      return c.text('Not found', 404);
    }
    if (parts.length === 0) return c.redirect(`/${name}/${url.search}`, 301);

    const length = Number(c.req.header('content-length') ?? 0);
    if (length > MAX_BODY) return c.text('That request is too large.', 413);

    const headers = new Headers();
    for (const [k, v] of c.req.raw.headers) {
      if (!HOP.has(k.toLowerCase()) && !['host', 'content-length', 'accept-encoding'].includes(k.toLowerCase())) headers.set(k, v);
    }
    headers.set('host', config.toolsHost);
    headers.set('x-forwarded-for', clientIp(c));
    headers.set('x-forwarded-proto', 'https');
    headers.set('accept-encoding', 'identity');

    const hasBody = !['GET', 'HEAD'].includes(c.req.method);
    let res: Response;
    try {
      res = await fetch(upstream + '/' + parts.join('/') + url.search, {
        method: c.req.method,
        headers,
        body: hasBody ? await c.req.arrayBuffer() : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return c.text('That tool is not answering right now. Please try again in a minute.', 502);
    }
    const out = new Headers(res.headers);
    for (const h of ['content-encoding', 'content-length', 'transfer-encoding', 'connection']) out.delete(h);
    return new Response(res.status === 204 || res.status === 304 ? null : res.body, { status: res.status, headers: out });
  };
}
