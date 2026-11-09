// Manage the one operator account from the command line (the server has no public sign-up):
//
//   npm run operator -- create you@example.com    make the account (asks for a password)
//   npm run operator -- set-password              change the password and sign everyone out
//   npm run operator -- reset-authenticator       lost phone AND recovery codes: clear the authenticator
//
// It talks to the same database as the server (DATABASE_URL), so run it where that is set.
import readline from 'node:readline';
import { Auth } from './auth.ts';
import { loadConfig } from './config.ts';
import { UserError } from './errors.ts';
import { migrate } from './migrations.ts';
import { openDb } from './open-db.ts';

/** Reads a line without echoing it (when run in a terminal). */
function ask(question: string, hidden: boolean): Promise<string> {
  process.stdout.write(question);
  const stdin = process.stdin;
  if (!hidden || !stdin.isTTY) {
    const rl = readline.createInterface({ input: stdin });
    return new Promise((resolve) =>
      rl.once('line', (line) => {
        rl.close();
        resolve(line);
      })
    );
  }
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  let value = '';
  return new Promise((resolve) => {
    const onData = (chunk: string): void => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') process.exit(130);
        value = ch === '\u007f' || ch === '\b' ? value.slice(0, -1) : value + ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function newPassword(): Promise<string> {
  const first = await ask('New password (at least 12 characters): ', true);
  const second = await ask('Type it again: ', true);
  if (first !== second) throw new UserError('Those two passwords are different. Nothing was changed.');
  return first;
}

const [command, emailArg] = process.argv.slice(2);
const config = loadConfig();
const db = await openDb(config);
let code = 0;
try {
  await migrate(db);
  const auth = new Auth(db, config);
  if (command === 'create' && emailArg) {
    await auth.createOperator(emailArg, await newPassword());
    console.log(`Operator account created for ${emailArg}. Sign in at /dashboard, then set up your authenticator.`);
  } else if (command === 'set-password') {
    await auth.setPassword(await newPassword());
    console.log('Password changed. Every session was signed out.');
  } else if (command === 'reset-authenticator') {
    const answer = await ask('This removes the authenticator and recovery codes and signs everyone out. Type RESET to continue: ', false);
    if (answer.trim() !== 'RESET') throw new UserError('Cancelled. Nothing was changed.');
    await auth.resetAuthenticator();
    console.log('Authenticator removed. Sign in and set it up again.');
  } else {
    console.log('Usage:\n  npm run operator -- create <email>\n  npm run operator -- set-password\n  npm run operator -- reset-authenticator');
    code = 2;
  }
} catch (err) {
  if (err instanceof UserError) console.error(err.message);
  else console.error(err);
  code = 1;
} finally {
  await db.close();
}
process.exit(code);
