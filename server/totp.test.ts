import assert from 'node:assert/strict';
import test from 'node:test';
import { open, seal, hashPassword, checkPassword } from './crypto.ts';
import * as totp from './totp.ts';

test('matches the RFC 6238 test vectors', () => {
  const secret = totp.base32Encode(Buffer.from('12345678901234567890'));
  assert.equal(totp.codeAt(secret, 59 * 1000), '287082'); // RFC gives 94287082 with 8 digits
  assert.equal(totp.codeAt(secret, 1111111109 * 1000), '081804'); // 07081804 in the RFC
});

test('base32 round-trips', () => {
  for (const size of [1, 5, 10, 20, 33]) {
    const bytes = Buffer.from(Array.from({ length: size }, (_, i) => (i * 37 + 11) % 256));
    assert.deepEqual(totp.base32Decode(totp.base32Encode(bytes)), bytes);
  }
  assert.throws(() => totp.base32Decode('not*base32'));
});

test('accepts one step of clock drift and nothing more', () => {
  const secret = totp.newSecret();
  const now = 1_700_000_000_000;
  assert.notEqual(totp.matchCode(secret, totp.codeAt(secret, now), now), null);
  assert.notEqual(totp.matchCode(secret, totp.codeAt(secret, now - 30_000), now), null);
  assert.notEqual(totp.matchCode(secret, totp.codeAt(secret, now + 30_000), now), null);
  assert.equal(totp.matchCode(secret, totp.codeAt(secret, now - 90_000), now), null);
  assert.equal(totp.matchCode(secret, totp.codeAt(secret, now + 90_000), now), null);
});

test('refuses a code that was already used', () => {
  const secret = totp.newSecret();
  const now = 1_700_000_000_000;
  const step = totp.matchCode(secret, totp.codeAt(secret, now), now);
  assert.notEqual(step, null);
  assert.equal(totp.matchCode(secret, totp.codeAt(secret, now), now, step!), null);
});

test('rejects malformed codes and unreadable secrets instead of throwing', () => {
  const secret = totp.newSecret();
  for (const bad of ['', '12345', '1234567', 'abcdef', '12 34', undefined as unknown as string]) {
    assert.equal(totp.matchCode(secret, bad, 1_700_000_000_000), null);
  }
  assert.equal(totp.matchCode('not*base32*secret', '123456', 1_700_000_000_000), null);
});

test('recovery codes are unique, normalized and hashed', () => {
  const codes = totp.newRecoveryCodes();
  assert.equal(new Set(codes).size, totp.RECOVERY_CODE_COUNT);
  assert.equal(totp.hashRecovery(codes[0]!), totp.hashRecovery(codes[0]!.toUpperCase().replace('-', ' ')));
  assert.equal(totp.hashRecovery('not a code'), null);
});

test('the setup link is what authenticator apps expect', () => {
  const uri = totp.provisioningUri('ABCDEF', 'me@example.com');
  assert.ok(uri.startsWith('otpauth://totp/Prairie%20Web%20Studio%3Ame%40example.com?secret=ABCDEF'));
  assert.ok(uri.includes('issuer=Prairie%20Web%20Studio') && uri.includes('period=30') && uri.includes('digits=6'));
});

test('sealed values decrypt only with the right key and untampered', () => {
  const key = Buffer.alloc(32, 1);
  const sealed = seal('top secret', key);
  assert.ok(sealed.startsWith('v1:') && !sealed.includes('top secret'));
  assert.equal(open(sealed, key), 'top secret');
  assert.equal(open(sealed, Buffer.alloc(32, 2)), null);
  assert.equal(open(sealed.slice(0, -4) + 'AAAA', key), null);
  assert.equal(open('garbage', key), null);
});

test('passwords hash with a random salt and verify', async () => {
  const a = await hashPassword('correct horse', 1024);
  const b = await hashPassword('correct horse', 1024);
  assert.notEqual(a, b);
  assert.ok(await checkPassword('correct horse', a));
  assert.ok(!(await checkPassword('wrong horse', a)));
  assert.ok(!(await checkPassword('correct horse', 'not-a-hash')));
});
