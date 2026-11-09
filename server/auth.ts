// The one operator account: password login, then an authenticator code to unlock the dashboard.
//
// The password gets you a session. The authenticator code unlocks the dashboard on that session
// for `mfaWindowS`, then you're asked again. A new login always starts locked.
import type { Config } from './config.ts';
import { checkPassword, hashPassword, open, randomToken, seal, sha256 } from './crypto.ts';
import type { Db } from './db.ts';
import { UserError } from './errors.ts';
import * as totp from './totp.ts';

const MAX_FAILURES = 5;
const LOCK_S = 15 * 60;
const MIN_PASSWORD = 12;
const MAX_PASSWORD = 200;
const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;

export const MFA_REQUIRED_MESSAGE = 'Enter your authenticator code to unlock the dashboard.';

export interface Session {
  operatorId: number;
  email: string;
  mfaAt: number | null;
}

export interface MfaStatus {
  enrolled: boolean;
  pending: boolean;
  recoveryCodesLeft: number;
  lockedForS: number;
}

interface MfaRow {
  secret_enc: string;
  confirmed_at: number | null;
  last_step: number;
  failures: number;
  locked_until: number;
}

const now = (): number => Date.now() / 1000;
const normalizeEmail = (email: string): string => (email ?? '').trim().toLowerCase();

export class Auth {
  // Checked on unknown emails so "no such operator" takes as long as "wrong password".
  private db: Db;
  private config: Config;
  private dummyHash: Promise<string>;

  constructor(db: Db, config: Config) {
    this.db = db;
    this.config = config;
    this.dummyHash = hashPassword('not-a-real-password', config.scryptN);
  }

  async audit(action: string, details: Record<string, unknown> = {}): Promise<void> {
    await this.db.query('INSERT INTO audit_log (action, details, created_at) VALUES ($1, $2::jsonb, $3)', [
      action,
      JSON.stringify(details),
      now(),
    ]);
  }

