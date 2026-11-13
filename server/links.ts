// The operator's private launchpad of links to their tools.
//
// The defaults below live in code. They are copied into the database once, the first time the
// server starts, and from then on the database is the source of truth: add, edit or delete anything,
// and deleted defaults are not brought back.
import type { Db } from './db.ts';
import { UserError } from './errors.ts';

export interface Link {
  id: number;
  label: string;
  url: string;
  note: string;
  position: number;
}

export interface LinkInput {
  label: string;
  url: string;
  note?: string;
}

export const DEFAULT_LINKS: LinkInput[] = [
  { label: 'Fly.io', url: 'https://fly.io/dashboard', note: 'Circuit11 AI hosting' },
  { label: 'Stripe', url: 'https://dashboard.stripe.com', note: 'Payments and subscriptions' },
  { label: 'GitHub', url: 'https://github.com', note: 'Code and pull requests' },
  { label: 'Circuit11 AI operator', url: 'https://ai.circuit11.com/console#/operator', note: 'All client workspaces' },
];

const MAX_LINKS = 200;
const now = (): number => Date.now() / 1000;

/** Validates what the browser sent. Only plain https links are allowed (no javascript:, data:, or logins in the URL). */
export function cleanLink(input: unknown): Required<LinkInput> {
  if (typeof input !== 'object' || input === null) throw new UserError('Send a label and a link.');
  const { label, url, note } = input as Record<string, unknown>;
  const cleanLabel = typeof label === 'string' ? label.trim() : '';
  if (!cleanLabel || cleanLabel.length > 60) throw new UserError('Give the link a name of up to 60 characters.');
  const cleanNote = typeof note === 'string' ? note.trim() : '';
  if (cleanNote.length > 200) throw new UserError('Keep the note under 200 characters.');
  const raw = typeof url === 'string' ? url.trim() : '';
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new UserError('That link is not a valid web address. It should start with https://');
  }
  if (parsed.protocol !== 'https:') throw new UserError('Links must start with https://');
  if (parsed.username || parsed.password) throw new UserError('Links cannot contain a username or password.');
  if (raw.length > 500) throw new UserError('That link is too long.');
  return { label: cleanLabel, url: parsed.toString(), note: cleanNote };
}

export class Links {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  async list(): Promise<Link[]> {
    const { rows } = await this.db.query<Link>('SELECT id, label, url, note, position FROM links ORDER BY position, id');
    return rows;
  }

  async add(input: unknown): Promise<Link> {
    const link = cleanLink(input);
    return this.db.transaction(async (tx) => {
      const stats = await tx.query<{ n: number; next: number }>(
        'SELECT COUNT(*)::int AS n, COALESCE(MAX(position), 0)::int + 1 AS next FROM links'
      );
      if (stats.rows[0]!.n >= MAX_LINKS) throw new UserError(`You can keep up to ${MAX_LINKS} links. Delete one to add another.`);
      const { rows } = await tx.query<Link>(
        'INSERT INTO links (label, url, note, position, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5) ' +
          'RETURNING id, label, url, note, position',
        [link.label, link.url, link.note, stats.rows[0]!.next, now()]
      );
      return rows[0]!;
    });
  }

  async update(id: number, input: unknown): Promise<Link | null> {
    const link = cleanLink(input);
    const { rows } = await this.db.query<Link>(
      'UPDATE links SET label = $1, url = $2, note = $3, updated_at = $4 WHERE id = $5 ' +
        'RETURNING id, label, url, note, position',
      [link.label, link.url, link.note, now(), id]
    );
    return rows[0] ?? null;
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM links WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  /** Copies DEFAULT_LINKS into an empty database exactly once. Safe to call on every start. */
  async seedDefaults(): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock(727275)');
      const done = await tx.query("SELECT 1 FROM settings WHERE key = 'links_seeded'");
      if (done.rowCount) return;
      let position = 0;
      for (const link of DEFAULT_LINKS.map(cleanLink)) {
        position += 1;
        await tx.query(
          'INSERT INTO links (label, url, note, position, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
          [link.label, link.url, link.note, position, now()]
        );
      }
      await tx.query("INSERT INTO settings (key, value) VALUES ('links_seeded', '1')");
    });
  }
}
