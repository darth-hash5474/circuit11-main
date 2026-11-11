// Sends the sign-in codes and security notices. Resend in production; the console in development.
import type { Config } from './config.ts';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export class ResendMailer implements Mailer {
  private key: string;
  private from: string;
  private fetcher: typeof fetch;
  constructor(key: string, from: string, fetcher: typeof fetch = fetch) {
    this.key = key;
    this.from = from;
    this.fetcher = fetcher;
  }
  async send(mail: Mail): Promise<void> {
    const res = await this.fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: this.from, to: [mail.to], subject: mail.subject, text: mail.text }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  }
}

/** Development only: prints the email so you can copy the code. Never used when NODE_ENV=production. */
export class ConsoleMailer implements Mailer {
  async send(mail: Mail): Promise<void> {
    console.log(`\n--- email to ${mail.to}: ${mail.subject}\n${mail.text}\n---\n`);
  }
}

export function makeMailer(config: Config): Mailer {
  if (config.resendKey && config.resendFrom) return new ResendMailer(config.resendKey, config.resendFrom);
  if (config.production) throw new Error('RESEND_API_KEY and RESEND_FROM are required when NODE_ENV=production.');
  return new ConsoleMailer();
}
