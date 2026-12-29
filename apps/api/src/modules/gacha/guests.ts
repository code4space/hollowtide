import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import type { EncounterView, Meeting } from '@hollowtide/contracts';
import { attemptsFor, BASE_CHANCE, TRAIL_TRUST } from '../../content/capture.js';
import { natureOf } from '../../content/companions.js';
import { loreOf } from '../../content/lore.js';
import { getSpecies, speciesView } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { counters, creatures, encounters, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { seenKey } from '../journal/counters.js';
import { completed } from './approach.js';
import { chancesFor, partsOf, type Meet } from './odds.js';

const HERE: EncounterRow['status'][] = ['open', 'waiting'];

// The first one is being met, the others came with an old party
export const guestsOf = (db: Db | Tx, playerId: string): Promise<EncounterRow[]> => db.select().from(encounters)
  .where(and(eq(encounters.playerId, playerId), inArray(encounters.status, HERE))).orderBy(asc(encounters.createdAt), asc(encounters.id));

export async function meetingWith(db: Db | Tx, playerId: string, { speciesId }: EncounterRow, others: EncounterRow[]): Promise<Meeting> {
  const [own] = await db.select({ id: creatures.id }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt), eq(creatures.speciesId, speciesId))).limit(1);
  if (own) return 'crew';
  const [seen] = await db.select({ value: counters.value }).from(counters)
    .where(and(eq(counters.playerId, playerId), eq(counters.period, ''), eq(counters.key, seenKey(speciesId))));
  // Whoever stands here was counted on arrival
  const here = others.filter((guest) => guest.speciesId === speciesId).length;
  return (seen?.value ?? 0) > here ? 'known' : 'new';
}

export async function meetOf(db: Db | Tx, { loadout }: Pick<PlayerRow, 'loadout'>, guest: EncounterRow, kinds: number): Promise<Meet> {
  const { tier, elements } = getSpecies(guest.speciesId);
  const [lead] = loadout[0] ? await db.select({ speciesId: creatures.speciesId }).from(creatures).where(and(eq(creatures.id, loadout[0]), isNull(creatures.exiledAt))) : [];
  const company = lead !== undefined && getSpecies(lead.speciesId).elements.some((element) => elements.includes(element));
  return { tier, trust: guest.failedThrows + (guest.trail ? TRAIL_TRUST : 0), kinds, company };
}

// Guests of older days stay for one more
export const attemptsOf = ({ speciesId, failedThrows }: EncounterRow) => Math.max(attemptsFor(getSpecies(speciesId).tier), failedThrows + 1);
export function guestView(guest: EncounterRow, meet: Meet, meeting: Meeting): EncounterView {
  const { id, failedThrows, approach, trail, favoured } = guest;
  const species = getSpecies(guest.speciesId);
  const { epithet, rumour } = loreOf(species);
  return {
    id, species: speciesView(species), epithet, rumour, meeting, nature: natureOf(species), refusals: failedThrows,
    attempts: attemptsOf(guest), base: BASE_CHANCE[species.tier], parts: partsOf(meet), chances: chancesFor(meet), approach: completed(approach), trail, favoured,
    place: guest.place, grown: guest.grownLevel ? { level: guest.grownLevel } : null,
  };
}
