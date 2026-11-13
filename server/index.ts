// Starts the site, checkout and webhook as one Node process:  npm run build && npm start
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { makeMailer } from './mailer.ts';
import { Shop } from './shop.ts';
import { migrate } from './migrations.ts';
import { openDb } from './open-db.ts';

const config = loadConfig();
let db: Awaited<ReturnType<typeof openDb>> | null = null;
let shop: Shop | undefined;

if (config.ordersEnabled) {
  // Orders: the Stripe webhook saves each paid checkout here. There is no sign-in or dashboard.
  db = await openDb(config);
  await migrate(db);
  const canEmail = Boolean(config.resendKey && config.resendFrom) || !config.production;
  shop = new Shop({ db, config, mailer: canEmail ? makeMailer(config) : null });
} else {
  // The public site, checkout and contact form do not depend on the database, so they keep running.
  console.warn('DATABASE_URL is not set: paid orders will not be recorded. Set it to turn order recording on.');
}

const app = createApp({ config, shop });
const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  console.log(`Circuit11 is listening on ${config.host}:${info.port} (orders ${config.ordersEnabled ? 'on' : 'off'})`);
});

const shutdown = (): void => {
  server.close(() => {
    (db ? db.close() : Promise.resolve()).finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
