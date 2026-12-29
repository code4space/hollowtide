import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import type { PlaceId } from '@hollowtide/contracts';
import { placesOf } from '../../content/places.js';
import { getSpecies, youngest, type Species } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { encounters, trails } from '../../db/schema.js';

// Left holds the kinds it was written down under
export interface Trail { species: Species; escapes: number; left: number[] }

export async function trailsOf(db: Db | Tx, playerId: string): Promise<Trail[]> {
  const rows = await db.select().from(trails).where(eq(trails.playerId, playerId)).orderBy(desc(trails.escapes), trails.speciesId);
  const cameGrown = await db.selectDistinct({ speciesId: encounters.speciesId }).from(encounters)
    .where(and(eq(encounters.playerId, playerId), eq(encounters.status, 'escaped'), isNotNull(encounters.grownLevel)));
  // Later forms from before the hollows send the young of their family
  const whoReturns = (speciesId: number) => (cameGrown.some((guest) => guest.speciesId === speciesId) ? getSpecies(speciesId) : youngest(getSpecies(speciesId)));
  return [...Map.groupBy(rows, ({ speciesId }) => whoReturns(speciesId))].map(([species, own]) =>
    ({ species, escapes: own.reduce((sum, { escapes }) => sum + escapes, 0), left: own.map(({ speciesId }) => speciesId) }));
}
export const leadingTo = (place: PlaceId, all: Trail[]): Species[] => all.map(({ species }) => species).filter((species) => placesOf(species).includes(place));

export const leaveTrail = (tx: Tx, playerId: string, speciesId: number) => tx.insert(trails).values({ playerId, speciesId })
  .onConflictDoUpdate({ target: [trails.playerId, trails.speciesId], set: { escapes: sql`${trails.escapes} + 1` } });
export async function endTrail(tx: Tx, playerId: string, speciesId: number) {
  const left = (await trailsOf(tx, playerId)).find(({ species }) => species.id === speciesId)?.left ?? [];
  await tx.delete(trails).where(and(eq(trails.playerId, playerId), inArray(trails.speciesId, [speciesId, ...left])));
}
