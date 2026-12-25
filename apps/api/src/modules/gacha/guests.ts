import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import type { EncounterView, Meeting } from '@hollowtide/contracts';
import { loreOf } from '../../content/lore.js';
import { getSpecies, speciesView } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { counters, creatures, encounters, type EncounterRow } from '../../db/schema.js';
import { seenKey } from '../journal/counters.js';
import { chancesFor } from './odds.js';

const HERE: EncounterRow['status'][] = ['open', 'waiting'];

export const guestsOf = (db: Db | Tx, playerId: string): Promise<EncounterRow[]> => db.select().from(encounters)
  .where(and(eq(encounters.playerId, playerId), inArray(encounters.status, HERE))).orderBy(asc(encounters.createdAt), asc(encounters.id));

async function meetingsWith(db: Db | Tx, playerId: string, guests: EncounterRow[]): Promise<Map<number, Meeting>> {
  const kinds = [...new Set(guests.map(({ speciesId }) => speciesId))];
  if (!kinds.length) return new Map();
  const crew = await db.selectDistinct({ id: creatures.speciesId }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt), inArray(creatures.speciesId, kinds)));
  const seen = await db.select({ key: counters.key, value: counters.value }).from(counters)
    .where(and(eq(counters.playerId, playerId), eq(counters.period, ''), inArray(counters.key, kinds.map(seenKey))));
  return new Map(kinds.map((kind) => {
    // Whoever stands here was counted on arrival
    const before = (seen.find(({ key }) => key === seenKey(kind))?.value ?? 0) - guests.filter(({ speciesId }) => speciesId === kind).length;
    return [kind, crew.some(({ id }) => id === kind) ? 'crew' : before > 0 ? 'known' : 'new'];
  }));
}

export async function guestViews(db: Db | Tx, playerId: string): Promise<EncounterView[]> {
  const guests = await guestsOf(db, playerId);
  const meetings = await meetingsWith(db, playerId, guests);
  return guests.map(({ id, speciesId, failedThrows }) => {
    const species = getSpecies(speciesId);
    const lore = loreOf(species);
    return { id, species: speciesView(species), epithet: lore.epithet, rumour: lore.rumour, meeting: meetings.get(speciesId)!, failedThrows, chances: chancesFor(species.tier, failedThrows) };
  });
}
