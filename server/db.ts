// One small database interface with two engines behind it:
//   pgDb      real Postgres (Neon in production), through the `pg` driver
//   pgliteDb  Postgres compiled to WebAssembly, in-process. Used by the tests and by local
//             development when DATABASE_URL isn't set. It is a dev dependency, loaded only when needed.
// The code above this file only ever sees `Db`, so nothing here is Neon-specific.
import pg from 'pg';

export type Row = Record<string, unknown>;
export interface QueryResult<T> {
  rows: T[];
  rowCount: number;
}
export interface Queryable {
  query<T extends object = Row>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
}
export interface Db extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function pgDb(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: 5 });
  const run = async <T extends object>(q: pg.Pool | pg.PoolClient, sql: string, params?: unknown[]) => {
    const r = await q.query(sql, params);
    return { rows: r.rows as T[], rowCount: r.rowCount ?? 0 };
  };
  return {
    query: (sql, params) => run(pool, sql, params),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn({ query: (sql, params) => run(client, sql, params) });
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

/** Embedded Postgres. Pass a directory to keep the data between runs, or nothing for memory only. */
export async function pgliteDb(dataDir?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = new PGlite(dataDir);
  await lite.waitReady;
  const wrap = (q: { query: typeof lite.query }): Queryable => ({
    async query<T extends object = Row>(sql: string, params?: unknown[]) {
      const r = await q.query<T>(sql, params);
      // PGlite reports affectedRows = 0 for SELECT, so prefer the row count when there are rows.
      return { rows: r.rows, rowCount: r.rows.length > 0 ? r.rows.length : (r.affectedRows ?? 0) };
    },
  });
  return {
    ...wrap(lite),
    transaction: (fn) => lite.transaction((tx) => fn(wrap(tx as unknown as { query: typeof lite.query }))),
    close: () => lite.close(),
  };
}
