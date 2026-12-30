import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString('base64url')}:${(await derive(password.normalize('NFKC'), salt, 32, COST)).toString('base64url')}`;
}

export async function checkPassword(password, stored) {
  const [name, salt, hash] = String(stored).split(':');
  if (name !== 'scrypt' || !salt || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const got = await derive(String(password).normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, COST);
  return want.length === got.length && timingSafeEqual(want, got);
}
