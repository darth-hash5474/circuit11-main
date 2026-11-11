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
const db = await openDb(config);
await migrate(db);
const auth = new Auth(db, config, makeMailer(config));
await auth.ensureOperator();
const links = new Links(db);
await links.seedDefaults();

const app = createApp({ config, auth, links });
const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Prairie Web Studio is listening on port ${info.port}`);
});

const shutdown = (): void => {
  server.close(() => {
    db.close().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
