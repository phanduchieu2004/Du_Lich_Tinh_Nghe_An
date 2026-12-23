import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  encoded?: string,
): Promise<boolean> {
  const [algorithm, saltValue, keyValue] = encoded?.split('$') ?? [];
  const saltCandidate = saltValue
    ? Buffer.from(saltValue, 'base64url')
    : Buffer.alloc(0);
  const keyCandidate = keyValue
    ? Buffer.from(keyValue, 'base64url')
    : Buffer.alloc(0);
  const validEncoding =
    algorithm === 'scrypt' &&
    saltCandidate.length === 16 &&
    keyCandidate.length === 64;
  const salt = validEncoding ? saltCandidate : Buffer.alloc(16);
  const expected = validEncoding ? keyCandidate : Buffer.alloc(64);
  const actual = await deriveKey(password, salt, 64);
  return timingSafeEqual(actual, expected) && validEncoding;
}
