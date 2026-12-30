import { randomInt } from 'node:crypto';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import type { RecoveryCodesResponse, RecoveryView } from '@hollowtide/contracts';
import { CODE_LETTERS } from '../../content/duels.js';
import type { Db, Tx } from '../../db/client.js';
import { players, recoveryCodes } from '../../db/schema.js';
import { withCaller, type Caller } from './access.js';
import { findMatch, hashSecrets, nobodysHash, type HashCost } from './passwords.js';

export const CODES = 6;
const GROUPS = 3;
const GROUP_LENGTH = 4;
export const OFFICE_CODE_HOURS = 24;

// About 59 bits, readable aloud
export const newCode = () => Array.from({ length: GROUPS }, () =>
  Array.from({ length: GROUP_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('')).join('-');
export const plainCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

const unused = (playerId: string) => and(
  eq(recoveryCodes.playerId, playerId), isNull(recoveryCodes.usedAt), or(isNull(recoveryCodes.expiresAt), gt(recoveryCodes.expiresAt, new Date())),
);

// Hashing is slow on purpose, so it happens before a row is locked
export async function prepareCodes(cost: HashCost, count = CODES) {
  const codes = Array.from({ length: count }, newCode);
  return { codes, hashes: await hashSecrets(codes.map(plainCode), cost) };
}
export type PreparedCodes = Awaited<ReturnType<typeof prepareCodes>>;

// A new set ends the old one
export async function keepCodes(tx: Tx, playerId: string, { hashes }: PreparedCodes) {
  await tx.delete(recoveryCodes).where(and(eq(recoveryCodes.playerId, playerId), eq(recoveryCodes.kind, 'own')));
  await tx.insert(recoveryCodes).values(hashes.map((codeHash) => ({ playerId, kind: 'own' as const, codeHash })));
  await tx.update(players).set({ codesSaved: false }).where(eq(players.id, playerId));
}

export async function recoveryView(db: Db | Tx, playerId: string, saved: boolean): Promise<RecoveryView> {
  const rows = await db.select({ kind: recoveryCodes.kind }).from(recoveryCodes).where(unused(playerId));
  return { left: rows.filter(({ kind }) => kind === 'own').length, of: CODES, saved };
}

export async function replaceCodes(db: Db, caller: Caller, cost: HashCost): Promise<RecoveryCodesResponse> {
  const prepared = await prepareCodes(cost);
  return withCaller(db, caller, async (tx) => {
    await keepCodes(tx, caller.id, prepared);
    return { codes: prepared.codes, recovery: await recoveryView(tx, caller.id, false) };
  });
}

export type FoundCode = Pick<typeof recoveryCodes.$inferSelect, 'id' | 'kind'>;
// Which unused code this is. Two sets are always tried, whoever asks
export async function findCode(db: Db, playerId: string | null, code: string, cost: HashCost): Promise<FoundCode | null> {
  const rows = playerId ? await db.select().from(recoveryCodes).where(unused(playerId)) : [];
  const nobody = await nobodysHash(cost);
  let found: FoundCode | null = null;
  for (const kind of ['own', 'office'] as const) {
    const hashes = rows.filter((row) => row.kind === kind).map(({ codeHash }) => codeHash);
    const match = await findMatch(plainCode(code), hashes.length ? hashes : [nobody]);
    found ??= rows.find(({ codeHash }) => codeHash === match) ?? null;
  }
  return found;
}

// False when another request was faster
export async function spendCode(tx: Tx, id: string): Promise<boolean> {
  const spent = await tx.update(recoveryCodes).set({ usedAt: new Date() }).where(and(eq(recoveryCodes.id, id), isNull(recoveryCodes.usedAt))).returning({ id: recoveryCodes.id });
  return spent.length === 1;
}

export const endOfficeCodes = (tx: Tx, playerId: string) =>
  tx.delete(recoveryCodes).where(and(eq(recoveryCodes.playerId, playerId), eq(recoveryCodes.kind, 'office'), isNull(recoveryCodes.usedAt)));

// One at a time, and the player's own set stays
export async function issueOfficeCode(tx: Tx, playerId: string, { hashes }: PreparedCodes): Promise<Date> {
  const expiresAt = new Date(Date.now() + OFFICE_CODE_HOURS * 3_600_000);
  await endOfficeCodes(tx, playerId);
  await tx.insert(recoveryCodes).values({ playerId, kind: 'office', codeHash: hashes[0]!, expiresAt });
  return expiresAt;
}
