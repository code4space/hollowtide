import { eq, inArray, sql } from 'drizzle-orm';
import type { DrawBody, GachaState, ThrowBody, ThrowResult } from '@hollowtide/contracts';
import { PARTY_SIZE, RARE_GUARANTEE, RARE_TIER } from '../../content/economy.js';
import { getSpecies } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { encounters, players } from '../../db/schema.js';
import { readBalances, spend } from '../../economy/ledger.js';
import { conflict, rejected, unauthorized } from '../../http/errors.js';
import { count, seenKey } from '../journal/counters.js';
import { addCreature, viewOf } from '../roster/service.js';
import { guestsOf, guestViews } from './guests.js';
import { catchChance, catches, rollEncounter, type Random } from './odds.js';

export { visitorsPage } from './visitors.js';

const movedOn = () => conflict('encounter_changed', 'This encounter has already moved on');

export async function gachaState(db: Db | Tx, playerId: string): Promise<GachaState> {
  const [player] = await db.select({ drawsSinceRare: players.drawsSinceRare }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const guests = await guestViews(db, playerId);
  return {
    encounter: guests[0] ?? null, guests, balances: await readBalances(db, playerId),
    pity: { drawsSinceRare: player.drawsSinceRare, guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER }, partySize: PARTY_SIZE,
  };
}

interface Arrival { place: number; party: boolean; since: number }
// One ordinary draw. Returns the draws since the last rare guest
async function drawOne(tx: Tx, random: Random, playerId: string, { place, party, since }: Arrival) {
  const { species, drawsSinceRare } = rollEncounter(random, since);
  const [created] = await tx.insert(encounters).values({
    playerId, speciesId: species.id, status: party ? 'waiting' : 'open',
    // now() stands still inside a transaction
    createdAt: sql`now() + ${place} * interval '1 millisecond'`,
  }).returning();
  await spend(tx, playerId, 'draw', 1, 'draw', `draw:${created!.id}`);
  await count(tx, playerId, { draws: 1, [seenKey(species.id)]: 1 });
  return drawsSinceRare;
}

export const drawGuests = (db: Db, random: Random, playerId: string, { currentEncounterId, party = false }: DrawBody) => withPlayer(db, playerId, async (tx, player) => {
  if (!player.starterTaken) throw rejected('starter_needed', 'Choose your first partner before drawing');
  const here = await guestsOf(tx, playerId);
  if ((here[0]?.id ?? null) !== currentEncounterId) throw movedOn();
  if (here.length) await tx.update(encounters).set({ status: 'skipped' }).where(inArray(encounters.id, here.map(({ id }) => id)));
  let since = player.drawsSinceRare;
  for (let place = 0; place < (party ? PARTY_SIZE : 1); place++) since = await drawOne(tx, random, playerId, { place, party, since });
  await tx.update(players).set({ drawsSinceRare: since }).where(eq(players.id, playerId));
  return gachaState(tx, playerId);
});

export const throwCharm = (db: Db, random: Random, playerId: string, { encounterId, charm, failedThrows }: ThrowBody): Promise<ThrowResult> => withPlayer(db, playerId, async (tx) => {
  const guest = (await guestsOf(tx, playerId)).find(({ id }) => id === encounterId);
  if (!guest || (failedThrows ?? guest.failedThrows) !== guest.failedThrows) throw movedOn();
  const { tier } = getSpecies(guest.speciesId);
  await spend(tx, playerId, charm, 1, 'throw', `throw:${encounterId}:${guest.failedThrows}`);
  const chance = catchChance(tier, charm, guest.failedThrows);
  if (!catches(random, chance)) {
    await tx.update(encounters).set({ failedThrows: guest.failedThrows + 1 }).where(eq(encounters.id, encounterId));
    return { caught: false, chance, creature: null, duplicate: null, state: await gachaState(tx, playerId) };
  }
  await count(tx, playerId, { befriended: 1, moonCharmsUsed: charm === 'moon' ? 1 : 0 });
  await tx.update(encounters).set({ status: 'caught' }).where(eq(encounters.id, encounterId));
  const { creature, duplicate } = await addCreature(tx, playerId, guest.speciesId, `catch:${encounterId}`);
  return { caught: true, chance, creature: await viewOf(tx, creature), duplicate, state: await gachaState(tx, playerId) };
});
