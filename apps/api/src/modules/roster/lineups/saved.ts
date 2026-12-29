import { and, asc, eq } from 'drizzle-orm';
import type { SavedLineup, SaveLineupBody } from '@hollowtide/contracts';
import { withPlayer, type Db, type Tx } from '../../../db/client.js';
import { lineups } from '../../../db/schema.js';
import { ownedTeam } from '../service.js';

export const LINEUP_SLOTS = 6;

// Whoever was let go stays in the list, so the browser can say so
export const readSaved = (db: Db | Tx, playerId: string): Promise<SavedLineup[]> =>
  db.select({ slot: lineups.slot, name: lineups.name, creatureIds: lineups.creatureIds }).from(lineups).where(eq(lineups.playerId, playerId)).orderBy(asc(lineups.slot));

export const saveLineup = (db: Db, playerId: string, slot: number, { name, creatureIds }: SaveLineupBody) => withPlayer(db, playerId, async (tx) => {
  await ownedTeam(tx, playerId, creatureIds);
  await tx.insert(lineups).values({ playerId, slot, name, creatureIds }).onConflictDoUpdate({ target: [lineups.playerId, lineups.slot], set: { name, creatureIds } });
  return readSaved(tx, playerId);
});

export const dropLineup = (db: Db, playerId: string, slot: number) => withPlayer(db, playerId, async (tx) => {
  await tx.delete(lineups).where(and(eq(lineups.playerId, playerId), eq(lineups.slot, slot)));
  return readSaved(tx, playerId);
});
