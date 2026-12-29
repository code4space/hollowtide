import { and, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { shifts, type CreatureRow } from '../../db/schema.js';
import { getSpecies } from '../../content/species.js';
import { rejected } from '../../http/errors.js';

// Until when each worker of the mill is away
export type Away = ReadonlyMap<string, Date>;
export async function loadAway(db: Db | Tx, playerId: string): Promise<Away> {
  const rows = await db.select({ id: shifts.creatureId, endsAt: shifts.endsAt }).from(shifts).where(and(eq(shifts.playerId, playerId), eq(shifts.status, 'active')));
  return new Map(rows.map(({ id, endsAt }) => [id, endsAt]));
}
// Whoever works there does nothing else
export async function requireHome(db: Db | Tx, playerId: string, team: Pick<CreatureRow, 'id' | 'speciesId'>[]) {
  const away = await loadAway(db, playerId);
  const missing = team.find(({ id }) => away.has(id));
  if (missing) throw rejected('at_the_mill', `${getSpecies(missing.speciesId).name} is at the Tide Mill. Call it home first`);
}
