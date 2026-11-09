// Password hashing, random tokens, and encryption at rest. Node's built-in crypto only.
import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const scryptAsync = (password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> =>
  new Promise((resolve, reject) =>
    scrypt(password, salt, 32, { N: n, r, p, maxmem: 128 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key)
    )
  );

/** scrypt with a random salt. The cost is stored in the hash, so it can be raised later. */
export async function hashPassword(password: string, n: number): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, n, 8, 1);
  return `scrypt$${n}$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [scheme, n, r, p, salt, want] = stored.split('$');
    if (scheme !== 'scrypt') return false;
    const wanted = Buffer.from(want!, 'base64');
    const got = await scryptAsync(password, Buffer.from(salt!, 'base64'), Number(n), Number(r), Number(p));
    return got.length === wanted.length && timingSafeEqual(got, wanted);
  } catch {
    return false;
  }
}

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');
export const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

/** AES-256-GCM. Output is "v1:" + base64(iv | tag | ciphertext). */
export function seal(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return 'v1:' + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}

/** Returns null (never throws) if the value was tampered with or the key is wrong. */
export function open(sealed: string, key: Buffer): string | null {
  try {
    if (!sealed.startsWith('v1:')) return null;
    const raw = Buffer.from(sealed.slice(3), 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
