// Emergency tools for the one operator account. Sign-in itself is by emailed code + access key, so there is no
// password to set. Run where DATABASE_URL (and OPERATOR_EMAIL) are set:
//
//   npm run operator -- status            who can sign in, and when the access key expires
//   npm run operator -- revoke-sessions   sign everyone out now (if you think a session was stolen)
//   npm run operator -- revoke-key        delete the access key; the next sign-in must reset it by email
import { Auth } from './auth.ts';
import { loadConfig } from './config.ts';
import { ConsoleMailer } from './mailer.ts';
import { migrate } from './migrations.ts';
import { openDb } from './open-db.ts';

const [command] = process.argv.slice(2);
const config = loadConfig();
const db = await openDb(config);
let code = 0;
try {
  await migrate(db);
  const auth = new Auth(db, config, new ConsoleMailer());
  await auth.ensureOperator();
  if (command === 'status') {
    const op = await db.query<{ email: string }>('SELECT email FROM operators LIMIT 1');
    const key = await db.query<{ expires_at: number }>('SELECT expires_at FROM operator_keys LIMIT 1');
    const sessions = await db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM sessions WHERE expires_at > $1', [Date.now() / 1000]);
    console.log(`Operator: ${op.rows[0]?.email ?? '(none: set OPERATOR_EMAIL)'}`);
    console.log(key.rows[0] ? `Key expires: ${new Date(key.rows[0].expires_at * 1000).toISOString()}` : 'Key: none yet');
    console.log(`Live sessions: ${sessions.rows[0]!.n}`);
  } else if (command === 'revoke-sessions') {
    await auth.revokeAll();
    console.log('Every session was signed out.');
  } else if (command === 'revoke-key') {
    await db.transaction(async (tx) => {
      await tx.query('DELETE FROM operator_keys');
      await tx.query('DELETE FROM sessions');
    });
    await auth.audit('key.revoked_from_command_line');
    console.log('The key was deleted and every session signed out. Sign in by email to create a new key.');
  } else {
    console.log('Usage:\n  npm run operator -- status\n  npm run operator -- revoke-sessions\n  npm run operator -- revoke-key');
    code = 2;
  }
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await db.close();
}
process.exit(code);
