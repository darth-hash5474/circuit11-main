// Serves the built site (dist/): /faq -> faq/index.html, long caching for hashed build files, and
// the prerendered 404 page for anything that doesn't exist.
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

// Vite names built files like assets/index-AbC123xY.js; those never change, so they cache forever.
const HASHED = /^\/assets\/.+-[A-Za-z0-9_-]{8}\.(js|css)$/;

async function fileAt(candidate: string): Promise<string | null> {
  try {
    return (await stat(candidate)).isFile() ? candidate : null;
  } catch {
    return null;
  }
}

/** Maps a URL path to a file inside `root`, or null. Never leaves `root`. */
export async function resolveFile(root: string, urlPath: string): Promise<string | null> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  // Config files like _redirects are never served.
  if (decoded.split('/').some((part) => part.startsWith('_'))) return null;
  const base = path.resolve(root);
  const target = path.resolve(base, '.' + path.posix.normalize('/' + decoded));
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return (await fileAt(target)) ?? (await fileAt(path.join(target, 'index.html')));
}

export async function serveFile(file: string, urlPath: string, method: string, status = 200): Promise<Response> {
  const ext = path.extname(file).toLowerCase();
  const headers: Record<string, string> = {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control':
      ext === '.html' ? 'no-cache' : HASHED.test(urlPath) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  };
  const body = await readFile(file);
  headers['content-length'] = String(body.length);
  return new Response(method === 'HEAD' ? null : body, { status, headers });
}

export async function serveStatic(root: string, urlPath: string, method: string): Promise<Response | null> {
  if (method !== 'GET' && method !== 'HEAD') return null;
  const file = await resolveFile(root, urlPath);
  return file ? serveFile(file, urlPath, method) : null;
}

export async function serveNotFound(root: string, method: string): Promise<Response> {
  const page = await fileAt(path.join(root, '404.html'));
  if (page) return serveFile(page, '/404.html', method, 404);
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
