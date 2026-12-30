import { argon2, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import bcrypt from 'bcryptjs';
import { AppError } from '../../http/errors.js';
import { COMMON_PASSWORDS } from './common-passwords.js';

export interface HashCost { memory: number; passes: number }
// What OWASP asks of Argon2id at the least
export const HASH_COST: HashCost = { memory: 19_456, passes: 2 };
const TAG_BYTES = 32;
const SALT_BYTES = 16;

const derive = promisify(argon2);
const tagOf = (secret: string, salt: Buffer, { memory, passes }: HashCost) =>
  derive('argon2id', { message: Buffer.from(secret, 'utf8'), nonce: salt, parallelism: 1, tagLength: TAG_BYTES, memory, passes });

const text = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '');
const headOf = (salt: Buffer, { memory, passes }: HashCost) => `$argon2id$v=19$m=${memory},t=${passes},p=1$${text(salt)}$`;
const HASH = /^(\$argon2id\$v=19\$m=(\d+),t=(\d+),p=1\$([^$]+)\$)([^$]+)$/;

// Secrets hashed together share a salt, so one attempt is checked against all of them at once
export async function hashSecrets(secrets: string[], cost: HashCost = HASH_COST): Promise<string[]> {
  const salt = randomBytes(SALT_BYTES);
  return Promise.all(secrets.map(async (secret) => headOf(salt, cost) + text(await tagOf(secret, salt, cost))));
}
export const hashSecret = async (secret: string, cost?: HashCost) => (await hashSecrets([secret], cost))[0]!;

// The hash that fits, out of a set that shares a salt
export async function findMatch(secret: string, hashes: string[]): Promise<string | null> {
  const parts = hashes.map((hash) => ({ hash, match: HASH.exec(hash) }));
  const first = parts.find(({ match }) => match)?.match;
  if (!first) return null;
  const [, head, memory, passes, salt] = first;
  const tag = await tagOf(secret, Buffer.from(salt!, 'base64'), { memory: Number(memory), passes: Number(passes) });
  let found: string | null = null;
  for (const { hash, match } of parts) {
    if (!match || match[1] !== head) continue;
    const kept = Buffer.from(match[5]!, 'base64');
    if (kept.length === tag.length && timingSafeEqual(kept, tag)) found = hash;
  }
  return found;
}

// Accounts from before Argon2id
const isOld = (hash: string) => hash.startsWith('$2');
export const matchesSecret = async (secret: string, hash: string): Promise<boolean> =>
  (isOld(hash) ? bcrypt.compare(secret, hash) : (await findMatch(secret, [hash])) !== null);
export const isOutdated = (hash: string, { memory, passes }: HashCost = HASH_COST) => !hash.startsWith(`$argon2id$v=19$m=${memory},t=${passes},`);

// Compared when there is no such account, so both take equally long
const nobody = new Map<string, Promise<string>>();
export function nobodysHash(cost: HashCost = HASH_COST): Promise<string> {
  const key = `${cost.memory}/${cost.passes}`;
  if (!nobody.has(key)) nobody.set(key, hashSecret(randomUUID(), cost));
  return nobody.get(key)!;
}

export function requireGoodPassword(password: string, name: string) {
  const plain = password.toLowerCase();
  const problem = plain.includes(name.toLowerCase()) ? 'Leave your name out of the password'
    : COMMON_PASSWORDS.has(plain) || new Set(plain).size < 4 ? 'That one is guessed first. Try a few words in a row' : null;
  if (problem) throw new AppError(400, 'weak_password', problem, { password: problem });
}
