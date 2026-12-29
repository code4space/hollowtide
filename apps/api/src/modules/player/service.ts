import { and, count, eq, isNull } from 'drizzle-orm';
import type { PlayerView, Role, SpeciesView } from '@hollowtide/contracts';
import { STARTER_PANTRY, TRAINER_LEVEL_REWARD, trainerExpToNext } from '../../content/economy.js';
import { ISLANDS } from '../../content/islands.js';
import { speciesView, WILD_SPECIES } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, players, type PlayerRow } from '../../db/schema.js';
import { grantReward, readBalances } from '../../economy/ledger.js';
import { unauthorized, rejected } from '../../http/errors.js';
import { titleName } from '../../content/titles.js';
import { flagNamed } from '../deep/progress.js';
import { advance, journeyView } from '../guide/progress.js';
import { goalsReady } from '../journal/service.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { addCreature } from '../roster/join.js';
import { teamAtHome, viewOf } from '../roster/service.js';

const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
const LAST_ISLAND = ISLANDS.at(-1)!.id;
const STARTER_POOL = Map.groupBy(WILD_SPECIES.filter((s) => s.tier === 2 && s.evolvesFrom === null && s.evolvesTo.length > 0), (s) => s.role);

export async function playerView(db: Db | Tx, playerId: string): Promise<PlayerView> {
  const [player] = await db.select().from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const [total] = await db.select({ value: count() }).from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
  const balances = await readBalances(db, playerId);
  const snapshot = await loadSnapshot(db, playerId);
  const step = await advance(db, playerId, snapshot.journeyStep, snapshot.facts);
  return {
    id: player.id, username: player.username, trainerLevel: player.trainerLevel, trainerExp: player.trainerExp,
    trainerExpToNext: trainerExpToNext(player.trainerLevel), balances, creatureCount: total!.value,
    needsStarter: !player.starterTaken, loadout: player.loadout, record: { wins: player.wins, losses: player.losses },
    towerBest: player.towerBest, storyFinished: snapshot.facts.finished(LAST_ISLAND), title: titleName(player.titleId), flag: flagNamed(player.flag),
    goalsReady: goalsReady(snapshot), journey: journeyView(step, snapshot.facts),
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
  await grantReward(tx, playerId, STARTER_PANTRY, 'starter', 'starter-pantry');
  await tx.update(players).set({ starterTaken: true }).where(eq(players.id, playerId));
  return viewOf(tx, creature);
});

export const saveLoadout = (db: Db, playerId: string, ids: string[]) => withPlayer(db, playerId, async (tx) => {
  await teamAtHome(tx, playerId, ids);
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
