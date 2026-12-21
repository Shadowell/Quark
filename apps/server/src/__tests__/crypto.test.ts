import { describe, expect, it } from 'vitest';
import {
  decryptSecret,
  encryptSecret,
  generateAppToken,
  hashPassword,
  maskApiKey,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../lib/crypto.js';

describe('crypto helpers', () => {
  it('hashes and verifies passwords with scrypt', async () => {
    const hash = await hashPassword('StrongPass!2026');
    expect(hash).toContain(':');
    expect(await verifyPassword('StrongPass!2026', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
    expect(await verifyPassword('anything', 'invalid-format')).toBe(false);
  });

  it('encrypts, decrypts, and masks BYOK API keys', () => {
    const secret = 'test-encryption-key-with-sufficient-entropy';
    const rawKey = 'AIzaSyFakeTestKey1234567890';
    const cipher = encryptSecret(rawKey, secret);
    expect(cipher).not.toContain(rawKey);
    expect(decryptSecret(cipher, secret)).toBe(rawKey);
    expect(() => decryptSecret(cipher, 'wrong-encryption-secret-key')).toThrow();
    expect(maskApiKey(rawKey)).toBe('AIza...7890');
    expect(maskApiKey('short')).toBe('****');
  });

  it('signs and verifies session JWTs', async () => {
    const secret = 'test-jwt-secret-with-at-least-32-chars';
    const token = await signSessionToken('11111111-1111-4111-8111-111111111111', secret);
    const verified = await verifySessionToken(token, secret);
    expect(verified).toEqual({ userId: '11111111-1111-4111-8111-111111111111' });
    expect(await verifySessionToken(token, 'different-jwt-secret-with-32-chars')).toBeNull();
    expect(await verifySessionToken('not-a-jwt', secret)).toBeNull();
  });

  it('generates prefixed app tokens', () => {
    const t1 = generateAppToken();
    const t2 = generateAppToken();
    expect(t1.startsWith('qapp_')).toBe(true);
    expect(t1).not.toBe(t2);
  });
});