  // ----------------------------------------------------------------------- the account
  private checkNewPassword(email: string, password: string): void {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
      throw new UserError(`Passwords need at least ${MIN_PASSWORD} characters.`);
    }
    if (password.toLowerCase() === email || new Set(password).size < 5) {
      throw new UserError('Please choose a harder-to-guess password.');
    }
  }

  /** Only one operator exists. Used by the command line tool, never by a public route. */
  async createOperator(emailInput: string, password: string): Promise<number> {
    const email = normalizeEmail(emailInput);
    if (email.length > 254 || !EMAIL_RE.test(email)) throw new UserError('Enter a valid email address.');
    this.checkNewPassword(email, password);
    const existing = await this.db.query('SELECT 1 FROM operators LIMIT 1');
    if (existing.rowCount) throw new UserError('An operator account already exists. Use set-password to change it.');
    const hash = await hashPassword(password, this.config.scryptN);
    const { rows } = await this.db.query<{ id: number }>(
      'INSERT INTO operators (email, password_hash, created_at) VALUES ($1, $2, $3) RETURNING id',
      [email, hash, now()]
    );
    return rows[0]!.id;
  }

  /** Changes the password and signs every session out. */
  async setPassword(password: string): Promise<void> {
    const { rows } = await this.db.query<{ id: number; email: string }>('SELECT id, email FROM operators LIMIT 1');
    const operator = rows[0];
    if (!operator) throw new UserError('There is no operator account yet. Use create first.');
    this.checkNewPassword(operator.email, password);
    const hash = await hashPassword(password, this.config.scryptN);
    await this.db.transaction(async (tx) => {
      await tx.query('UPDATE operators SET password_hash = $1 WHERE id = $2', [hash, operator.id]);
      await tx.query('DELETE FROM sessions WHERE operator_id = $1', [operator.id]);
    });
    await this.audit('operator.password_changed');
  }

  /** Lost phone and recovery codes: the only way back is access to the server. Signs everyone out. */
  async resetAuthenticator(): Promise<void> {
    const { rows } = await this.db.query<{ id: number }>('SELECT id FROM operators LIMIT 1');
    if (!rows[0]) throw new UserError('There is no operator account yet. Use create first.');
    await this.db.transaction(async (tx) => {
      await tx.query('DELETE FROM mfa_recovery_codes WHERE operator_id = $1', [rows[0]!.id]);
      await tx.query('DELETE FROM mfa_secrets WHERE operator_id = $1', [rows[0]!.id]);
      await tx.query('DELETE FROM sessions WHERE operator_id = $1', [rows[0]!.id]);
    });
    await this.audit('mfa.reset_from_command_line');
  }

  async authenticate(emailInput: string, password: string): Promise<{ id: number; email: string } | null> {
    const { rows } = await this.db.query<{ id: number; email: string; password_hash: string }>(
      'SELECT id, email, password_hash FROM operators WHERE email = $1',
      [normalizeEmail(emailInput)]
    );
    const operator = rows[0];
    const ok = await checkPassword(typeof password === 'string' ? password : '', operator?.password_hash ?? (await this.dummyHash));
    return operator && ok ? { id: operator.id, email: operator.email } : null;
  }

  // ----------------------------------------------------------------------- sessions
  /** Password check, then a new session that starts locked. Returns the cookie value, or null. */
  async login(email: string, password: string): Promise<string | null> {
    const operator = await this.authenticate(email, password);
    if (!operator) return null;
    const token = randomToken();
    await this.db.query('DELETE FROM sessions WHERE expires_at < $1', [now()]);
    await this.db.query('INSERT INTO sessions (token_hash, operator_id, expires_at) VALUES ($1, $2, $3)', [
      sha256(token),
      operator.id,
      now() + this.config.sessionTtlS,
    ]);
    return token;
  }

  async sessionFor(token: string | undefined): Promise<Session | null> {
    if (!token) return null;
    const { rows } = await this.db.query<{ operator_id: number; email: string; mfa_at: number | null }>(
      'SELECT s.operator_id, o.email, s.mfa_at FROM sessions s JOIN operators o ON o.id = s.operator_id ' +
        'WHERE s.token_hash = $1 AND s.expires_at > $2',
      [sha256(token), now()]
    );
    const row = rows[0];
    return row ? { operatorId: row.operator_id, email: row.email, mfaAt: row.mfa_at } : null;
  }

  async logout(token: string | undefined): Promise<void> {
    if (token) await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  }

  /** True when this session may use the dashboard. */
  unlocked(session: Session | null): boolean {
    if (!session) return false;
    if (!this.config.requireMfa) return true;
    return session.mfaAt !== null && now() - session.mfaAt < this.config.mfaWindowS;
  }

  // ----------------------------------------------------------------------- authenticator
  async mfaStatus(operatorId: number): Promise<MfaStatus> {
    const secret = await this.db.query<MfaRow>('SELECT * FROM mfa_secrets WHERE operator_id = $1', [operatorId]);
    const row = secret.rows[0];
    const left = await this.db.query<{ n: number }>(
      'SELECT COUNT(*)::int AS n FROM mfa_recovery_codes WHERE operator_id = $1 AND used_at IS NULL',
      [operatorId]
    );
    const enrolled = row?.confirmed_at != null;
    return {
      enrolled,
      pending: Boolean(row) && !enrolled,
      recoveryCodesLeft: enrolled ? left.rows[0]!.n : 0,
      lockedForS: row ? Math.max(0, Math.floor(row.locked_until - now())) : 0,
    };
  }

  /** Step 1 of setup. The caller has re-checked the password, so a stolen session can't enroll a thief's phone. */
  async mfaBegin(operatorId: number, email: string): Promise<{ secret: string; otpauthUri: string }> {
    const secret = totp.newSecret();
    await this.db.transaction(async (tx) => {
      const row = await tx.query<MfaRow>('SELECT * FROM mfa_secrets WHERE operator_id = $1 FOR UPDATE', [operatorId]);
      if (row.rows[0]?.confirmed_at != null) throw new UserError('An authenticator is already set up on this account.');
      await tx.query('DELETE FROM mfa_secrets WHERE operator_id = $1', [operatorId]);
      await tx.query('INSERT INTO mfa_secrets (operator_id, secret_enc, created_at) VALUES ($1, $2, $3)', [
        operatorId,
        seal(secret, this.config.dataKey),
        now(),
      ]);
    });
    return { secret, otpauthUri: totp.provisioningUri(secret, email) };
  }

  /** Finishes setup with the first code from the app. Returns the recovery codes, shown once. */
  mfaConfirm(operatorId: number, token: string, code: string): Promise<string[]> {
    return this.attempt(operatorId, token, code, true);
  }

  /** Unlocks this session with an authenticator code or a recovery code. */
  async mfaVerify(operatorId: number, token: string, code: string): Promise<void> {
    await this.attempt(operatorId, token, code, false);
  }

  /**
   * Checks a code. Success unlocks the session (and, when enrolling, makes the recovery codes).
   * Wrong guesses are counted and lock the account for 15 minutes after five in a row. The counter
   * is committed before the error is raised, so a wrong guess always counts.
   */
  private async attempt(operatorId: number, token: string, code: string, enrolling: boolean): Promise<string[]> {
    const t = now();
    let problem: string | null = null;
    let recovery: string[] = [];
    let usedRecovery = false;
    await this.db.transaction(async (tx) => {
      const found = await tx.query<MfaRow>('SELECT * FROM mfa_secrets WHERE operator_id = $1 FOR UPDATE', [operatorId]);
      const row = found.rows[0];
      if (!row || (row.confirmed_at != null) === enrolling) {
        problem = enrolling ? 'Start the authenticator setup first.' : 'Set up your authenticator first.';
        return;
      }
      if (row.locked_until > t) {
        problem = `Too many wrong codes. Try again in ${Math.floor((row.locked_until - t) / 60) + 1} minutes.`;
        return;
      }
      const secret = open(row.secret_enc, this.config.dataKey);
      let step = secret ? totp.matchCode(secret, code, t * 1000, row.last_step) : null;
      if (step === null && !enrolling) {
        const digest = totp.hashRecovery(code);
        if (digest) {
          const used = await tx.query(
            'UPDATE mfa_recovery_codes SET used_at = $1 WHERE operator_id = $2 AND code_hash = $3 AND used_at IS NULL',
            [t, operatorId, digest]
          );
          usedRecovery = used.rowCount > 0;
        }
      }
      if (step === null && !usedRecovery) {
        const failures = row.failures + 1;
        const lockedUntil = failures >= MAX_FAILURES ? t + LOCK_S : 0;
        await tx.query('UPDATE mfa_secrets SET failures = $1, locked_until = $2 WHERE operator_id = $3', [
          lockedUntil ? 0 : failures,
          lockedUntil,
          operatorId,
        ]);
        problem = "That code isn't right. Check the time on your phone and try the newest code.";
        return;
      }
      step = step ?? row.last_step;
      await tx.query(
        'UPDATE mfa_secrets SET failures = 0, locked_until = 0, last_step = $1, ' +
          'confirmed_at = COALESCE(confirmed_at, $2) WHERE operator_id = $3',
        [step, t, operatorId]
      );
      if (enrolling) {
        recovery = totp.newRecoveryCodes();
        await tx.query('DELETE FROM mfa_recovery_codes WHERE operator_id = $1', [operatorId]);
        for (const r of recovery) {
          await tx.query('INSERT INTO mfa_recovery_codes (operator_id, code_hash) VALUES ($1, $2)', [
            operatorId,
            totp.hashRecovery(r),
          ]);
        }
      }
      await tx.query('UPDATE sessions SET mfa_at = $1 WHERE token_hash = $2', [t, sha256(token)]);
    });
    if (problem) {
      await this.audit(String(problem).includes("isn't right") ? 'mfa.failed' : 'mfa.refused');
      throw new UserError(problem);
    }
    await this.audit(enrolling ? 'mfa.enrolled' : usedRecovery ? 'mfa.recovery_code_used' : 'mfa.unlocked');
    return recovery;
  }
}
