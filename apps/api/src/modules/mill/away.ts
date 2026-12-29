import { and, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { shifts } from '../../db/schema.js';

// Until when each worker of the mill is away
export type Away = ReadonlyMap<string, Date>;
export async function loadAway(db: Db | Tx, playerId: string): Promise<Away> {
  const rows = await db.select({ id: shifts.creatureId, endsAt: shifts.endsAt }).from(shifts).where(and(eq(shifts.playerId, playerId), eq(shifts.status, 'active')));
  return new Map(rows.map(({ id, endsAt }) => [id, endsAt]));
}
