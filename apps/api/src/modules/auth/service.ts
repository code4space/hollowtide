import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import type { AuthResponse, Credentials } from '@hollowtide/contracts';
import type { Config } from '../../config.js';
import { WELCOME } from '../../content/economy.js';
import type { Db, Tx } from '../../db/client.js';
import { players, sessions } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { AppError, unauthorized } from '../../http/errors.js';
import { signAccess } from '../../http/middleware.js';
import { playerView } from '../player/service.js';

export const SESSION_DAYS = 30;
const TAB_GRACE_MS = 10_000;
const absentPlayerHash = bcrypt.hashSync(randomUUID(), 11);
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export interface Session { response: AuthResponse; refreshToken: string }

async function openSession(tx: Tx, playerId: string, secret: string, family: string = randomUUID()): Promise<Session> {
  const refreshToken = randomBytes(32).toString('base64url');
  await tx.delete(sessions).where(and(eq(sessions.playerId, playerId), lt(sessions.expiresAt, new Date())));
  await tx.insert(sessions).values({ playerId, family, tokenHash: digest(refreshToken), expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) });
  return { refreshToken, response: { accessToken: signAccess(playerId, secret), player: await playerView(tx, playerId) } };
}

export async function register(db: Db, { jwtSecret: secret, hashRounds }: Config, { username, password }: Credentials): Promise<Session> {
  const passwordHash = await bcrypt.hash(password, hashRounds);
  return db.transaction(async (tx) => {
    const [player] = await tx.insert(players).values({ username, passwordHash }).onConflictDoNothing().returning();
    if (!player) throw new AppError(409, 'username_taken', 'That name is already taken', { username: 'That name is already taken' });
    await grantReward(tx, player.id, WELCOME, 'welcome', 'welcome');
    return openSession(tx, player.id, secret);
  });
}

export async function login(db: Db, secret: string, { username, password }: Credentials): Promise<Session> {
  const [player] = await db.select().from(players).where(eq(sql`lower(${players.username})`, username.toLowerCase()));
  const matches = await bcrypt.compare(password, player?.passwordHash ?? absentPlayerHash);
  if (!player || !matches) throw unauthorized('Wrong name or password');
  return db.transaction((tx) => openSession(tx, player.id, secret));
}

export async function refresh(db: Db, secret: string, token: string | undefined): Promise<Session> {
  if (!token) throw unauthorized();
  const session = await db.transaction(async (tx) => {
    if (!(await lockSession(tx, token))) return null;
    const [used] = await tx.update(sessions).set({ usedAt: sql`coalesce(${sessions.usedAt}, now())` }).where(and(
      eq(sessions.tokenHash, digest(token)),
      or(isNull(sessions.usedAt), gt(sessions.usedAt, new Date(Date.now() - TAB_GRACE_MS))),
    )).returning();
    return used && used.expiresAt > new Date() ? openSession(tx, used.playerId, secret, used.family) : null;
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
