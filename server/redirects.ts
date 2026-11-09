// Reads public/_redirects (copied into dist/ by the build) so the redirects that used to run on
// Cloudflare Pages keep working: the /demo/* links, the Stripe payment links, and the old .html URLs.
//
// Supported: one rule per line, "from to [status]", exact paths only. The first match wins (as on
// Cloudflare, which is why the repeated /payment line is harmless). Status defaults to 301.
import { readFileSync } from 'node:fs';
import path from 'node:path';

export interface Redirect {
  to: string;
  status: 301 | 302 | 303 | 307 | 308;
}

const STATUSES = new Set([301, 302, 303, 307, 308]);

export function parseRedirects(text: string): Map<string, Redirect> {
  const rules = new Map<string, Redirect>();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [from, to, code] = line.split(/\s+/);
    if (!from || !to || !from.startsWith('/') || from.includes('*') || rules.has(from)) continue;
    const status = code ? Number(code) : 301;
    if (!STATUSES.has(status)) continue;
    rules.set(from, { to, status: status as Redirect['status'] });
  }
  return rules;
}

export function loadRedirects(staticDir: string): Map<string, Redirect> {
  try {
    return parseRedirects(readFileSync(path.join(staticDir, '_redirects'), 'utf8'));
  } catch {
    return new Map();
  }
}
