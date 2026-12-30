import { randomInt } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { AdventureStep, AdventureView, AffinityRank, BattleStep, NatureId, StartExpeditionBody } from '@hollowtide/contracts';
import { rankOf } from '../../content/affinity.js';
import { TEAM_SIZE } from '../../content/economy.js';
import { findIsland, getNode, ISLANDS, type IslandNode, type Outcome } from '../../content/islands.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { expeditions, players, type ExpeditionMember, type ExpeditionRow, type PlayerRow } from '../../db/schema.js';
import { combined, grantReward, type Amounts } from '../../economy/ledger.js';
import { buildFight } from '../../engine/enemies.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
import { afterLanding } from '../bond/grow.js';
import { keepBond } from '../bond/service.js';
import { discover } from '../cove/finds.js';
import type { Random } from '../gacha/odds.js';
import { companions, rested, type Companion } from '../journey/team.js';
import { battleSetup } from '../roster/creature.js';
import { teamAtHome } from '../roster/service.js';
import { knackLine, leadOf, offGuard, playsAgain, pocketed, quietHeal, seenAhead, sneaksUp, softened, spent } from './knacks.js';
import { allProgress, clearNode, progressOn, updateExpedition } from './progress.js';
import { afterOutcome, arriveAt, hasWalked, lockedBy, pathsFrom, tripOf } from './travel.js';
import { expeditionView, islandView, lockedIslandView } from './view.js';

const LOWEST_HEALTH = 0.05;
const RESTED = 'Your team is rested, and every item is back in the bag.';

async function activeExpedition(db: Db | Tx, playerId: string): Promise<ExpeditionRow | null> {
  const [row] = await db.select().from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active')));
  return row ?? null;
}

async function loadoutOf(db: Db | Tx, playerId: string): Promise<string[]> {
  const [player] = await db.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  return player?.loadout ?? [];
}

export async function adventureView(db: Db | Tx, playerId: string): Promise<AdventureView> {
  const expedition = await activeExpedition(db, playerId);
  const progress = await allProgress(db, playerId);
  const team = await companions(db, expedition ? expedition.team : (await loadoutOf(db, playerId)).map(rested));
  const setups = team.map(({ row }) => battleSetup(row));
  const ahead = expedition ? seenAhead(leadOf(team), expedition, progress(expedition.islandId)) : [];
  return {
    islands: ISLANDS.map((island) => {
      const lock = lockedBy(island, (id) => progress(id).completed);
      return lock ? lockedIslandView(island, lock) : islandView(island, progress(island.id), expedition?.islandId === island.id ? expedition : null, ahead, setups);
    }),
    expedition: expedition && expeditionView(expedition, progress(expedition.islandId), team),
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
  const team = await teamAtHome(tx, playerId, creatureIds);
  for (const row of team) await keepBond(tx, row, afterLanding(row, island.id));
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
  const team = await companions(tx, expedition.team);
  const lead = leadOf(team);
  const arrived = await arrive(tx, expedition, node, settled, lead);
  const find = await lookAround(tx, arrived, node, team);
  const rest = !settled && quietHeal(lead, node) > 0 ? knackLine('sleepy', 'nobody was in a hurry, and everybody feels a little better.') : null;
  const found = find && { text: find.text, balances: {}, find, knack: rest };
  if (settled) return stepOf(tx, playerId, found ?? (node.kind === 'camp' ? { text: RESTED, balances: {}, find, knack: null } : null));
  if (node.fight) return { ...await enterFight(tx, random, player, arrived, node, lead), result: found };
  if (node.choices) return stepOf(tx, playerId, found);
  const { balances, story } = await clearNode(tx, arrived, node);
  const extra = await emptyPockets(tx, arrived, node, pocketed(lead, balances, random));
  return stepOf(tx, playerId, { text: node.kind === 'camp' ? RESTED : story.map(({ text }) => text).join(' '), balances: combined(balances, extra), find, knack: pocketLine(extra) ?? rest });
});

const pocketLine = (extra: Amounts) => (Object.keys(extra).length ? knackLine('mischievous', 'it comes back with something in its cheeks, and will not say from where.') : null);
async function emptyPockets(tx: Tx, { id, playerId }: ExpeditionRow, node: IslandNode, extra: Amounts): Promise<Amounts> {
  return (await grantReward(tx, playerId, extra, 'adventure', `expedition:${id}:${node.id}:pockets`)) ? extra : {};
}

async function lookAround(tx: Tx, { playerId, islandId }: ExpeditionRow, { id: node }: IslandNode, team: Companion[]) {
  const closest = Math.max(0, ...team.map(({ row }) => rankOf(row.affinity))) as AffinityRank;
  return discover(tx, playerId, { island: islandId, node }, closest);
}

async function arrive(tx: Tx, expedition: ExpeditionRow, node: IslandNode, settled: boolean, lead: NatureId | null): Promise<ExpeditionRow> {
  const { trip, burn } = arriveAt(findIsland(expedition.islandId)!, node, tripOf(expedition));
  const team = expedition.team.map((member) => (node.kind === 'camp' ? rested(member.creatureId) : shifted(member, softened(lead, -burn) + (settled ? 0 : quietHeal(lead, node)))));
  // Vanes can be turned again and again
  const asks = node.kind === 'vane' || (!settled && Boolean(node.fight ?? node.choices));
  return updateExpedition(tx, expedition.id, { nodeId: node.id, resolved: !asks, team, travel: trip });
}

