import { and, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { battles, duels, duelSeats, expeditions } from '../../db/schema.js';
import { findIsland } from '../../content/islands.js';
import { loadAway } from '../mill/away.js';
import { currentRun } from '../tower/run.js';

export interface Whereabouts { battle: string | null; expedition: string | null; spire: number | null; duel: boolean; shifts: number; of: (creatureId: string) => string | null }

// What a player is in the middle of, and who is part of it
export async function whereabouts(db: Db | Tx, playerId: string): Promise<Whereabouts> {
  const [fight] = await db.select({ mode: battles.mode, state: battles.state }).from(battles).where(and(eq(battles.playerId, playerId), eq(battles.status, 'active')));
  const [trip] = await db.select().from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active')));
  const [duel] = await db.select({ state: duels.state }).from(duelSeats).innerJoin(duels, eq(duels.id, duelSeats.duelId)).where(and(eq(duelSeats.playerId, playerId), eq(duelSeats.active, true)));
  const run = await currentRun(db, playerId);
  const away = await loadAway(db, playerId);
  const fights = (id: string, state?: { units: { creatureId?: string | null }[] }) => state?.units.some(({ creatureId }) => creatureId === id) ?? false;
  return {
    battle: fight?.mode ?? null, expedition: trip ? findIsland(trip.islandId)?.name ?? trip.islandId : null, spire: run?.floor ?? null, duel: Boolean(duel), shifts: away.size,
    of: (id) => (fights(id, fight?.state) ? 'in a battle' : trip?.team.some(({ creatureId }) => creatureId === id) ? 'on an expedition'
      : run?.team.some(({ creatureId }) => creatureId === id) ? 'climbing the Spire' : fights(id, duel?.state) ? 'in a duel' : away.has(id) ? 'at the Tide Mill' : null),
  };
}
