// Signed, short-lived "bridge" tokens. After you are fully signed in here, one click hands a token to another
// app (the outreach tool, later Circuit11 AI). The app checks the signature, the audience and the expiry, and accepts
// each token only once, then starts its own session. Each app has its own secret, so one leaked secret opens one app.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export interface SsoApp {
  url: string;
  secret: string;
}

export const TOKEN_TTL_S = 60;
export const APP_SESSION_MAX_S = 8 * 3600;

const b64u = (buf: Buffer | string): string => Buffer.from(buf).toString('base64url');
const mac = (secret: string, body: string): Buffer => createHmac('sha256', secret).update(`devforge-sso-v1.${body}`).digest();

export function signSsoToken(app: string, sub: string, secret: string, keyExpiresAt: number, nowS = Date.now() / 1000): string {
  const payload = {
    iss: 'circuit11.com',
    aud: app,
    sub,
    iat: Math.floor(nowS),
    exp: Math.floor(nowS) + TOKEN_TTL_S,
    jti: randomBytes(16).toString('base64url'),
    // How long the other app may keep its own session: 8 hours, and never past the day the key expires.
    sx: Math.floor(Math.min(nowS + APP_SESSION_MAX_S, keyExpiresAt)),
  };
  const body = b64u(JSON.stringify(payload));
  return `${body}.${b64u(mac(secret, body))}`;
}

/** Used by tests, and a reference for what the receiving app must do. Returns the payload or null. */
export function verifySsoToken(token: string, app: string, secret: string, nowS = Date.now() / 1000): Record<string, unknown> | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const want = mac(secret, body);
  const got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (p.aud !== app || typeof p.exp !== 'number' || p.exp < nowS) return null;
    return p;
  } catch {
    return null;
  }
}
