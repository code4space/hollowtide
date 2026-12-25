import { and, count, eq, isNull } from 'drizzle-orm';
import type { PlayerView, Role, SpeciesView } from '@hollowtide/contracts';
import { TRAINER_LEVEL_REWARD, trainerExpToNext } from '../../content/economy.js';
import { ISLANDS } from '../../content/islands.js';
import { SPECIES, speciesView } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, players, type PlayerRow } from '../../db/schema.js';
import { grantReward, readBalances } from '../../economy/ledger.js';
import { unauthorized, rejected } from '../../http/errors.js';
import { progressOn } from '../adventure/progress.js';
import { journalBadge } from '../journal/service.js';
import { addCreature, ownedTeam, viewOf } from '../roster/service.js';

const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
const LAST_ISLAND = ISLANDS.at(-1)!.id;
const STARTER_POOL = Map.groupBy(SPECIES.filter((s) => s.tier === 2 && s.evolvesFrom === null && s.evolvesTo.length > 0), (s) => s.role);

export async function playerView(db: Db | Tx, playerId: string): Promise<PlayerView> {
  const [player] = await db.select().from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const [total] = await db.select({ value: count() }).from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
  const balances = await readBalances(db, playerId);
  return {
    id: player.id, username: player.username, trainerLevel: player.trainerLevel, trainerExp: player.trainerExp,
    trainerExpToNext: trainerExpToNext(player.trainerLevel), balances, creatureCount: total!.value,
    needsStarter: !player.starterTaken, loadout: player.loadout, record: { wins: player.wins, losses: player.losses },
    towerBest: player.towerBest, storyFinished: (await progressOn(db, playerId, LAST_ISLAND)).completed, ...(await journalBadge(db, playerId, player.titleId)),
  };
}

// Same three options on every visit
export function starterOptions(playerId: string): SpeciesView[] {
  const seed = Number.parseInt(playerId.slice(0, 8), 16);
  return ROLES.map((role, i) => {
    const pool = STARTER_POOL.get(role)!;
    return speciesView(pool[(seed >>> (i * 5)) % pool.length]!);
  });
}

export const chooseStarter = (db: Db, playerId: string, speciesId: number) => withPlayer(db, playerId, async (tx, player) => {
  if (player.starterTaken) throw rejected('starter_taken', 'You already chose your first partner');
  if (!starterOptions(playerId).some((option) => option.id === speciesId)) throw rejected('invalid_starter', 'Pick one of the three partners');
  const { creature } = await addCreature(tx, playerId, speciesId, 'starter');
  await tx.update(players).set({ starterTaken: true, loadout: [creature.id] }).where(eq(players.id, playerId));
  return viewOf(tx, creature);
});

export const saveLoadout = (db: Db, playerId: string, ids: string[]) => withPlayer(db, playerId, async (tx) => {
  await ownedTeam(tx, playerId, ids);
  await tx.update(players).set({ loadout: ids }).where(eq(players.id, playerId));
  return playerView(tx, playerId);
});

export async function gainTrainerExp(tx: Tx, player: PlayerRow, gained: number) {
  let { trainerLevel: level } = player;
  let exp = player.trainerExp + gained;
  while (exp >= trainerExpToNext(level)) {
    exp -= trainerExpToNext(level);
    level += 1;
    await grantReward(tx, player.id, TRAINER_LEVEL_REWARD, 'trainer_level', `trainer-level:${level}`);
  }
  return { trainerLevel: level, trainerExp: exp };
}
