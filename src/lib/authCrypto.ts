import crypto from 'node:crypto';

const AUTH_HASH_SALT = process.env.AUTH_HASH_SALT || 'tth-youth-2026-nhost-salt';

export function hashPassword(plain: string): string {
  return crypto
    .createHash('sha256')
    .update(`${AUTH_HASH_SALT}:${plain}`)
    .digest('hex');
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const candidate = hashPassword(plain);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(candidate, 'hex'),
      Buffer.from(storedHash, 'hex')
    );
  } catch {
    return candidate === storedHash;
  }
}

export const DEFAULT_USER_PASSWORD = '123456';
