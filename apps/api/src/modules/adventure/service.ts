import { randomInt } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { AdventureStep, AdventureView, BattleStep, StartExpeditionBody } from '@hollowtide/contracts';
import { findIsland, getNode, ISLANDS, type IslandNode, type Outcome } from '../../content/islands.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { expeditions, type ExpeditionMember, type ExpeditionRow, type PlayerRow } from '../../db/schema.js';
import { combined, grantReward } from '../../economy/ledger.js';
import { buildFight } from '../../engine/enemies.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
import type { Random } from '../gacha/odds.js';
import { companions, rested } from '../journey/team.js';
import { battleSetup } from '../roster/creature.js';
import { ownedTeam } from '../roster/service.js';
import { allProgress, clearNode, progressOn, updateExpedition } from './progress.js';
import { afterOutcome, arriveAt, hasWalked, lockedBy, pathsFrom, tripOf } from './travel.js';
import { expeditionView, islandView, lockedIslandView } from './view.js';

const LOWEST_HEALTH = 0.05;
const RESTED = 'Your team is rested, and every item is back in the bag.';

async function activeExpedition(db: Db | Tx, playerId: string): Promise<ExpeditionRow | null> {
  const [row] = await db.select().from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active')));
  return row ?? null;
}

export async function adventureView(db: Db | Tx, playerId: string): Promise<AdventureView> {
  const expedition = await activeExpedition(db, playerId);
  const progress = await allProgress(db, playerId);
  return {
    islands: ISLANDS.map((island) => {
      const lock = lockedBy(island, (id) => progress(id).completed);
      return lock ? lockedIslandView(island, lock) : islandView(island, progress(island.id), expedition?.islandId === island.id ? expedition : null);
    }),
    expedition: expedition && expeditionView(expedition, progress(expedition.islandId), await companions(db, expedition.team)),
  };
}

const stepOf = async (tx: Tx, playerId: string, result: AdventureStep['result'] = null, battle: BattleStep | null = null): Promise<AdventureStep> =>
  ({ adventure: await adventureView(tx, playerId), battle, result });

export const startExpedition = (db: Db, playerId: string, { islandId, campId, creatureIds }: StartExpeditionBody) => withPlayer(db, playerId, async (tx) => {
  if (await activeExpedition(tx, playerId)) throw conflict('expedition_active', 'You are already on an expedition');
  const island = findIsland(islandId);
  if (!island) throw notFound('That island is not on the map');
  const progress = await allProgress(tx, playerId);
  const lock = lockedBy(island, (id) => progress(id).completed);
  if (lock) throw rejected('island_locked', `Finish ${lock.name} first`);
  if (campId !== null && (!progress(islandId).cleared.includes(campId) || getNode(islandId, campId).kind !== 'camp')) throw rejected('camp_not_reached', 'You have not reached that camp yet');
  await ownedTeam(tx, playerId, creatureIds);
  await tx.insert(expeditions).values({ playerId, islandId, nodeId: campId, team: creatureIds.map(rested) });
  return stepOf(tx, playerId);
});

export const moveExpedition = (db: Db, random: Random, playerId: string, id: string, nodeId: string) => withPlayer(db, playerId, async (tx, player) => {
  const expedition = await loadActive(tx, playerId, id);
  const path = pathsFrom(expedition, await progressOn(tx, playerId, expedition.islandId)).find(({ node }) => node.id === nodeId);
  if (!path) throw conflict('not_reachable', 'You cannot go there from here');
  if (path.barrier) throw conflict('path_blocked', path.barrier);
  const { node } = path;
  const settled = hasWalked(tripOf(expedition), nodeId);
  const arrived = await arrive(tx, expedition, node, settled);
  if (settled) return stepOf(tx, playerId, node.kind === 'camp' ? { text: RESTED, balances: {} } : null);
  if (node.fight) return enterFight(tx, random, player, arrived, node);
  if (node.choices) return stepOf(tx, playerId);
  const { balances, story } = await clearNode(tx, arrived, node);
  return stepOf(tx, playerId, { text: node.kind === 'camp' ? RESTED : story.map(({ text }) => text).join(' '), balances });
});

