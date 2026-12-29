import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { AffinityRank, EncounterView, Meeting } from '@hollowtide/contracts';
import { rankOf } from '../../content/affinity.js';
import { attemptsFor, BASE_CHANCE, TRAIL_TRUST } from '../../content/capture.js';
import { natureOf } from '../../content/companions.js';
import { loreOf } from '../../content/lore.js';
import { PATIENCE, placeNamed } from '../../content/places.js';
import { familyOf, getSpecies, speciesView, type Species } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { counters, creatures, encounters, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { conflict } from '../../http/errors.js';
import { seenKey } from '../journal/counters.js';
import { completed } from './approach.js';
import { chancesFor, partsOf, type Meet } from './odds.js';

const HERE: EncounterRow['status'][] = ['open', 'waiting'];

export const movedOn = () => conflict('encounter_changed', 'This encounter has already moved on');
export const shadowsWait = () => conflict('shadows_wait', 'Two of them are looking up at you. Call one first');

// The first one is being met, the others came with an old party
export const guestsOf = (db: Db | Tx, playerId: string): Promise<EncounterRow[]> => db.select().from(encounters)
  .where(and(eq(encounters.playerId, playerId), inArray(encounters.status, HERE))).orderBy(asc(encounters.createdAt), asc(encounters.id));

// Counted is how many of its kind stand here, each of them seen on arrival
export async function meetingWith(db: Db | Tx, playerId: string, speciesId: number, counted = 0): Promise<Meeting> {
  const [own] = await db.select({ id: creatures.id }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt), eq(creatures.speciesId, speciesId))).limit(1);
  if (own) return 'crew';
  const [seen] = await db.select({ value: counters.value }).from(counters)
    .where(and(eq(counters.playerId, playerId), eq(counters.period, ''), eq(counters.key, seenKey(speciesId))));
  return (seen?.value ?? 0) > counted ? 'known' : 'new';
}
export const meetingOf = (db: Db | Tx, { playerId, speciesId }: EncounterRow, guests: EncounterRow[]) =>
  meetingWith(db, playerId, speciesId, guests.filter((guest) => guest.speciesId === speciesId && !guest.shadows).length);

// How close the closest of its family is, null when there is nobody
export async function closestKin(db: Db | Tx, playerId: string, species: Species): Promise<AffinityRank | null> {
  const [friend] = await db.select({ affinity: creatures.affinity }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt), inArray(creatures.speciesId, familyOf(species).map(({ id }) => id)))).orderBy(desc(creatures.affinity)).limit(1);
  return friend ? rankOf(friend.affinity) : null;
}
export async function meetOf(db: Db | Tx, { loadout }: Pick<PlayerRow, 'loadout'>, guest: EncounterRow, kinds: number): Promise<Meet> {
  const species = getSpecies(guest.speciesId);
  const [lead] = loadout[0] ? await db.select({ speciesId: creatures.speciesId }).from(creatures).where(and(eq(creatures.id, loadout[0]), isNull(creatures.exiledAt))) : [];
  const company = lead !== undefined && getSpecies(lead.speciesId).elements.some((element) => species.elements.includes(element));
  return { tier: species.tier, trust: guest.failedThrows + (guest.trail ? TRAIL_TRUST : 0), kinds, company, kin: await closestKin(db, guest.playerId, species) };
}

const patienceAt = ({ place }: EncounterRow) => (placeNamed(place).habit.id === 'patience' ? PATIENCE : 0);
// Guests of older days stay for one more
export const attemptsOf = (guest: EncounterRow) => Math.max(attemptsFor(getSpecies(guest.speciesId).tier) + patienceAt(guest), guest.failedThrows + 1);
export function guestView(guest: EncounterRow, meet: Meet, meeting: Meeting, befriended: boolean): EncounterView {
  const { id, failedThrows, approach, trail, favoured, place, grownLevel } = guest;
  const species = getSpecies(guest.speciesId);
  const { epithet, rumour } = loreOf(species);
  return {
    id, species: speciesView(species), epithet, rumour, meeting, befriended, nature: natureOf(species), refusals: failedThrows,
    attempts: attemptsOf(guest), base: BASE_CHANCE[species.tier], parts: partsOf(meet), chances: chancesFor(meet), approach: completed(approach), trail, favoured,
    place, grown: grownLevel === null ? null : { level: grownLevel },
  };
}
