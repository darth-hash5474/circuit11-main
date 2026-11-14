// tools.circuit11.com/<tool>: forwards each tool's path to the app that runs it, over a private network address.
// The tools know they are mounted under /<tool> (BASE_PATH), so the prefix is removed here and they add it back to every
// link they write. Cookies, redirects and the Host header pass through unchanged, so each tool's own sign-in works as is.
import http from 'node:http';
import https from 'node:https';
import type { Context, MiddlewareHandler } from 'hono';
import type { Config } from './config.ts';

const HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-authorization', 'te', 'trailer']);
const MAX_BODY = 512 * 1024;
const TIMEOUT_MS = 120_000; // a lead search can take a minute or two

export type Forward = (target: URL, init: { method: string; headers: Headers; body?: ArrayBuffer }) => Promise<Response>;

/** Sends the request with node:http, because fetch() ignores a custom Host header and the tools check the Host they are given. */
export const httpForward: Forward = (target, init) =>
  new Promise((resolve, reject) => {
    const lib = target.protocol === 'https:' ? https : http;
    const req = lib.request(target, { method: init.method, headers: Object.fromEntries(init.headers), timeout: TIMEOUT_MS }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        const headers = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
          else if (v !== undefined) headers.set(k, v);
        }
        const status = res.statusCode ?? 502;
        resolve(new Response([204, 304].includes(status) ? null : new Uint8Array(Buffer.concat(chunks)), { status, headers }));
      });
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    if (init.body) req.write(Buffer.from(init.body));
    req.end();
  });

export function toolsProxy(config: Config, clientIp: (c: Context) => string, forward: Forward = httpForward): MiddlewareHandler {
  return async (c, next) => {
    const host = (c.req.header('host') ?? '').split(':')[0]!.toLowerCase();
    if (host !== config.toolsHost) return next();

    const url = new URL(c.req.url);
    const [, name = '', ...parts] = url.pathname.split('/');
    const upstream = config.tools[name];
    if (!upstream) {
      if (url.pathname === '/') return c.redirect(`https://${config.canonicalHost}/bots`, 302);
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
    headers.delete('connection');

    const hasBody = !['GET', 'HEAD'].includes(c.req.method);
    let res: Response;
    try {
      res = await forward(new URL(upstream + '/' + parts.join('/') + url.search), {
        method: c.req.method,
        headers,
        body: hasBody ? await c.req.arrayBuffer() : undefined,
      });
    } catch {
      return c.text('That tool is not answering right now. Please try again in a minute.', 502);
    }
    const out = new Headers(res.headers);
    for (const h of ['content-encoding', 'content-length', 'transfer-encoding', 'connection']) out.delete(h);
    return new Response(res.status === 204 || res.status === 304 ? null : res.body, { status: res.status, headers: out });
  };
}
