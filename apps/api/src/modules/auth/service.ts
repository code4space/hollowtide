import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import type { AccountView, AuthResponse, ChangePasswordBody, Credentials, RecoverBody } from '@hollowtide/contracts';
import type { Config } from '../../config.js';
import { WELCOME } from '../../content/economy.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { players, sessions } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { AppError, unauthorized } from '../../http/errors.js';
import { signAccess } from '../../http/middleware.js';
import { playerView } from '../player/service.js';
import { endAllSessions, refuseBlocked, withCaller, type Caller } from './access.js';
import { hashSecret, isOutdated, matchesSecret, nobodysHash, requireGoodPassword } from './passwords.js';
import { endOfficeCodes, findCode, keepCodes, prepareCodes, recoveryView, spendCode } from './recovery.js';

export const SESSION_DAYS = 30;
const TAB_GRACE_MS = 10_000;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export interface Session { response: AuthResponse; refreshToken: string; recoveryCodes?: string[] }

async function openSession(tx: Tx, playerId: string, secret: string, family: string = randomUUID()): Promise<Session> {
  const refreshToken = randomBytes(32).toString('base64url');
  await tx.delete(sessions).where(and(eq(sessions.playerId, playerId), lt(sessions.expiresAt, new Date())));
  await tx.insert(sessions).values({ playerId, family, tokenHash: digest(refreshToken), expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) });
  const [player] = await tx.update(players).set({ lastSeenAt: new Date() }).where(eq(players.id, playerId)).returning({ epoch: players.sessionEpoch });
  return { refreshToken, response: { accessToken: signAccess(playerId, player!.epoch, secret), player: await playerView(tx, playerId) } };
}

const signedIn = (tx: Tx, playerId: string) => tx.update(players).set({ lastLoginAt: new Date() }).where(eq(players.id, playerId));

export async function register(db: Db, { jwtSecret: secret, hashCost }: Config, { username, password }: Credentials): Promise<Session> {
  requireGoodPassword(password, username);
  const [passwordHash, prepared] = await Promise.all([hashSecret(password, hashCost), prepareCodes(hashCost)]);
  return db.transaction(async (tx) => {
    const [player] = await tx.insert(players).values({ username, passwordHash, lastLoginAt: new Date() }).onConflictDoNothing().returning();
    if (!player) throw new AppError(409, 'username_taken', 'That name is already taken', { username: 'That name is already taken' });
    await grantReward(tx, player.id, WELCOME, 'welcome', 'welcome');
    await keepCodes(tx, player.id, prepared);
    return { ...await openSession(tx, player.id, secret), recoveryCodes: prepared.codes };
  });
}

const findByName = async (db: Db, username: string) => (await db.select().from(players).where(eq(sql`lower(${players.username})`, username.toLowerCase())))[0];

export async function login(db: Db, { jwtSecret: secret, hashCost }: Config, { username, password }: Credentials): Promise<Session> {
  const player = await findByName(db, username);
  const matches = await matchesSecret(password, player?.passwordHash ?? await nobodysHash(hashCost));
  if (!player || !matches) throw unauthorized('Wrong name or password');
  // Said only to somebody who knows the password
  refuseBlocked(player);
  const passwordHash = isOutdated(player.passwordHash, hashCost) ? await hashSecret(password, hashCost) : null;
  return withCaller(db, { id: player.id, epoch: player.sessionEpoch }, async (tx) => {
    if (passwordHash) await tx.update(players).set({ passwordHash }).where(eq(players.id, player.id));
    await signedIn(tx, player.id);
    return openSession(tx, player.id, secret);
  });
}

