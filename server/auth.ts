// The one operator account: an emailed one-time code, then an access key that expires every 20 days.
//
//   1. Ask for a code. It is only ever sent to OPERATOR_EMAIL, and the answer is the same for any address.
//   2. Enter the code. That starts a short session that is NOT yet unlocked.
//   3. Enter the access key. That unlocks the dashboard.
//   Keys last `keyTtlS` (20 days). You can rotate while signed in, or reset by email if the key is lost or expired.
//   Every rotation or reset signs out every other session and sends a notice to the operator address.
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { Config } from './config.ts';
import { randomToken, sha256 } from './crypto.ts';
import type { Db } from './db.ts';
import { UserError } from './errors.ts';
import type { Mailer } from './mailer.ts';

const MAX_CODE_TRIES = 5;
const CODE_TTL_S = 10 * 60;
const CODES_PER_HOUR = 5;
const MAX_KEY_FAILURES = 5;
const LOCK_S = 15 * 60;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
export const KEY_PREFIX = 'dfk_';
export const LOCKED_MESSAGE = 'Enter your access key to unlock the dashboard.';

export type KeyState = 'none' | 'expired' | 'active';

export interface Session {
  operatorId: number;
  email: string;
  emailAt: number;
  keyAt: number | null;
  keyState: KeyState;
  keyExpiresAt: number | null;
}