async function arrive(tx: Tx, expedition: ExpeditionRow, node: IslandNode, settled: boolean): Promise<ExpeditionRow> {
  const { trip, burn } = arriveAt(findIsland(expedition.islandId)!, node, tripOf(expedition));
  const team = expedition.team.map((member) => (node.kind === 'camp' ? rested(member.creatureId) : shifted(member, -burn)));
  // Vanes can be turned again and again
  const asks = node.kind === 'vane' || (!settled && Boolean(node.fight ?? node.choices));
  return updateExpedition(tx, expedition.id, { nodeId: node.id, resolved: !asks, team, travel: trip });
}

async function enterFight(tx: Tx, random: Random, player: PlayerRow, expedition: ExpeditionRow, node: IslandNode): Promise<AdventureStep> {
  const team = (await companions(tx, expedition.team)).filter(({ member }) => member.health > 0)
    .map(({ member, row }) => ({ ...battleSetup(row), health: member.health, usedItems: member.usedItems }));
  if (!team.length) throw rejected('no_team', 'Nobody on this team can fight. Leave and start again from a camp');
  const fight = node.fight!;
  const battle = await openBattle(tx, random, player, {
    mode: 'adventure', expeditionId: expedition.id, islandId: expedition.islandId, team, foes: buildFight({ rng: randomInt(2 ** 31) }, fight, team.length), grade: fight.grade, boss: fight.boss?.rule, weather: fight.weather,
  });
  return stepOf(tx, player.id, null, battle);
}

export const chooseOption = (db: Db, random: Random, playerId: string, id: string, choiceId: string) => withPlayer(db, playerId, async (tx) => {
  const expedition = await loadActive(tx, playerId, id);
  const node = expedition.nodeId === null ? null : getNode(expedition.islandId, expedition.nodeId);
  const choice = !expedition.resolved && node?.choices?.find((option) => option.id === choiceId);
  if (!choice) throw conflict('no_choice', 'There is nothing to decide here');
  const outcome = rollOutcome(choice.outcomes, random() * 100);
  const trip = tripOf(expedition);
  const moved = await updateExpedition(tx, id, {
    resolved: true, team: expedition.team.map((member) => shifted(member, outcome.health ?? 0)), travel: afterOutcome(findIsland(expedition.islandId)!, trip, outcome),
  });
  if (hasWalked(trip, node!.id)) return stepOf(tx, playerId, { text: outcome.text, balances: {} });
  const found = outcome.reward ?? {};
  if (!(await grantReward(tx, playerId, found, 'adventure', `expedition:${id}:${node!.id}:find`))) throw conflict('already_rewarded', 'You already searched here');
  const { balances } = await clearNode(tx, moved, node!, outcome.reveals);
  return stepOf(tx, playerId, { text: outcome.text, balances: combined(found, balances) });
});

export function rollOutcome(outcomes: Outcome[], roll: number): Outcome {
  let passed = 0;
  return outcomes.find((outcome) => roll < (passed += outcome.chance)) ?? outcomes.at(-1)!;
}

// Fainted members only wake at camps
export function shifted(member: ExpeditionMember, change: number): ExpeditionMember {
  const floor = Math.min(member.health, LOWEST_HEALTH);
  return member.health > 0 ? { ...member, health: Math.min(1, Math.max(floor, member.health + change)) } : member;
}

export const leaveExpedition = (db: Db, playerId: string, id: string) => withPlayer(db, playerId, async (tx) => {
  const expedition = await loadActive(tx, playerId, id);
  const fighting = !expedition.resolved && getNode(expedition.islandId, expedition.nodeId!).fight;
  if (fighting) throw conflict('battle_active', 'Finish or forfeit your battle first');
  await updateExpedition(tx, id, { status: 'left' });
  return stepOf(tx, playerId);
});

async function loadActive(tx: Tx, playerId: string, id: string): Promise<ExpeditionRow> {
  const [row] = await tx.select().from(expeditions).where(and(eq(expeditions.id, id), eq(expeditions.playerId, playerId)));
  if (!row) throw notFound('Expedition not found');
  if (row.status !== 'active') throw conflict('expedition_over', 'This expedition is over');
  return row;
}