async function enterFight(tx: Tx, random: Random, player: PlayerRow, expedition: ExpeditionRow, node: IslandNode, lead: NatureId | null): Promise<AdventureStep> {
  const team = (await companions(tx, expedition.team)).filter(({ member }) => member.health > 0)
    .map(({ member, row }) => ({ ...battleSetup(row), health: member.health }));
  if (!team.length) throw rejected('no_team', 'Nobody on this team can fight. Leave and start again from a camp');
  const fight = node.fight!;
  const trip = tripOf(expedition);
  const sneaking = sneaksUp(lead, trip, node);
  if (sneaking) await updateExpedition(tx, expedition.id, { travel: spent(trip) });
  const foes = buildFight({ rng: randomInt(2 ** 31) }, fight, team);
  const battle = await openBattle(tx, random, player, {
    mode: 'adventure', expeditionId: expedition.id, islandId: expedition.islandId, team, foes: sneaking ? offGuard(foes) : foes, grade: fight.grade, boss: fight.boss?.rule, weather: fight.weather,
  });
  return stepOf(tx, player.id, null, battle);
}

export const chooseOption = (db: Db, random: Random, playerId: string, id: string, choiceId: string) => withPlayer(db, playerId, async (tx) => {
  const expedition = await loadActive(tx, playerId, id);
  const node = expedition.nodeId === null ? null : getNode(expedition.islandId, expedition.nodeId);
  const choice = !expedition.resolved && node?.choices?.find((option) => option.id === choiceId);
  if (!choice) throw conflict('no_choice', 'There is nothing to decide here');
  const lead = leadOf(await companions(tx, expedition.team));
  const first = rollOutcome(choice.outcomes, random() * 100);
  const again = playsAgain(lead, tripOf(expedition), first);
  const outcome = again ? rollOutcome(choice.outcomes, random() * 100) : first;
  const trip = again ? spent(tripOf(expedition)) : tripOf(expedition);
  const health = softened(lead, outcome.health ?? 0);
  const helped = again ? knackLine('playful', 'that went badly, so it was played again.') : health !== (outcome.health ?? 0) ? knackLine('protective', 'it took the worst of that.') : null;
  const moved = await updateExpedition(tx, id, {
    resolved: true, team: expedition.team.map((member) => shifted(member, health)), travel: afterOutcome(findIsland(expedition.islandId)!, trip, outcome),
  });
  if (hasWalked(trip, node!.id)) return stepOf(tx, playerId, { text: outcome.text, balances: {}, find: null, knack: helped });
  const found = outcome.reward ?? {};
  if (!(await grantReward(tx, playerId, found, 'adventure', `expedition:${id}:${node!.id}:find`))) throw conflict('already_rewarded', 'You already searched here');
  const { balances } = await clearNode(tx, moved, node!, outcome.reveals);
  const extra = await emptyPockets(tx, moved, node!, pocketed(lead, found, random));
  return stepOf(tx, playerId, { text: outcome.text, balances: [found, balances, extra].reduce(combined), find: null, knack: helped ?? pocketLine(extra) });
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

// Friends met on the way come after, as long as there is room
export const joinExpedition = (db: Db, playerId: string, id: string, creatureId: string) => withPlayer(db, playerId, async (tx) => {
  const expedition = await loadActive(tx, playerId, id);
  refuseInBattle(expedition);
  const present = (await companions(tx, expedition.team)).map(({ member }) => member);
  if (present.length >= TEAM_SIZE) throw conflict('trip_full', 'There is no room for anybody else on this trip');
  const newcomer = (await teamAtHome(tx, playerId, [...present.map((member) => member.creatureId), creatureId])).at(-1)!;
  await keepBond(tx, newcomer, afterLanding(newcomer, findIsland(expedition.islandId)!.id));
  await updateExpedition(tx, id, { team: [...present, rested(creatureId)] });
  return stepOf(tx, playerId);
});

export const leaveExpedition = (db: Db, playerId: string, id: string) => withPlayer(db, playerId, async (tx) => {
  refuseInBattle(await loadActive(tx, playerId, id));
  await updateExpedition(tx, id, { status: 'left' });
  return stepOf(tx, playerId);
});

function refuseInBattle({ resolved, islandId, nodeId }: ExpeditionRow) {
  if (!resolved && getNode(islandId, nodeId!).fight) throw conflict('battle_active', 'Finish or forfeit your battle first');
}
async function loadActive(tx: Tx, playerId: string, id: string): Promise<ExpeditionRow> {
  const [row] = await tx.select().from(expeditions).where(and(eq(expeditions.id, id), eq(expeditions.playerId, playerId)));
  if (!row) throw notFound('Expedition not found');
  if (row.status !== 'active') throw conflict('expedition_over', 'This expedition is over');
  return row;
}
