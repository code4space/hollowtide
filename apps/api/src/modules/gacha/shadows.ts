import { eq } from 'drizzle-orm';
import type { GachaState, ShadowView } from '@hollowtide/contracts';
import { favouredOn } from '../../content/capture.js';
import { loreOf } from '../../content/lore.js';
import { getSpecies, spriteOf } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { encounters, type EncounterRow } from '../../db/schema.js';
import { dayOf } from '../journal/calendar.js';
import { count, seenKey } from '../journal/counters.js';
import { meetingWith } from './guests.js';

type Index = ShadowView['index'];

async function shadowView(db: Db | Tx, playerId: string, speciesId: number, index: Index): Promise<ShadowView> {
  const species = getSpecies(speciesId);
  // The rumour never says a name
  return { index, elements: species.elements, sprite: spriteOf(species), meeting: await meetingWith(db, playerId, speciesId), hint: loreOf(species).rumour };
}
export async function shadowsView(db: Db | Tx, { id, playerId, speciesId, shadows }: EncounterRow): Promise<GachaState['shadows']> {
  if (!shadows) return null;
  const [left, right] = shadows as [number, number];
  return { id, tier: getSpecies(speciesId).tier, options: [await shadowView(db, playerId, left, 0), await shadowView(db, playerId, right, 1)] };
}

// The other one goes back down
export async function callUp(tx: Tx, guest: EncounterRow, index: Index): Promise<EncounterRow> {
  const speciesId = guest.shadows![index]!;
  const { elements } = getSpecies(speciesId);
  const favoured = favouredOn(dayOf(guest.createdAt).index).some((element) => elements.includes(element));
  const [called] = await tx.update(encounters).set({ speciesId, shadows: null, trail: guest.trail && speciesId === guest.speciesId, favoured }).where(eq(encounters.id, guest.id)).returning();
  await count(tx, guest.playerId, { [seenKey(speciesId)]: 1 });
  return called!;
}
