import { eq, sql } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { players, sessions, type PlayerRow } from '../../db/schema.js';
import { AppError, unauthorized } from '../../http/errors.js';

export type Standing = Pick<PlayerRow, 'status' | 'statusUntil' | 'statusNote'>;
export const isBlocked = ({ status, statusUntil }: Standing, now = new Date()) => status !== 'active' && (statusUntil === null || statusUntil > now);

const dateOf = (moment: Date) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }).format(moment);
export function whyBlocked(player: Standing): string | null {
  if (!isBlocked(player)) return null;
  const until = player.statusUntil ? ` until ${dateOf(player.statusUntil)} UTC` : '';
  const what = player.status === 'banned' ? `This account is closed${until}.` : `This account is suspended${until}.`;
  return player.statusNote ? `${what} ${player.statusNote}` : what;
}
export function refuseBlocked(player: Standing) {
  const why = whyBlocked(player);
  if (why) throw new AppError(403, 'account_blocked', why);
}

// Asked on every request, so a block or a new password counts at once
export async function requireStanding(db: Db, playerId: string, epoch: number) {
  const [player] = await db.select({ status: players.status, statusUntil: players.statusUntil, statusNote: players.statusNote, epoch: players.sessionEpoch }).from(players).where(eq(players.id, playerId));
  if (!player || player.epoch !== epoch) throw unauthorized();
  refuseBlocked(player);
}

export async function endAllSessions(tx: Tx, playerId: string) {
  await tx.delete(sessions).where(eq(sessions.playerId, playerId));
  await tx.update(players).set({ sessionEpoch: sql`${players.sessionEpoch} + 1` }).where(eq(players.id, playerId));
}
