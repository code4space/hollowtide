import { and, eq } from 'drizzle-orm';
import type { Charm, GachaState, ThrowResult } from '@hollowtide/contracts';
import { RARE_GUARANTEE, RARE_TIER } from '../../content/economy.js';
import { getSpecies, speciesView } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { encounters, players } from '../../db/schema.js';
import { readBalances, spend } from '../../economy/ledger.js';
import { conflict, rejected, unauthorized } from '../../http/errors.js';
import { count, seenKey } from '../journal/counters.js';
import { addCreature, viewOf } from '../roster/service.js';
import { catchChance, catches, chancesFor, rollEncounter, type Random } from './odds.js';

const openEncounter = async (db: Db | Tx, playerId: string) =>
  (await db.select().from(encounters).where(and(eq(encounters.playerId, playerId), eq(encounters.status, 'open'))))[0] ?? null;

export async function gachaState(db: Db | Tx, playerId: string): Promise<GachaState> {
  const [player] = await db.select({ drawsSinceRare: players.drawsSinceRare }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const open = await openEncounter(db, playerId);
  const balances = await readBalances(db, playerId);
  const species = open && getSpecies(open.speciesId);
  return {
    encounter: open && species ? { id: open.id, species: speciesView(species), failedThrows: open.failedThrows, chances: chancesFor(species.tier, open.failedThrows) } : null,
    balances, pity: { drawsSinceRare: player.drawsSinceRare, guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER },
  };
}

export const drawEncounter = (db: Db, random: Random, playerId: string, currentId: string | null) => withPlayer(db, playerId, async (tx, player) => {
  if (!player.starterTaken) throw rejected('starter_needed', 'Choose your first partner before drawing');
  const open = await openEncounter(tx, playerId);
  if ((open?.id ?? null) !== currentId) throw conflict('encounter_changed', 'This encounter has already moved on');
  if (open) await tx.update(encounters).set({ status: 'skipped' }).where(eq(encounters.id, open.id));
  const { species, drawsSinceRare } = rollEncounter(random, player.drawsSinceRare);
  const [created] = await tx.insert(encounters).values({ playerId, speciesId: species.id }).returning();
  await spend(tx, playerId, 'draw', 1, 'draw', `draw:${created!.id}`);
  await count(tx, playerId, { draws: 1, [seenKey(species.id)]: 1 });
  await tx.update(players).set({ drawsSinceRare }).where(eq(players.id, playerId));
  return gachaState(tx, playerId);
});

export const throwCharm = (db: Db, random: Random, playerId: string, encounterId: string, charm: Charm): Promise<ThrowResult> => withPlayer(db, playerId, async (tx) => {
  const open = await openEncounter(tx, playerId);
  if (open?.id !== encounterId) throw conflict('encounter_changed', 'This encounter has already moved on');
  const { tier } = getSpecies(open.speciesId);
  await spend(tx, playerId, charm, 1, 'throw', `throw:${encounterId}:${open.failedThrows}`);
  const chance = catchChance(tier, charm, open.failedThrows);
  if (!catches(random, chance)) {
    await tx.update(encounters).set({ failedThrows: open.failedThrows + 1 }).where(eq(encounters.id, encounterId));
    return { caught: false, chance, creature: null, duplicate: null, state: await gachaState(tx, playerId) };
  }
  await count(tx, playerId, { befriended: 1, moonCharmsUsed: charm === 'moon' ? 1 : 0 });
  await tx.update(encounters).set({ status: 'caught' }).where(eq(encounters.id, encounterId));
  const { creature, duplicate } = await addCreature(tx, playerId, open.speciesId, `catch:${encounterId}`);
  return { caught: true, chance, creature: await viewOf(tx, creature), duplicate, state: await gachaState(tx, playerId) };
});
