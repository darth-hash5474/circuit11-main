// Production server for Fly.io. Does what Cloudflare Pages used to do:
//   - serves the prerendered site in dist/ with clean URLs (/faq -> faq/index.html)
//   - applies the rules in dist/_redirects (first match wins, like Pages)
//   - runs the contact form handler (functions/api/contact.ts) at /api/contact
//   - forwards old/alternate hostnames to the canonical domain
//   - serves dist/404.html for anything else
// No dependencies; bundled to dist-server/server.mjs by `npm run build:server`.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { onRequestOptions, onRequestPost } from '../functions/api/contact';

const PORT = Number(process.env.PORT || 8080);
const DIST = path.resolve(process.env.DIST_DIR || 'dist');
const CANONICAL_HOST = process.env.CANONICAL_HOST || 'devforgeict.com';
// Hostnames that should 301 to the canonical domain (same path).
const REDIRECT_HOSTS = new Set(
  (process.env.REDIRECT_HOSTS || `www.${CANONICAL_HOST},prairiewebstudio.com,www.prairiewebstudio.com`)
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt', '.svg']);

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// --- _redirects -----------------------------------------------------------
type Rule = { from: string; to: string; status: number };
function loadRedirects(): Rule[] {
  let text = '';
  try {
    text = readFileSync(path.join(DIST, '_redirects'), 'utf8');
  } catch {
    return [];
  }
  const rules: Rule[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [from, to, status] = line.split(/\s+/);
    if (!from || !to) continue;
    // Pages uses the first matching rule, so ignore later duplicates.
    if (rules.some((r) => r.from === from)) continue;
    rules.push({ from, to, status: Number(status) || 302 });
  }
  return rules;
}
const REDIRECTS = loadRedirects();

// --- static files ---------------------------------------------------------
type Cached = { body: Buffer; gz?: Buffer; type: string; ext: string };
const cache = new Map<string, Cached | null>();

function readFile(file: string): Cached | null {
  if (cache.has(file)) return cache.get(file)!;
  let entry: Cached | null = null;
  try {
    if (statSync(file).isFile()) {
      const ext = path.extname(file).toLowerCase();
      const body = readFileSync(file);
      entry = {
        body,
        ext,
        type: TYPES[ext] || 'application/octet-stream',
        gz: COMPRESSIBLE.has(ext) && body.length > 1024 ? gzipSync(body) : undefined,
      };
    }
  } catch {
    entry = null;
  }
  cache.set(file, entry);
  return entry;
}

// Map a URL path to a file in dist/, the way Pages does.
function resolveStatic(urlPath: string): Cached | null {
  const clean = path.posix.normalize(urlPath);
  if (clean.includes('\0') || clean.split('/').includes('..')) return null;
  // Config files like _redirects are never served (Pages hid them too).
  if (clean.split('/').some((part) => part.startsWith('_'))) return null;
  const base = path.join(DIST, clean);
  if (!base.startsWith(DIST)) return null;
  if (clean.endsWith('/')) return readFile(path.join(base, 'index.html'));
  return readFile(base) || readFile(path.join(base, 'index.html')) || readFile(`${base}.html`);
}

function cacheControl(urlPath: string, ext: string): string {
  if (ext === '.html') return 'no-cache';
  // Vite's hashed bundles never change; everything else gets a day.
  if (/\/assets\/.+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(urlPath)) return 'public, max-age=31536000, immutable';
  return 'public, max-age=86400';
}

function send(req: IncomingMessage, res: ServerResponse, status: number, file: Cached, urlPath: string) {
  const useGzip = !!file.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  const body = useGzip ? file.gz! : file.body;
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': file.type,
    'Content-Length': body.length,
    'Cache-Control': cacheControl(urlPath, file.ext),
    Vary: 'Accept-Encoding',
    ...(useGzip ? { 'Content-Encoding': 'gzip' } : {}),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function redirect(res: ServerResponse, status: number, location: string) {
  res.writeHead(status, { ...SECURITY_HEADERS, Location: location, 'Content-Length': 0 });
  res.end();
}

// --- /api/contact -----------------------------------------------------------
async function readBody(req: IncomingMessage, limit = 64 * 1024): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new Error('too large');
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function handleContact(req: IncomingMessage, res: ServerResponse) {
  let response: Response;
  if (req.method === 'OPTIONS') {
    response = await onRequestOptions();
  } else if (req.method === 'POST') {
    let body: Buffer;
    try {
      body = await readBody(req);
    } catch {
      res.writeHead(413, SECURITY_HEADERS).end();
      return;
    }
    const request = new Request(`https://${CANONICAL_HOST}/api/contact`, {
      method: 'POST',
      headers: { 'content-type': String(req.headers['content-type'] || '') },
      body: new Uint8Array(body),
    });
    const env = {
      RESEND_API_KEY: process.env.RESEND_API_KEY || '',
      RESEND_FROM: process.env.RESEND_FROM || '',
      CONTACT_TO: process.env.CONTACT_TO,
    };
    response = await onRequestPost({ request, env });
  } else {
    res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'POST, OPTIONS' }).end();
    return;
  }
  const headers: Record<string, string> = { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' };
  response.headers.forEach((v, k) => (headers[k] = v));
  const buf = Buffer.from(await response.arrayBuffer());
  res.writeHead(response.status, headers);
  res.end(buf);
}

// --- router ---------------------------------------------------------------
const server = createServer(async (req, res) => {
  try {
    const host = String(req.headers.host || '').split(':')[0].toLowerCase();
    const url = new URL(req.url || '/', 'http://localhost');

    if (REDIRECT_HOSTS.has(host)) {
      return redirect(res, 301, `https://${CANONICAL_HOST}${url.pathname}${url.search}`);
    }

    if (url.pathname === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('ok');
      return;
    }

    if (url.pathname === '/api/contact') return await handleContact(req, res);

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'GET, HEAD' }).end();
      return;
    }

    const rule = REDIRECTS.find((r) => r.from === url.pathname || `${r.from}/` === url.pathname);
    if (rule) return redirect(res, rule.status, rule.to);

    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      pathname = '/';
    }
    const file = resolveStatic(pathname);
    if (file) return send(req, res, 200, file, pathname);

    const notFound = readFile(path.join(DIST, '404.html'));
    if (notFound) return send(req, res, 404, notFound, '/404.html');
    res.writeHead(404, SECURITY_HEADERS).end('Not found');
  } catch (err) {
    console.error('Request failed', err);
    if (!res.headersSent) res.writeHead(500, SECURITY_HEADERS);
    res.end();
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Serving ${DIST} on :${PORT} (${REDIRECTS.length} redirect rules)`);
});
