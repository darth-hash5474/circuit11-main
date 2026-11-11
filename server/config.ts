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
//   OPERATOR_EMAIL          the one address allowed to sign in. Required in production.
//   RESEND_API_KEY          sends the sign-in codes and notices. Required in production (with RESEND_FROM).
//   RESEND_FROM             a sender address on a domain verified with Resend, e.g. "DevForge <login@devforgeict.com>"
//   KEY_TTL_DAYS            how long an access key lasts. Default 20
//   SSO_APPS                JSON for the apps you can open from the dashboard, each with its own secret (32+ chars):
//                           {"outreach":{"url":"https://devforge-outreach.fly.dev/sso","secret":"..."}}
//   STATIC_DIR              the built site. Default ./dist
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { SsoApp } from './sso.ts';

export interface Config {
  production: boolean;
  port: number;
  databaseUrl: string | undefined;
  dataKey: Buffer;
  cookieSecure: boolean;
  trustProxy: boolean;
  operatorEmail: string;
  resendKey: string;
  resendFrom: string;
  keyTtlS: number;
  ssoApps: Record<string, SsoApp>;
  staticDir: string;
  sessionTtlS: number;
  pendingSessionTtlS: number;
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

  const operatorEmail = (env.OPERATOR_EMAIL ?? '').trim().toLowerCase();
  if (production && !operatorEmail) throw new Error('OPERATOR_EMAIL is required when NODE_ENV=production.');

  const ssoApps: Record<string, SsoApp> = {};
  if (env.SSO_APPS?.trim()) {
    let parsed: Record<string, Partial<SsoApp>>;
    try {
      parsed = JSON.parse(env.SSO_APPS) as Record<string, Partial<SsoApp>>;
    } catch {
      throw new Error('SSO_APPS must be valid JSON.');
    }
    for (const [name, app] of Object.entries(parsed)) {
      const okUrl = typeof app.url === 'string' && (app.url.startsWith('https://') || (!production && app.url.startsWith('http://')));
      if (!/^[a-z0-9-]{1,30}$/.test(name) || !okUrl || typeof app.secret !== 'string' || app.secret.length < 32) {
        throw new Error(`SSO_APPS entry "${name}" needs an https url and a secret of at least 32 characters.`);
      }
      ssoApps[name] = { url: app.url as string, secret: app.secret };
    }
  }

  const keyDays = Number(env.KEY_TTL_DAYS);
  const secureDefault = production ? '1' : '0';
  return {
    production,
    port: Number(env.PORT) || 3000,
    databaseUrl,
    dataKey,
    cookieSecure: (env.COOKIE_SECURE ?? secureDefault) === '1',
    trustProxy: env.TRUST_PROXY === '1',
    operatorEmail,
    resendKey: env.RESEND_API_KEY?.trim() ?? '',
    resendFrom: env.RESEND_FROM?.trim() ?? '',
    keyTtlS: (keyDays > 0 ? keyDays : 20) * 24 * 3600,
    ssoApps,
    staticDir: path.resolve(root, env.STATIC_DIR || 'dist'),
    sessionTtlS: 12 * 3600, // after the key is entered
    pendingSessionTtlS: 30 * 60, // time to enter the key after the emailed code
  };
}
