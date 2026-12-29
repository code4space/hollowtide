import { randomInt } from 'node:crypto';
import { and, desc, eq, isNull } from 'drizzle-orm';
import type { DuplicateView } from '@hollowtide/contracts';
import { DUPLICATE_DUST, DUPLICATE_STAR_LIMIT, duplicateShards, TEAM_SIZE } from '../../content/economy.js';
import { ECHOES, masteryGifts, masteryRank, masteryView } from '../../content/mastery.js';
import { GROWN_STAR } from '../../content/places.js';
import { getSpecies, youngest } from '../../content/species.js';
import { TEMPERAMENT_IDS } from '../../content/temperaments.js';
import type { Tx } from '../../db/client.js';
import { creatures, players, type CreatureRow } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { count, kinKey } from '../journal/counters.js';
import { gainEchoes, loadMarks } from './mastery.js';

export interface Added { creature: CreatureRow; duplicate: DuplicateView | null }

// New kinds only, so a team never holds two alike
async function joinTeam(tx: Tx, playerId: string, id: string) {
  const [player] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  if (player!.loadout.length < TEAM_SIZE) await tx.update(players).set({ loadout: [...player!.loadout, id] }).where(eq(players.id, playerId));
}

// Grown level is null for everybody who comes young
export async function addCreature(tx: Tx, playerId: string, speciesId: number, key: string, grownLevel: number | null = null): Promise<Added> {
  await count(tx, playerId, { [kinKey(speciesId)]: 1 });
  const [existing] = await tx.select().from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt), eq(creatures.speciesId, speciesId)))
    .orderBy(desc(creatures.star), desc(creatures.level)).limit(1);
  if (existing) return addDuplicate(tx, existing, key, grownLevel);
  const temperament = TEMPERAMENT_IDS[randomInt(TEMPERAMENT_IDS.length)]!;
  const grown = grownLevel === null ? {} : { level: grownLevel, star: GROWN_STAR, origin: 'grown' as const };
  const [created] = await tx.insert(creatures).values({ playerId, speciesId, temperament, ...grown }).returning();
  await joinTeam(tx, playerId, created!.id);
  return { creature: created!, duplicate: null };
}

async function addDuplicate(tx: Tx, { id, playerId, speciesId, star, level }: CreatureRow, key: string, grownLevel: number | null): Promise<Added> {
  const starGained = star < DUPLICATE_STAR_LIMIT;
  const shards = starGained ? 0 : duplicateShards(getSpecies(speciesId).tier);
  await grantReward(tx, playerId, { dust: DUPLICATE_DUST, shard: shards }, 'duplicate', key);
  await count(tx, playerId, { starsGained: starGained ? 1 : 0 });
  const family = youngest(getSpecies(speciesId)).id;
  const before = masteryRank((await loadMarks(tx, playerId))(family));
  const marks = await gainEchoes(tx, playerId, family, ECHOES.duplicate);
  const rankUp = masteryRank(marks) > before ? masteryGifts(marks).findLast(({ reached }) => reached) ?? null : null;
  // The one at home keeps everything, and catches up
  const learned = grownLevel !== null && grownLevel > level ? { from: level, to: grownLevel } : undefined;
  const [creature] = await tx.update(creatures).set({ star: starGained ? star + 1 : star, level: learned?.to ?? level }).where(eq(creatures.id, id)).returning();
  return { creature: creature!, duplicate: { starGained, shards, dust: DUPLICATE_DUST, echoes: ECHOES.duplicate, mastery: masteryView(family, marks), rankUp, ...(learned && { learned }) } };
}
