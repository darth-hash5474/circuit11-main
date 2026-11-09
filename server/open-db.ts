import path from 'node:path';
import type { Config } from './config.ts';
import { pgDb, pgliteDb } from './db.ts';
import type { Db } from './db.ts';

/** Neon (any Postgres) when DATABASE_URL is set; otherwise an embedded Postgres in .data/ for development. */
export async function openDb(config: Config): Promise<Db> {
  if (config.databaseUrl) return pgDb(config.databaseUrl);
  console.warn('DATABASE_URL is not set, so this is using the embedded development database in .data/pglite.');
  return pgliteDb(path.resolve('.data', 'pglite'));
}
