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
    // Messages sent through the public contact form. The address is stored only as a keyed hash.
    version: 2,
    statements: [
      `CREATE TABLE contact_submissions (
         id serial PRIMARY KEY,
         name text NOT NULL,
         email text NOT NULL,
         business text NOT NULL DEFAULT '',
         phone text NOT NULL DEFAULT '',
         address text NOT NULL DEFAULT '',
         message text NOT NULL,
         created_at double precision NOT NULL,
         read_at double precision,
         ip_hash text NOT NULL,
         user_agent text NOT NULL DEFAULT ''
       )`,
      'CREATE INDEX contact_submissions_newest ON contact_submissions (created_at DESC, id DESC)',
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
