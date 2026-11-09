// Messages from the public contact form: validated, stored first, then announced by email as a
// best effort. A mail failure must never lose a message, so the database write comes first and
// nothing that happens to the email can undo it.
import { createHmac } from 'node:crypto';
import type { Db } from './db.ts';
import { UserError } from './errors.ts';

export interface ContactInput {
  name: string;
  email: string;
  business: string;
  phone: string;
  address: string;
  message: string;
}

export interface Submission extends ContactInput {
  id: number;
  createdAt: number;
  readAt: number | null;
}

export interface SubmissionPage {
  submissions: Submission[];
  /** All messages, not just this page. */
  total: number;
  unread: number;
}

/** Sends the announcement emails. Rejects if the notification to the operator could not be sent. */
export type Mailer = (mail: ContactInput) => Promise<void>;

export const LIMITS = { name: 100, business: 120, email: 200, phone: 30, address: 200, message: 2000 } as const;
const LABELS: Record<keyof typeof LIMITS, string> = {
  name: 'Your name',
  business: 'Business name',
  email: 'Email',
  phone: 'Phone number',
  address: 'Business location',
  message: 'Message',
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USER_AGENT_MAX = 300;
const now = (): number => Date.now() / 1000;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]+/g;
// eslint-disable-next-line no-control-regex
const CONTROL_EXCEPT_NEWLINE = /[\u0000-\u0009\u000b-\u001f\u007f]/g;

/** One line of text: control characters become spaces, so a name can never break an email header. */
const oneLine = (value: unknown): string => (typeof value === 'string' ? value.replace(CONTROL, ' ').trim() : '');
const manyLines = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\r\n?/g, '\n').replace(CONTROL_EXCEPT_NEWLINE, '').trim() : '';

/** Checks what the browser sent. The messages are safe to show the visitor. */
export function cleanContact(input: Record<string, unknown>): ContactInput {
  const clean: ContactInput = {
    name: oneLine(input.customerName),
    business: oneLine(input.business),
    email: oneLine(input.email),
    phone: oneLine(input.phone),
    address: oneLine(input.address),
    message: manyLines(input.message),
  };
  if (Object.values(clean).some((value) => value === '')) {
    throw new UserError('Name, business name, email, phone, business location, and message are all required.');
  }
  if (!EMAIL_RE.test(clean.email)) throw new UserError("That email address doesn't look valid.");
  for (const field of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (clean[field].length > LIMITS[field]) throw new UserError(`${LABELS[field]} is too long.`);
  }
  return clean;
}

interface Row {
  id: number;
  name: string;
  email: string;
  business: string;
  phone: string;
  address: string;
  message: string;
  created_at: number;
  read_at: number | null;
}
const COLUMNS = 'id, name, email, business, phone, address, message, created_at, read_at';
const toSubmission = (r: Row): Submission => ({
  id: r.id,
  name: r.name,
  email: r.email,
  business: r.business,
  phone: r.phone,
  address: r.address,
  message: r.message,
  createdAt: r.created_at,
  readAt: r.read_at,
});

export class Contacts {
  private db: Db;
  private ipKey: Buffer;
  private mailer: Mailer | null;
  private inflight = new Set<Promise<void>>();

  constructor(db: Db, dataKey: Buffer, mailer: Mailer | null) {
    this.db = db;
    // A key of its own, so the hash can't be reused for anything else. With a plain hash anyone could
    // try all four billion IPv4 addresses and read the stored values back; with the key they can't.
    this.ipKey = createHmac('sha256', dataKey).update('contact-ip-hash-v1').digest();
    this.mailer = mailer;
  }

  /** The same address always gives the same value, so repeat senders can be spotted. It can't be reversed. */
  hashIp(ip: string): string {
    return createHmac('sha256', this.ipKey).update(ip).digest('hex');
  }

  /** Stores the message, then (without making the visitor wait) tells the operator about it. */
  async submit(input: ContactInput, ip: string, userAgent: string): Promise<Submission> {
    const { rows } = await this.db.query<Row>(
      `INSERT INTO contact_submissions (name, email, business, phone, address, message, created_at, ip_hash, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING ${COLUMNS}`,
      [
        input.name,
        input.email,
        input.business,
        input.phone,
        input.address,
        input.message,
        now(),
        this.hashIp(ip),
        oneLine(userAgent).slice(0, USER_AGENT_MAX),
      ]
    );
    this.announce(input);
    return toSubmission(rows[0]!);
  }

