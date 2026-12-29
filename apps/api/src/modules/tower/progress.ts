import { randomInt } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { AMBER_FINDS } from '../../content/amber.js';
import { firstClear, foundFirst, foundWeekly, MILESTONES, mothOn, seasonClear, type FloorKind } from '../../content/tower.js';
import type { StoryLine } from '@hollowtide/contracts';
import type { Tx } from '../../db/client.js';
import { players, towerRuns, type TowerRunRow } from '../../db/schema.js';
import { grantReward, type Amounts } from '../../economy/ledger.js';
import type { BattleState } from '../../engine/types.js';
import { count } from '../journal/counters.js';
import { companions } from '../journey/team.js';
import { keepBest } from './board.js';
import { rollOffers } from './boons.js';
import { kindOf } from './floors.js';
import { isPast, updateRun } from './run.js';
import { afterFloor } from './team.js';

interface FloorResult { balances: Amounts; story: StoryLine[] }

export async function settleTowerBattle(tx: Tx, towerRunId: string, state: BattleState): Promise<FloorResult> {
  const [run] = await tx.select().from(towerRuns).where(eq(towerRuns.id, towerRunId));
  if (state.winner === 0) return clearFloor(tx, run!, state);
  await updateRun(tx, towerRunId, { status: 'ended' });
  return { balances: {}, story: [] };
}

async function clearFloor(tx: Tx, { id, playerId, season, floor, boons, ...run }: TowerRunRow, state: BattleState): Promise<FloorResult> {
  const kind = kindOf(floor);
  const party = await companions(tx, run.team);
  const team = afterFloor(party.map(({ member }) => member), state, kind, boons);
  const rounds = run.rounds + state.round;
  const next = isPast(season) ? { status: 'ended' as const } : { offers: rollOffers({ rng: randomInt(2 ** 31) }, { boons, team }) };
  await updateRun(tx, id, { floor: floor + 1, rounds, team, ...next });
  await keepBest(tx, { playerId, season, floor, rounds, speciesId: party[0]!.row.speciesId });
  await tx.update(players).set({ towerBest: sql`greatest(${players.towerBest}, ${floor})` }).where(eq(players.id, playerId));
  await count(tx, playerId, { towerFloors: 1 });
  return payFloor(tx, playerId, season, floor, kind, state);
}

async function payFloor(tx: Tx, playerId: string, season: string, floor: number, kind: FloorKind, { boss }: BattleState): Promise<FloorResult> {
  const balances: Amounts = {};
  const pay = async (key: string, amounts: Amounts) => {
    const paid = await grantReward(tx, playerId, amounts, 'tower', `tower:${key}`);
    if (paid) for (const [resource, amount] of Object.entries(amounts) as [keyof Amounts, number][]) balances[resource] = (balances[resource] ?? 0) + amount;
    return paid;
  };
  // Own keys, floors of older saves are paid without them
  if (await pay(`first:${floor}`, firstClear(floor, kind))) {
    await pay(`found:${floor}`, foundFirst(kind));
    await count(tx, playerId, { [AMBER_FINDS.spire]: Number(kind === 'boss') });
  }
  if (await pay(`${season}:${floor}`, seasonClear(kind))) await pay(`found:${season}:${floor}`, foundWeekly(kind));
  const milestone = MILESTONES.find((each) => each.floor === floor);
  const reached = milestone && (await pay(`milestone:${floor}`, milestone.reward));
  return { balances, story: [...(reached ? [milestone.story] : []), ...(boss ? [mothOn(boss.rule, floor)] : [])] };
}
