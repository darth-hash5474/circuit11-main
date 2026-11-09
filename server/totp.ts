// Authenticator-app codes (TOTP, RFC 6238) and one-time recovery codes. Same scheme as the
// CortexMods operator console, so one authenticator app handles both. No dependencies.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const ISSUER = 'Prairie Web Studio';
const PERIOD_S = 30;
const DIGITS = 6;
const DRIFT_STEPS = 1; // accept the step before and after, for clock drift between phone and server
export const RECOVERY_CODE_COUNT = 8;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of text.toUpperCase().replace(/=+$/, '')) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('Invalid base32 secret.');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** 160 bits, Base32 (what authenticator apps expect). */
export const newSecret = (): string => base32Encode(randomBytes(20));

function hotp(secret: string, counter: number): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac('sha1', base32Decode(secret)).update(message).digest();
  const offset = mac[mac.length - 1]! & 0x0f;
  const number = (mac.readUInt32BE(offset) & 0x7fffffff) % 10 ** DIGITS;
  return String(number).padStart(DIGITS, '0');
}

/** The code that is valid at `nowMs`. The server never needs this to log anyone in; tests do. */
export const codeAt = (secret: string, nowMs: number = Date.now()): string =>
  hotp(secret, Math.floor(nowMs / 1000 / PERIOD_S));

const sameText = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * The time step this code belongs to, or null if it's wrong. Steps at or before `afterStep` are
 * refused, so a code that was already used can't be replayed within its 30-second life.
 */
export function matchCode(secret: string, code: string, nowMs: number = Date.now(), afterStep = 0): number | null {
  const cleaned = (code ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(cleaned)) return null;
  const current = Math.floor(nowMs / 1000 / PERIOD_S);
  let found: number | null = null;
  try {
    for (let step = current - DRIFT_STEPS; step <= current + DRIFT_STEPS; step++) {
      // Check every step so the time taken doesn't reveal which one matched.
      if (sameText(hotp(secret, step), cleaned) && step > afterStep) found = step;
    }
  } catch {
    return null; // the stored secret can't be read
  }
  return found;
}

export function provisioningUri(secret: string, account: string): string {
  const label = encodeURIComponent(`${ISSUER}:${account}`);
  return (
    `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}` +
    `&algorithm=SHA1&digits=${DIGITS}&period=${PERIOD_S}`
  );
}

// ------------------------------------------------------------------------ recovery codes
/** Eight single-use codes like "a1b2c3-d4e5f6", shown once. */
export function newRecoveryCodes(): string[] {
  const codes = new Set<string>();
  while (codes.size < RECOVERY_CODE_COUNT) {
    const raw = randomBytes(6).toString('hex');
    codes.add(`${raw.slice(0, 6)}-${raw.slice(6)}`);
  }
  return [...codes];
}

export function hashRecovery(code: string): string | null {
  const cleaned = (code ?? '').toLowerCase().replace(/[\s-]/g, '');
  return /^[0-9a-f]{12}$/.test(cleaned) ? createHash('sha256').update(cleaned).digest('hex') : null;
}
