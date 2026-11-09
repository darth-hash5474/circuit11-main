// Starts the site and the operator API as one Node process:  npm run build && npm start
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { Auth } from './auth.ts';
import { loadConfig } from './config.ts';
import { Contacts, resendMailer } from './contact.ts';
import { Links } from './links.ts';
import { migrate } from './migrations.ts';
import { openDb } from './open-db.ts';

const config = loadConfig();
const db = await openDb(config);
await migrate(db);
const auth = new Auth(db, config);
const links = new Links(db);
await links.seedDefaults();
const mailer = resendMailer({ apiKey: config.resendApiKey, from: config.resendFrom, to: config.contactTo });
if (!mailer) console.warn('RESEND_API_KEY and RESEND_FROM are not both set, so contact messages are saved but not emailed.');
const contacts = new Contacts(db, config.dataKey, mailer);

const app = createApp({ config, auth, links, contacts });
const server = serve({ fetch: app.fetch, port: config.port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Prairie Web Studio is listening on port ${info.port}`);
});

const shutdown = (): void => {
  server.close(() => {
    // Let any contact notification emails that are still being sent finish first.
    contacts.idle().finally(() => db.close().finally(() => process.exit(0)));
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
