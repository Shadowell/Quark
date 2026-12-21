import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { getEnv } from '../config/env.js';

const SCRYPT_KEY_LEN = 64;
const SESSION_EXP_DAYS = 30;

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, SCRYPT_KEY_LEN, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const parts = storedHash.split(':');
    const salt = parts[0];
    const keyHex = parts[1];
    if (!salt || !keyHex) {
      return resolve(false);
    }
    const keyBuffer = Buffer.from(keyHex, 'hex');
    crypto.scrypt(password, salt, keyBuffer.length, (err, derivedKey) => {
      if (err) return reject(err);
      if (derivedKey.length !== keyBuffer.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derivedKey, keyBuffer));
    });
  });
}

function deriveEncryptionKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
}

export function encryptSecret(plainText: string, secret?: string): string {
  const key = deriveEncryptionKey(secret ?? getEnv().ENCRYPTION_KEY);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecret(cipherText: string, secret?: string): string {
  const parts = cipherText.split('.');
  const ivB64 = parts[0];
  const tagB64 = parts[1];
  const dataB64 = parts[2];
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted secret format');
  }
  const key = deriveEncryptionKey(secret ?? getEnv().ENCRYPTION_KEY);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
}

export function generateAppToken(): string {
  return `qapp_${crypto.randomBytes(24).toString('base64url')}`;
}

function getJwtSecretBytes(secret?: string): Uint8Array {
  return new TextEncoder().encode(secret ?? getEnv().JWT_SECRET);
}

export async function signSessionToken(userId: string, secret?: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_EXP_DAYS}d`)
    .sign(getJwtSecretBytes(secret));
}

export async function verifySessionToken(
  token: string,
  secret?: string
): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(secret));
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    return { userId: payload.sub };
  } catch {
    return null;
  }
}