// Ends every other session. Needing the office, a player may have lost the codes to somebody
export async function recover(db: Db, { jwtSecret: secret, hashCost }: Config, { username, code, password }: RecoverBody): Promise<Session> {
  requireGoodPassword(password, username);
  const player = await findByName(db, username);
  const found = await findCode(db, player?.id ?? null, code, hashCost);
  const refused = () => unauthorized('That name and code do not belong together');
  if (!player || !found) throw refused();
  refuseBlocked(player);
  const [passwordHash, fresh] = await Promise.all([hashSecret(password, hashCost), found.kind === 'office' ? prepareCodes(hashCost) : null]);
  return withPlayer(db, player.id, async (tx, locked) => {
    refuseBlocked(locked);
    if (!(await spendCode(tx, found.id))) throw refused();
    await endAllSessions(tx, player.id);
    await endOfficeCodes(tx, player.id);
    if (fresh) await keepCodes(tx, player.id, fresh);
    await tx.update(players).set({ passwordHash }).where(eq(players.id, player.id));
    await signedIn(tx, player.id);
    return { ...await openSession(tx, player.id, secret), ...(fresh ? { recoveryCodes: fresh.codes } : {}) };
  });
}

export async function requirePassword(db: Db, playerId: string, password: string) {
  const [player] = await db.select({ username: players.username, passwordHash: players.passwordHash }).from(players).where(eq(players.id, playerId));
  if (!player || !(await matchesSecret(password, player.passwordHash))) throw new AppError(422, 'wrong_password', 'That is not your password', { current: 'That is not your password' });
  return player;
}

export async function changePassword(db: Db, { jwtSecret: secret, hashCost }: Config, caller: Caller, { current, password }: ChangePasswordBody): Promise<Session> {
  const { username } = await requirePassword(db, caller.id, current);
  requireGoodPassword(password, username);
  const passwordHash = await hashSecret(password, hashCost);
  return withCaller(db, caller, async (tx) => {
    await endAllSessions(tx, caller.id);
    await endOfficeCodes(tx, caller.id);
    await tx.update(players).set({ passwordHash }).where(eq(players.id, caller.id));
    return openSession(tx, caller.id, secret);
  });
}

// This device goes on with a session of its own
export const leaveElsewhere = (db: Db, { jwtSecret: secret }: Config, caller: Caller): Promise<Session> => withCaller(db, caller, async (tx) => {
  await endAllSessions(tx, caller.id);
  return openSession(tx, caller.id, secret);
});

export async function accountView(db: Db | Tx, playerId: string): Promise<AccountView> {
  const [player] = await db.select({ username: players.username, createdAt: players.createdAt, saved: players.codesSaved }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  return { username: player.username, createdAt: player.createdAt.toISOString(), recovery: await recoveryView(db, playerId, player.saved) };
}

export async function codesAreSaved(db: Db, playerId: string): Promise<AccountView> {
  await db.update(players).set({ codesSaved: true }).where(eq(players.id, playerId));
  return accountView(db, playerId);
}

export async function refresh(db: Db, secret: string, token: string | undefined): Promise<Session> {
  if (!token) throw unauthorized();
  const session = await db.transaction(async (tx) => {
    if (!(await lockSession(tx, token))) return null;
    const [used] = await tx.update(sessions).set({ usedAt: sql`coalesce(${sessions.usedAt}, now())` }).where(and(
      eq(sessions.tokenHash, digest(token)),
      or(isNull(sessions.usedAt), gt(sessions.usedAt, new Date(Date.now() - TAB_GRACE_MS))),
    )).returning();
    if (!used || used.expiresAt <= new Date()) return null;
    const [player] = await tx.select({ status: players.status, statusUntil: players.statusUntil, statusNote: players.statusNote }).from(players).where(eq(players.id, used.playerId));
    refuseBlocked(player!);
    return openSession(tx, used.playerId, secret, used.family);
  });
  if (session) return session;
  // A reused token means it leaked
  await endSession(db, token);
  throw unauthorized();
}

export async function endSession(db: Db, token: string | undefined) {
  if (!token) return;
  await db.transaction(async (tx) => {
    const session = await lockSession(tx, token);
    if (session) await tx.delete(sessions).where(eq(sessions.family, session.family));
  });
}

// Stops a refresh outrunning a logout
async function lockSession(tx: Tx, token: string) {
  const [session] = await tx.select().from(sessions).where(eq(sessions.tokenHash, digest(token)));
  if (session) await tx.select({ id: players.id }).from(players).where(eq(players.id, session.playerId)).for('update');
  return session ?? null;
}
