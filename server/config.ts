// Everything the server reads from the environment, in one place.
//
//   DATABASE_URL            Postgres connection string (Neon). Required in production.
//                           Without it (development only) an embedded Postgres in .data/ is used.
//   DATA_KEY                32 random bytes, base64. Encrypts the authenticator secret in the database.
//                           Required in production:  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
//   PORT                    default 3000
//   NODE_ENV=production     turns on Secure cookies and the production checks above
//   COOKIE_SECURE=0|1       override the Secure-cookie default
//   TRUST_PROXY=1           read the client address from X-Forwarded-For (only behind a proxy you control)
//   REQUIRE_OPERATOR_MFA    default 1. 0 turns the authenticator step off (local development only)
//   MFA_WINDOW_S            how long one authenticator code unlocks a login. Default 14400 (4 hours)
//   STATIC_DIR              the built site. Default ./dist
//   CANONICAL_HOST          the real address of the site. Default devforgeict.com
//   REDIRECT_HOSTS          comma-separated old or alternate hostnames that get a 301 to CANONICAL_HOST.
//                           Default www.<CANONICAL_HOST>,prairiewebstudio.com,www.prairiewebstudio.com
//   RESEND_API_KEY          from resend.com/api-keys. Contact form emails are sent only when this and
//   RESEND_FROM             are both set. RESEND_FROM is a sender on a domain verified in Resend.
//                           Without them contact messages are still saved and shown in the dashboard.
//   CONTACT_TO              where the "new message" email goes. Default ggriffith@devforgeict.com
//
// On Fly, TRUST_PROXY=1 is required: the contact form's rate limit and the stored (hashed) address
// both come from the client address, which behind the proxy is only available with it.
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export interface Config {
  production: boolean;
  port: number;
  databaseUrl: string | undefined;
  dataKey: Buffer;
  cookieSecure: boolean;
  trustProxy: boolean;
  requireMfa: boolean;
  mfaWindowS: number;
  staticDir: string;
  canonicalHost: string;
  redirectHosts: Set<string>;
  resendApiKey: string | undefined;
  resendFrom: string | undefined;
  contactTo: string;
  scryptN: number;
  sessionTtlS: number;
}

type Env = Record<string, string | undefined>;

export function loadConfig(env: Env = process.env, root: string = process.cwd()): Config {
  const production = env.NODE_ENV === 'production';
  const databaseUrl = env.DATABASE_URL?.trim() || undefined;
  if (production && !databaseUrl) throw new Error('DATABASE_URL is required when NODE_ENV=production.');

  let dataKey: Buffer;
  if (env.DATA_KEY?.trim()) {
    dataKey = Buffer.from(env.DATA_KEY.trim(), 'base64');
    if (dataKey.length !== 32) throw new Error('DATA_KEY must be 32 bytes, base64 encoded.');
  } else if (production) {
    throw new Error('DATA_KEY is required when NODE_ENV=production.');
  } else {
    // Development convenience: a key file beside the dev database, created once.
    const keyFile = path.join(root, '.data', 'dev.key');
    if (!existsSync(keyFile)) {
      mkdirSync(path.dirname(keyFile), { recursive: true });
      writeFileSync(keyFile, randomBytes(32).toString('base64'), { mode: 0o600 });
      chmodSync(keyFile, 0o600);
    }
    dataKey = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'base64');
  }

  const canonicalHost = (env.CANONICAL_HOST?.trim() || 'devforgeict.com').toLowerCase();
  const redirectHosts = new Set(
    (env.REDIRECT_HOSTS ?? `www.${canonicalHost},prairiewebstudio.com,www.prairiewebstudio.com`)
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean)
  );
  const secureDefault = production ? '1' : '0';
  return {
    production,
    port: Number(env.PORT) || 3000,
    databaseUrl,
    dataKey,
    cookieSecure: (env.COOKIE_SECURE ?? secureDefault) === '1',
    trustProxy: env.TRUST_PROXY === '1',
    requireMfa: (env.REQUIRE_OPERATOR_MFA ?? '1') !== '0',
    mfaWindowS: env.MFA_WINDOW_S && Number(env.MFA_WINDOW_S) >= 0 ? Number(env.MFA_WINDOW_S) : 4 * 3600,
    staticDir: path.resolve(root, env.STATIC_DIR || 'dist'),
    canonicalHost,
    redirectHosts,
    resendApiKey: env.RESEND_API_KEY?.trim() || undefined,
    resendFrom: env.RESEND_FROM?.trim() || undefined,
    contactTo: env.CONTACT_TO?.trim() || 'ggriffith@devforgeict.com',
    scryptN: Number(env.SCRYPT_N) || 2 ** 15,
    sessionTtlS: 7 * 24 * 3600,
  };
}