const now = (): number => Date.now() / 1000;
const normalizeEmail = (email: unknown): string => (typeof email === 'string' ? email : '').trim().toLowerCase();
const normalizeCode = (code: unknown): string => (typeof code === 'string' ? code : '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const equal = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export class Auth {
  private db: Db;
  private config: Config;
  private mailer: Mailer;

  constructor(db: Db, config: Config, mailer: Mailer) {
    this.db = db;
    this.config = config;
    this.mailer = mailer;
  }

  async audit(action: string, details: Record<string, unknown> = {}): Promise<void> {
    await this.db.query('INSERT INTO audit_log (action, details, created_at) VALUES ($1, $2::jsonb, $3)', [
      action,
      JSON.stringify(details),
      now(),
    ]);
  }

  private codeHash(email: string, code: string): string {
    return createHmac('sha256', this.config.dataKey).update(`login-code:${email}:${code}`).digest('hex');
  }

  /** Makes sure the one operator row exists and matches OPERATOR_EMAIL. Run at startup. */
  async ensureOperator(): Promise<void> {
    const email = this.config.operatorEmail;
    if (!email) return;
    const found = await this.db.query<{ id: number; email: string }>('SELECT id, email FROM operators ORDER BY id LIMIT 1');
    const row = found.rows[0];
    if (!row) {
      await this.db.query('INSERT INTO operators (email, created_at) VALUES ($1, $2)', [email, now()]);
    } else if (row.email !== email) {
      await this.db.transaction(async (tx) => {
        await tx.query('UPDATE operators SET email = $1 WHERE id = $2', [email, row.id]);
        await tx.query('DELETE FROM sessions WHERE operator_id = $1', [row.id]);
        await tx.query('DELETE FROM operator_keys WHERE operator_id = $1', [row.id]);
      });
      await this.audit('operator.email_changed');
    }
  }

  // ----------------------------------------------------------------------- step 1: the emailed code
  /** Sends a code if (and only if) this is the operator's address. The caller shows the same message either way. */
  async requestCode(emailInput: unknown): Promise<void> {
    const email = normalizeEmail(emailInput);
    if (!this.config.operatorEmail || !equal(email, this.config.operatorEmail)) return;
    const t = now();
    await this.db.query('DELETE FROM login_codes WHERE expires_at < $1', [t - 3600]);
    const recent = await this.db.query<{ n: number }>(
      'SELECT COUNT(*)::int AS n FROM login_codes WHERE email = $1 AND created_at > $2',
      [email, t - 3600]
    );
    if (recent.rows[0]!.n >= CODES_PER_HOUR) return;
    const code = Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
    await this.db.transaction(async (tx) => {
      await tx.query('UPDATE login_codes SET used_at = $1 WHERE email = $2 AND used_at IS NULL', [t, email]); // only the newest works
      await tx.query('INSERT INTO login_codes (email, code_hash, expires_at, created_at) VALUES ($1, $2, $3, $4)', [
        email,
        this.codeHash(email, code),
        t + CODE_TTL_S,
        t,
      ]);
    });
    await this.audit('login.code_sent');
    await this.mailer.send({
      to: email,
      subject: 'Your Circuit11 sign-in code',
      text: `Your sign-in code is ${code}\n\nIt works once and expires in 10 minutes. After entering it you'll be asked for your access key.\n\nIf you didn't ask for this, ignore this email.`,
    });
  }

  /** Checks the emailed code and starts a session that still needs the key. Returns the cookie value. */
  async verifyCode(emailInput: unknown, codeInput: unknown): Promise<string> {
    const fail = (): never => {
      throw new UserError("That code isn't right or has expired. Ask for a new one.", 401);
    };
    const email = normalizeEmail(emailInput);
    const code = normalizeCode(codeInput);
    const t = now();
    let ok = false;
    const isOperator = Boolean(this.config.operatorEmail) && equal(email, this.config.operatorEmail);
    await this.db.transaction(async (tx) => {
      const found = await tx.query<{ id: number; code_hash: string; attempts: number }>(
        'SELECT id, code_hash, attempts FROM login_codes WHERE email = $1 AND used_at IS NULL AND expires_at > $2 ' +
          'ORDER BY id DESC LIMIT 1 FOR UPDATE',
        [email, t]
      );
      const row = found.rows[0];
      const match = equal(this.codeHash(email, code), row?.code_hash ?? '0'.repeat(64));
      if (!row || !isOperator) return;
      if (row.attempts >= MAX_CODE_TRIES) return;
      if (match) {
        await tx.query('UPDATE login_codes SET used_at = $1 WHERE id = $2', [t, row.id]);
        ok = true;
      } else {
        await tx.query('UPDATE login_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);
      }
    });
    if (!ok) {
      await this.audit('login.code_failed');
      return fail();
    }
    const operator = await this.db.query<{ id: number }>('SELECT id FROM operators WHERE email = $1', [email]);
    if (!operator.rows[0]) return fail();
    const token = randomToken();
    await this.db.query('DELETE FROM sessions WHERE expires_at < $1', [t]);
    await this.db.query('INSERT INTO sessions (token_hash, operator_id, expires_at, email_at) VALUES ($1, $2, $3, $4)', [
      sha256(token),
      operator.rows[0].id,
      t + this.config.pendingSessionTtlS,
      t,
    ]);
    await this.audit('login.email_verified');
    return token;
  }

  // ----------------------------------------------------------------------- sessions
  async sessionFor(token: string | undefined): Promise<Session | null> {
    if (!token) return null;
    const { rows } = await this.db.query<{
      operator_id: number;
      email: string;
      email_at: number;
      key_at: number | null;
      key_expires_at: number | null;
    }>(
      'SELECT s.operator_id, o.email, s.email_at, s.key_at, k.expires_at AS key_expires_at FROM sessions s ' +
        'JOIN operators o ON o.id = s.operator_id LEFT JOIN operator_keys k ON k.operator_id = s.operator_id ' +
        'WHERE s.token_hash = $1 AND s.expires_at > $2',
      [sha256(token), now()]
    );
    const row = rows[0];
    if (!row) return null;
    const keyState: KeyState = row.key_expires_at == null ? 'none' : row.key_expires_at > now() ? 'active' : 'expired';
    return {
      operatorId: row.operator_id,
      email: row.email,
      emailAt: row.email_at,
      keyAt: row.key_at,
      keyState,
      keyExpiresAt: row.key_expires_at,
    };
  }

  async logout(token: string | undefined): Promise<void> {
    if (token) await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  }

  /** Signs every session out. For the command line, if you ever think a session was stolen. */
  async revokeAll(): Promise<void> {
    await this.db.query('DELETE FROM sessions');
    await this.audit('sessions.revoked_from_command_line');
  }

  /** True when this session has entered a key that is still valid. */
  unlocked(session: Session | null): boolean {
    return Boolean(session && session.keyAt !== null && session.keyState === 'active');
  }

  // ----------------------------------------------------------------------- step 3: the key
  async verifyKey(session: Session, token: string, keyInput: unknown): Promise<void> {
    if (session.keyState !== 'active') {
      throw new UserError(
        session.keyState === 'expired'
          ? 'Your key has expired. Reset it with your email to get a new one.'
          : "You don't have a key yet. Create one with your email.",
        403
      );
    }
    const t = now();
    const given = typeof keyInput === 'string' ? keyInput.trim() : '';
    let problem: string | null = null;
    await this.db.transaction(async (tx) => {
      const op = await tx.query<{ key_failures: number; key_locked_until: number }>(
        'SELECT key_failures, key_locked_until FROM operators WHERE id = $1 FOR UPDATE',
        [session.operatorId]
      );
      const lock = op.rows[0]!;
      if (lock.key_locked_until > t) {
        problem = `Too many wrong keys. Try again in ${Math.floor((lock.key_locked_until - t) / 60) + 1} minutes.`;
        return;
      }
      const stored = await tx.query<{ key_hash: string }>('SELECT key_hash FROM operator_keys WHERE operator_id = $1', [
        session.operatorId,
      ]);
      if (stored.rows[0] && equal(sha256(given), stored.rows[0].key_hash)) {
        await tx.query('UPDATE operators SET key_failures = 0, key_locked_until = 0 WHERE id = $1', [session.operatorId]);
        await tx.query('UPDATE sessions SET key_at = $1, expires_at = $2 WHERE token_hash = $3', [
          t,
          t + this.config.sessionTtlS,
          sha256(token),
        ]);
        return;
      }
      const failures = lock.key_failures + 1;
      const lockedUntil = failures >= MAX_KEY_FAILURES ? t + LOCK_S : 0;
      await tx.query('UPDATE operators SET key_failures = $1, key_locked_until = $2 WHERE id = $3', [
        lockedUntil ? 0 : failures,
        lockedUntil,
        session.operatorId,
      ]);
      problem = "That key isn't right.";
    });
    if (problem) {
      await this.audit(String(problem).startsWith('Too many') ? 'key.refused' : 'key.failed');
      throw new UserError(problem, 401);
    }
    await this.audit('key.unlocked');
  }

  /**
   * Makes a new key. `rotate` needs a session that already entered the current key. `reset` needs only the emailed
   * code, for a lost or expired key. Both sign every other session out and email a notice. The key is returned once.
   */
  async issueKey(session: Session, token: string, mode: 'rotate' | 'reset'): Promise<{ key: string; expiresAt: number }> {
    if (mode === 'rotate' && !this.unlocked(session)) throw new UserError(LOCKED_MESSAGE, 403);
    const t = now();
    const key = KEY_PREFIX + randomToken(24);
    const expiresAt = t + this.config.keyTtlS;
    await this.db.transaction(async (tx) => {
      await tx.query(
        'INSERT INTO operator_keys (operator_id, key_hash, created_at, expires_at) VALUES ($1, $2, $3, $4) ' +
          'ON CONFLICT (operator_id) DO UPDATE SET key_hash = EXCLUDED.key_hash, created_at = EXCLUDED.created_at, expires_at = EXCLUDED.expires_at',
        [session.operatorId, sha256(key), t, expiresAt]
      );
      await tx.query('UPDATE operators SET key_failures = 0, key_locked_until = 0 WHERE id = $1', [session.operatorId]);
      await tx.query('DELETE FROM sessions WHERE operator_id = $1 AND token_hash <> $2', [session.operatorId, sha256(token)]);
      await tx.query('UPDATE sessions SET key_at = $1, expires_at = $2 WHERE token_hash = $3', [
        t,
        t + this.config.sessionTtlS,
        sha256(token),
      ]);
    });
    await this.audit(mode === 'rotate' ? 'key.rotated' : 'key.reset');
    await this.mailer
      .send({
        to: session.email,
        subject: mode === 'rotate' ? 'Your Circuit11 access key was rotated' : 'Your Circuit11 access key was reset',
        text:
          `Your access key was ${mode === 'rotate' ? 'rotated' : 'reset'} just now, and every other session was signed out.\n` +
          `The new key expires in ${Math.round(this.config.keyTtlS / 86400)} days.\n\n` +
          `If that wasn't you, treat your email account as compromised, secure it, then reset the key again.`,
      })
      .catch((err) => console.error('could not send the key notice', err));
    return { key, expiresAt };
  }
}
