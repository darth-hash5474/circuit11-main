// Everything the server reads from the environment, in one place.
//
//   DATABASE_URL            Postgres connection string (Neon). Required in production.
//                           Without it (development only) an embedded Postgres in .data/ is used.
//   PORT                    default 3000
//   NODE_ENV=production     turns on the production defaults
//   TRUST_PROXY=1           read the client address from the proxy (only behind a proxy you control)
//   CLIENT_IP_HEADER        with TRUST_PROXY=1: the one header your host sets to the real client address (Render: cf-connecting-ip, see render.yaml).
//                           Unset = the connection's own address; forwarded headers are never trusted.
//   ORDER_EMAIL             where new-order notices go (OPERATOR_EMAIL is still read if this is unset)
//   RESEND_API_KEY          sends the order notices. Optional: without it orders are still saved, just not emailed.
//   RESEND_FROM             a sender address on a domain verified with Resend, e.g. "Circuit11 <hello@circuit11.com>"
//   STATIC_DIR              the built site. Default ./dist
//   STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET   the shop's checkout and the webhook signature check (both optional until the shop opens)
//   TOOLS_HOST / RECEPTIONIST_URL / OUTREACH_URL   the tools.circuit11.com host and where each tool runs (only used if DNS sends tools.circuit11.com here; it doesn't today)
//   CANONICAL_HOST / REDIRECT_HOSTS   other hostnames 301 to the canonical one (default circuit11.com)
//   CONTACT_TO              where contact-form messages are delivered
//   HOST                    address to listen on. Default 0.0.0.0 in production, 127.0.0.1 otherwise
//   There is no sign-in or admin dashboard. Without DATABASE_URL in production, orders are not recorded (checkout and the
//   site still work, and the log says so).
import path from 'node:path';

export interface Config {
  production: boolean;
  port: number;
  databaseUrl: string | undefined;
  trustProxy: boolean;
  /** Lower-case name of the header that carries the real client address, or '' to use the connection address. */
  clientIpHeader: string;
  /** Where new-order notices go. Empty = no notice. */
  orderEmail: string;
  resendKey: string;
  resendFrom: string;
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
  /** True when orders can be saved (a database is configured). Checkout and the site run either way. */
  ordersEnabled: boolean;
}

type Env = Record<string, string | undefined>;

export function loadConfig(env: Env = process.env, root: string = process.cwd()): Config {
  const production = env.NODE_ENV === 'production';
  const databaseUrl = env.DATABASE_URL?.trim() || undefined;

  const orderEmail = (env.ORDER_EMAIL ?? env.OPERATOR_EMAIL ?? '').trim().toLowerCase();

  const canonicalHost = (env.CANONICAL_HOST || 'circuit11.com').trim().toLowerCase();
  return {
    production,
    port: Number(env.PORT) || 3000,
    databaseUrl,
    trustProxy: env.TRUST_PROXY === '1',
    clientIpHeader: (env.CLIENT_IP_HEADER ?? '').trim().toLowerCase(),
    orderEmail,
    resendKey: env.RESEND_API_KEY?.trim() ?? '',
    resendFrom: env.RESEND_FROM?.trim() ?? '',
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
    ordersEnabled: !production || Boolean(databaseUrl),
  };
}
