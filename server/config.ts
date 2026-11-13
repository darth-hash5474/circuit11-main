// Everything the server reads from the environment, in one place.
//
//   DATABASE_URL            Postgres connection string (Neon). Required in production.
//                           Without it (development only) an embedded Postgres in .data/ is used.
//   DATA_KEY                32 random bytes, base64. Encrypts the authenticator secret in the database.
//                           Required in production:  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
//   PORT                    default 3000
//   NODE_ENV=production     turns on Secure cookies and the production checks above
//   COOKIE_SECURE=0|1       override the Secure-cookie default
//   TRUST_PROXY=1           read the client address from the proxy (only behind a proxy you control)
//   CLIENT_IP_HEADER        with TRUST_PROXY=1: the one header your host sets to the real client address (Render: see render.yaml).
//                           Unset = the Fly behaviour (fly-client-ip, then X-Forwarded-For).
//   OPERATOR_EMAIL          the one address allowed to sign in. Required in production.
//   RESEND_API_KEY          sends the sign-in codes and notices. Required in production (with RESEND_FROM).
//   RESEND_FROM             a sender address on a domain verified with Resend, e.g. "Circuit11 <login@circuit11.com>"
//   KEY_TTL_DAYS            how long an access key lasts. Default 20
//   SSO_APPS                JSON for the apps you can open from the dashboard, each with its own secret (32+ chars):
//                           {"outreach":{"url":"https://devforge-outreach.fly.dev/sso","secret":"..."}}
//   STATIC_DIR              the built site. Default ./dist
//   STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET   the shop's checkout and the webhook signature check (both optional until the shop opens)
//   TOOLS_HOST / RECEPTIONIST_URL / OUTREACH_URL   the tools.circuit11.com host and where each tool runs (private Fly addresses)
//   CANONICAL_HOST / REDIRECT_HOSTS   other hostnames 301 to the canonical one (default circuit11.com)
//   CONTACT_TO              where contact-form messages are delivered
//   HOST                    address to listen on. Default 0.0.0.0 in production, 127.0.0.1 otherwise
//   In production, if DATABASE_URL, DATA_KEY, OPERATOR_EMAIL, RESEND_API_KEY or RESEND_FROM is missing, the dashboard
//   is switched off (and says so in the log) but the site and contact form keep running.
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
  /** Lower-case name of the header that carries the real client address, or '' for the legacy Fly behaviour. */
  clientIpHeader: string;
  operatorEmail: string;
  resendKey: string;
  resendFrom: string;
  keyTtlS: number;
  ssoApps: Record<string, SsoApp>;
  ssoWarnings: string[];
  staticDir: string;
  host: string;
  canonicalHost: string;
  redirectHosts: string[];
  /** tools.circuit11.com: the host that serves the add-on tools, and where each tool (by its path name) really runs. */
  toolsHost: string;
  tools: Record<string, string>;
  /** Stripe: the key that creates checkout sessions, and the secret that proves a webhook really came from Stripe. */
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  contactTo: string | undefined;
  /** False when production is missing what the dashboard needs. The site and contact form still run. */
  dashboardEnabled: boolean;
  dashboardMissing: string[];
  sessionTtlS: number;
  pendingSessionTtlS: number;
}

type Env = Record<string, string | undefined>;

export function loadConfig(env: Env = process.env, root: string = process.cwd()): Config {
  const production = env.NODE_ENV === 'production';
  const databaseUrl = env.DATABASE_URL?.trim() || undefined;

  let dataKey: Buffer;
  if (env.DATA_KEY?.trim()) {
    dataKey = Buffer.from(env.DATA_KEY.trim(), 'base64');
    if (dataKey.length !== 32) throw new Error('DATA_KEY must be 32 bytes, base64 encoded.');
  } else if (production) {
    dataKey = Buffer.alloc(32); // unused: the dashboard is switched off below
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
  const dashboardMissing = production
    ? [
        ['DATABASE_URL', databaseUrl],
        ['DATA_KEY', env.DATA_KEY?.trim()],
        ['OPERATOR_EMAIL', operatorEmail],
        ['RESEND_API_KEY', env.RESEND_API_KEY?.trim()],
        ['RESEND_FROM', env.RESEND_FROM?.trim()],
      ]
        .filter(([, value]) => !value)
        .map(([name]) => name as string)
    : [];

  // A bad SSO_APPS setting must never stop the site from starting: skip what is wrong and say so in the log.
  const ssoApps: Record<string, SsoApp> = {};
  const ssoWarnings: string[] = [];
  if (env.SSO_APPS?.trim()) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(env.SSO_APPS);
    } catch {
      ssoWarnings.push('SSO_APPS is not valid JSON, so no apps can be opened from the dashboard. Set it again with the quotes intact.');
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [name, entry] of Object.entries(parsed as Record<string, Partial<SsoApp> | null>)) {
        const app = entry ?? {};
        const okUrl = typeof app.url === 'string' && (app.url.startsWith('https://') || (!production && app.url.startsWith('http://')));
        if (!/^[a-z0-9-]{1,30}$/.test(name) || !okUrl || typeof app.secret !== 'string' || app.secret.length < 32) {
          ssoWarnings.push(`SSO_APPS entry "${name}" was skipped: it needs an https url and a secret of at least 32 characters.`);
          continue;
        }
        ssoApps[name] = { url: app.url as string, secret: app.secret };
      }
    } else if (parsed !== null) {
      ssoWarnings.push('SSO_APPS must be a JSON object of apps, so it was ignored.');
    }
  }

  const canonicalHost = (env.CANONICAL_HOST || 'circuit11.com').trim().toLowerCase();
  const keyDays = Number(env.KEY_TTL_DAYS);
  const secureDefault = production ? '1' : '0';
  return {
    production,
    port: Number(env.PORT) || 3000,
    databaseUrl,
    dataKey,
    cookieSecure: (env.COOKIE_SECURE ?? secureDefault) === '1',
    trustProxy: env.TRUST_PROXY === '1',
    clientIpHeader: (env.CLIENT_IP_HEADER ?? '').trim().toLowerCase(),
    operatorEmail,
    resendKey: env.RESEND_API_KEY?.trim() ?? '',
    resendFrom: env.RESEND_FROM?.trim() ?? '',
    keyTtlS: (keyDays > 0 ? keyDays : 20) * 24 * 3600,
    ssoApps,
    ssoWarnings,
    staticDir: path.resolve(root, env.STATIC_DIR || 'dist'),
    host: env.HOST?.trim() || (production ? '0.0.0.0' : '127.0.0.1'),
    canonicalHost,
    redirectHosts: (env.REDIRECT_HOSTS || `www.${canonicalHost},devforgeict.com,www.devforgeict.com,prairiewebstudio.com,www.prairiewebstudio.com`)
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
    toolsHost: (env.TOOLS_HOST || 'tools.circuit11.com').trim().toLowerCase(),
    tools: {
      receptionist: (env.RECEPTIONIST_URL || 'http://deskflyai.internal:8080').trim().replace(/\/+$/, ''),
      outreach: (env.OUTREACH_URL || 'http://devforge-outreach.internal:8080').trim().replace(/\/+$/, ''),
    },
    stripeSecretKey: env.STRIPE_SECRET_KEY?.trim() ?? '',
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET?.trim() ?? '',
    contactTo: env.CONTACT_TO?.trim() || undefined,
    dashboardEnabled: dashboardMissing.length === 0,
    dashboardMissing,
    sessionTtlS: 12 * 3600, // after the key is entered
    pendingSessionTtlS: 30 * 60, // time to enter the key after the emailed code
  };
}
