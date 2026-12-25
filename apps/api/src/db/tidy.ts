import { and, eq, isNotNull, lt, ne, notExists, or } from 'drizzle-orm';
import type { Db } from './client.js';
import { battles, duelInvites, duels, expeditions, sessions } from './schema.js';

const HOUR = 3_600_000;
// Ranked duels prove who met today
const RANKED_KEPT = 48 * HOUR;

// Results stay reloadable for an hour
export async function tidy(db: Db, now = new Date()) {
  const old = new Date(now.getTime() - HOUR);
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(battles).where(and(ne(battles.status, 'active'), lt(battles.updatedAt, old)));
  await db.delete(duelInvites).where(lt(duelInvites.expiresAt, now));
  await db.delete(duels).where(and(
    isNotNull(duels.ending), lt(duels.updatedAt, old),
    or(eq(duels.kind, 'friendly'), lt(duels.updatedAt, new Date(now.getTime() - RANKED_KEPT))),
  ));
  await db.delete(expeditions).where(and(
    ne(expeditions.status, 'active'), lt(expeditions.updatedAt, old),
    notExists(db.select().from(battles).where(eq(battles.expeditionId, expeditions.id))),
  ));
}

export function tidyHourly(db: Db, onError: (error: unknown) => void) {
  const run = () => void tidy(db).catch(onError);
  run();
  const timer = setInterval(run, HOUR);
  return () => clearInterval(timer);
}
