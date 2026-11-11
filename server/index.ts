// Starts the site and the operator API as one Node process:  npm run build && npm start
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { Auth } from './auth.ts';
import { loadConfig } from './config.ts';
import { Links } from './links.ts';
import { makeMailer } from './mailer.ts';
import { migrate } from './migrations.ts';
import { openDb } from './open-db.ts';

const config = loadConfig();
let db: Awaited<ReturnType<typeof openDb>> | null = null;
let auth: Auth | null = null;
let links: Links | null = null;
for (const warning of config.ssoWarnings) console.error(warning);

if (config.dashboardEnabled) {
  db = await openDb(config);
  await migrate(db);
  auth = new Auth(db, config, makeMailer(config));
  await auth.ensureOperator();
  links = new Links(db);
  await links.seedDefaults();
} else {
  // The public site and the contact form do not depend on any of this, so they keep running.
  console.warn(`Dashboard is OFF. Set these to turn it on: ${config.dashboardMissing.join(', ')}`);
}

const app = createApp({ config, auth, links });
const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  console.log(`DevForge ICT is listening on ${config.host}:${info.port} (dashboard ${config.dashboardEnabled ? 'on' : 'off'})`);
});

const shutdown = (): void => {
  server.close(() => {
    (db ? db.close() : Promise.resolve()).finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
