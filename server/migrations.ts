// Schema, applied in order at startup. Each migration runs once, inside a transaction, under an
// advisory lock so two instances starting together can't both run it. Add new ones to the END.
// Times are epoch seconds in double precision, which both engines return as plain numbers.
import type { Db } from './db.ts';

const MIGRATIONS: { version: number; statements: string[] }[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE operators (
         id serial PRIMARY KEY,
         email text UNIQUE NOT NULL,
         password_hash text NOT NULL,
         created_at double precision NOT NULL
       )`,
      `CREATE TABLE sessions (
         token_hash text PRIMARY KEY,
         operator_id integer NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
         expires_at double precision NOT NULL,
         mfa_at double precision
       )`,
      `CREATE TABLE mfa_secrets (
         operator_id integer PRIMARY KEY REFERENCES operators(id) ON DELETE CASCADE,
         secret_enc text NOT NULL,
         confirmed_at double precision,
         last_step double precision NOT NULL DEFAULT 0,
         failures integer NOT NULL DEFAULT 0,
         locked_until double precision NOT NULL DEFAULT 0,
         created_at double precision NOT NULL
       )`,
      `CREATE TABLE mfa_recovery_codes (
         operator_id integer NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
         code_hash text NOT NULL,
         used_at double precision,
         PRIMARY KEY (operator_id, code_hash)
       )`,
      `CREATE TABLE links (
         id serial PRIMARY KEY,
         label text NOT NULL,
         url text NOT NULL,
         note text NOT NULL DEFAULT '',
         position integer NOT NULL,
         created_at double precision NOT NULL,
         updated_at double precision NOT NULL
       )`,
      `CREATE TABLE settings (key text PRIMARY KEY, value text NOT NULL)`,
      `CREATE TABLE audit_log (
         id serial PRIMARY KEY,
         action text NOT NULL,
         details jsonb NOT NULL DEFAULT '{}'::jsonb,
         created_at double precision NOT NULL
       )`,
    ],
  },
  {
    // Passwords and authenticator codes are replaced by an emailed one-time code plus a rotating access key.
    version: 2,
    statements: [
      'DELETE FROM sessions',
      'DROP TABLE mfa_recovery_codes',
      'DROP TABLE mfa_secrets',
      'ALTER TABLE operators ALTER COLUMN password_hash DROP NOT NULL',
      'UPDATE operators SET password_hash = NULL',
      'ALTER TABLE operators ADD COLUMN key_failures integer NOT NULL DEFAULT 0',
      'ALTER TABLE operators ADD COLUMN key_locked_until double precision NOT NULL DEFAULT 0',
      'ALTER TABLE sessions DROP COLUMN mfa_at',
      'ALTER TABLE sessions ADD COLUMN email_at double precision NOT NULL DEFAULT 0',
      'ALTER TABLE sessions ADD COLUMN key_at double precision',
      `CREATE TABLE login_codes (
         id serial PRIMARY KEY,
         email text NOT NULL,
         code_hash text NOT NULL,
         attempts integer NOT NULL DEFAULT 0,
         expires_at double precision NOT NULL,
         used_at double precision,
         created_at double precision NOT NULL
       )`,
      `CREATE TABLE operator_keys (
         operator_id integer PRIMARY KEY REFERENCES operators(id) ON DELETE CASCADE,
         key_hash text NOT NULL,
         created_at double precision NOT NULL,
         expires_at double precision NOT NULL
       )`,
    ],
  },
  {
    // The shop: one row per Stripe Checkout, and the ids of Stripe events already handled (so a retry changes nothing).
    version: 3,
    statements: [
      `CREATE TABLE orders (
         id serial PRIMARY KEY,
         stripe_session_id text UNIQUE NOT NULL,
         payment_intent text,
         email text NOT NULL DEFAULT '',
         name text NOT NULL DEFAULT '',
         mode text NOT NULL,
         amount_cents integer NOT NULL DEFAULT 0,
         currency text NOT NULL DEFAULT 'usd',
         status text NOT NULL,
         items jsonb NOT NULL DEFAULT '[]'::jsonb,
         created_at double precision NOT NULL,
         updated_at double precision NOT NULL
       )`,
      'CREATE INDEX orders_payment_intent ON orders (payment_intent)',
      `CREATE TABLE stripe_events (
         id text PRIMARY KEY,
         type text NOT NULL,
         received_at double precision NOT NULL
       )`,
    ],
  },
];

export async function migrate(db: Db): Promise<void> {
  await db.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY, applied_at double precision NOT NULL)'
  );
  for (const m of MIGRATIONS) {
    await db.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock(727274)');
      const done = await tx.query('SELECT 1 FROM schema_migrations WHERE version = $1', [m.version]);
      if (done.rowCount) return;
      for (const sql of m.statements) await tx.query(sql);
      await tx.query('INSERT INTO schema_migrations (version, applied_at) VALUES ($1, $2)', [
        m.version,
        Date.now() / 1000,
      ]);
    });
  }
}