  private announce(input: ContactInput): void {
    if (!this.mailer) return;
    const sending: Promise<void> = this.mailer(input)
      .catch((err: unknown) => {
        // The message is already saved; this only means the operator wasn't emailed about it.
        console.error('Contact notification email failed:', err instanceof Error ? err.message : 'unknown error');
      })
      .finally(() => {
        this.inflight.delete(sending);
      });
    this.inflight.add(sending);
  }

  /** Resolves once every announcement email in flight has finished or failed. Used by shutdown and tests. */
  async idle(): Promise<void> {
    await Promise.allSettled([...this.inflight]);
  }

  async list(limit: number, offset: number): Promise<SubmissionPage> {
    const { rows } = await this.db.query<Row>(
      `SELECT ${COLUMNS} FROM contact_submissions ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const counts = await this.db.query<{ total: number; unread: number }>(
      'SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE read_at IS NULL)::int AS unread FROM contact_submissions'
    );
    return { submissions: rows.map(toSubmission), total: counts.rows[0]!.total, unread: counts.rows[0]!.unread };
  }

  /** Marks a message read (or unread again). Marking one that is already read keeps its first read time. */
  async setRead(id: number, read: boolean): Promise<Submission | null> {
    const { rows } = await this.db.query<Row>(
      `UPDATE contact_submissions SET read_at = ${read ? 'COALESCE(read_at, $2)' : 'NULL'} WHERE id = $1 RETURNING ${COLUMNS}`,
      read ? [id, now()] : [id]
    );
    return rows[0] ? toSubmission(rows[0]) : null;
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM contact_submissions WHERE id = $1', [id]);
    return result.rowCount > 0;
  }
}

// ----------------------------------------------------------------------------- email (Resend)
const RESEND_URL = 'https://api.resend.com/emails';

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const htmlLines = (value: string): string => escapeHtml(value).replace(/\n/g, '<br>');

/** Null when email isn't set up, in which case messages are still stored and shown in the dashboard. */
export function resendMailer(opts: { apiKey?: string; from?: string; to: string }, send: typeof fetch = fetch): Mailer | null {
  const { apiKey, from, to } = opts;
  if (!apiKey || !from) return null;

  const post = async (payload: Record<string, unknown>): Promise<void> => {
    const res = await send(RESEND_URL, {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  };

  return async (m) => {
    // The notification to the operator. Replying goes straight to the visitor.
    await post({
      from: `DevForge ICT contact form <${from}>`,
      to: [to],
      reply_to: `${m.name.replace(/[<>",]/g, '')} <${m.email}>`,
      subject: `New contact form message from ${m.name} (${m.business})`,
      text:
        `New contact form submission from devforgeict.com\n\n` +
        `Name: ${m.name}\nBusiness: ${m.business}\nEmail: ${m.email}\nPhone: ${m.phone}\nLocation: ${m.address}\n\n` +
        `Message:\n${m.message}\n\nIt is also saved in your dashboard under Messages.`,
      html:
        `<p><strong>Name:</strong> ${escapeHtml(m.name)}</p><p><strong>Business:</strong> ${escapeHtml(m.business)}</p>` +
        `<p><strong>Email:</strong> ${escapeHtml(m.email)}</p><p><strong>Phone:</strong> ${escapeHtml(m.phone)}</p>` +
        `<p><strong>Location:</strong> ${escapeHtml(m.address)}</p><p>${htmlLines(m.message)}</p>` +
        `<p>It is also saved in your dashboard under Messages.</p>`,
    });

    // A thank-you back to the visitor. Its failure is swallowed: the operator has already been told.
    try {
      await post({
        from: `DevForge ICT <${from}>`,
        to: [m.email],
        reply_to: from,
        subject: 'Got it — thanks for reaching out to DevForge ICT',
        text:
          `Hi ${m.name},\n\nThanks for reaching out about ${m.business} — I'll get back to you within one business day, ` +
          `usually by email, to set up a quick Zoom call about your project.\n\n` +
          `Here's what you sent, for your records:\n\n${m.message}\n\n— Gavin, DevForge ICT`,
        html:
          `<p>Hi ${escapeHtml(m.name)},</p><p>Thanks for reaching out about ${escapeHtml(m.business)} — I'll get back to you ` +
          `within one business day, usually by email, to set up a quick Zoom call about your project.</p>` +
          `<p><strong>Your message:</strong><br>${htmlLines(m.message)}</p><p>— Gavin, DevForge ICT</p>`,
      });
    } catch (err) {
      console.error('Contact confirmation email failed:', err instanceof Error ? err.message : 'unknown error');
    }
  };
}
