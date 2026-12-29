import { eq } from 'drizzle-orm';
import type { Charm, GachaState, LensBody, LookAroundResult, PlaceBody, PlaceId } from '@hollowtide/contracts';
import { LOOK, placeNamed } from '../../content/places.js';
import { HOLLOW_TALES } from '../../content/tales/hollows.js';
import { TREAT_IDS } from '../../content/treats.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { players, type PlayerRow } from '../../db/schema.js';
import { grantReward, type Amounts } from '../../economy/ledger.js';
import { between, chance, pick } from '../../engine/rng.js';
import { conflict, rejected } from '../../http/errors.js';
import { luckOf } from '../bond/mood.js';
import { requireFeature } from '../guide/progress.js';
import { dayOf } from '../journal/calendar.js';
import { onceToday } from '../journal/counters.js';
import { guestsOf, shadowsWait } from './guests.js';
import { HOME, lookKey, OPENED_BY } from './places.js';
import { gachaState } from './state.js';

const FOREVER = '';

// Returns the hollow when it is the first visit
export async function walkTo(tx: Tx, playerId: string, place: PlaceId): Promise<PlaceId | null> {
  await requireFeature(tx, playerId, OPENED_BY[place]);
  await tx.update(players).set({ place }).where(eq(players.id, playerId));
  return place !== HOME && await onceToday(tx, playerId, `arrived:${place}`, FOREVER) ? place : null;
}
export const goToPlace = (db: Db, playerId: string, { place }: PlaceBody): Promise<GachaState> => withPlayer(db, playerId, async (tx, player) => {
  if (player.place === place) return gachaState(tx, playerId);
  const [guest] = await guestsOf(tx, playerId);
  if (guest?.shadows) throw shadowsWait();
  if (guest) throw conflict('guest_waits', 'Somebody came all this way to see you. The other hollows can wait');
  return gachaState(tx, playerId, await walkTo(tx, playerId, place));
});

export const pointLens = (db: Db, playerId: string, { element }: LensBody): Promise<GachaState> => withPlayer(db, playerId, async (tx, { place }) => {
  if (placeNamed(place).habit.id !== 'lens') throw rejected('no_lens', 'The lens stands at the Broken Orrery');
  await tx.update(players).set({ lens: element }).where(eq(players.id, playerId));
  return gachaState(tx, playerId);
});

// The same for one player all day long
export function findsAt({ id }: Pick<PlayerRow, 'id'>, dayId: string, place: PlaceId): Amounts {
  const luck = luckOf(id, dayId, lookKey(place));
  const charm: Charm = pick(luck, LOOK.charms);
  return {
    [pick(luck, TREAT_IDS)]: 1, dust: Math.floor(between(luck, LOOK.dust.least, LOOK.dust.most + 1)),
    ...(chance(luck, LOOK.notes) && { notes: 1 }), ...(chance(luck, LOOK.charm) && { [charm]: 1 }),
  };
}
export const lookAround = (db: Db, playerId: string): Promise<LookAroundResult> => withPlayer(db, playerId, async (tx, player) => {
  const { place } = player;
  const day = dayOf();
  if (!(await onceToday(tx, playerId, lookKey(place), day.id))) throw conflict('already_looked', 'You have looked under everything here. Tomorrow there will be something else');
  const balances = findsAt(player, day.id, place);
  await grantReward(tx, playerId, balances, 'hollow', `${lookKey(place)}:${day.id}`);
  const { finds } = HOLLOW_TALES[place];
  return { text: finds[day.index % finds.length]!, balances, state: await gachaState(tx, playerId) };
});
