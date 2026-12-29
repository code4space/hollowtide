import { randomInt } from 'node:crypto';
import { and, count, eq, isNull } from 'drizzle-orm';
import type { BossRuleId } from '../../content/bosses.js';
import { RIVAL_COMMANDS } from '../../content/captain.js';
import type { BattleAction, BattleEvent, BattleStep, BattleView, MateBody, PracticeId, SoloMode, StartBattleBody, WeatherId } from '@hollowtide/contracts';
import { MIN_WAGER_POWER } from '../../content/economy.js';
import { getSpecies } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { battles, creatures, players, type BattleRow, type Dive, type PlayerRow, type Trial } from '../../db/schema.js';
import { applyAction, createBattle, type HeadStart } from '../../engine/battle.js';
import { playDrill, refusalTo } from '../../engine/drills/index.js';
import { buildEnemies, DIFFICULTY } from '../../engine/enemies.js';
import { powerRating } from '../../engine/stats.js';
import type { BattleState, Grade, UnitSetup } from '../../engine/types.js';
import { battleView } from '../../engine/view.js';
import type { VowPlan } from '../../engine/vow.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { chosenCommands } from '../captain/service.js';
import type { Random } from '../gacha/odds.js';
import { hasFeature, requireFeature } from '../guide/progress.js';
import { count as tallyUp, seenKey } from '../journal/counters.js';
import { battleSetup } from '../roster/creature.js';
import { teamAtHome } from '../roster/service.js';
import { withPerks } from '../roster/stars.js';
import { withFeats } from './feats.js';
import { chosenByMate, mateView } from './mate.js';
import { settleBattle } from './settle.js';

const view = async (tx: Db | Tx, row: BattleRow): Promise<BattleView> => ({ ...battleView(row.state, 0, row), mate: await mateView(tx, row) });
const battleActive = () => conflict('battle_active', 'Finish your current battle first');
const freshSeed = () => randomInt(2 ** 31);
const activeRow = async (db: Db | Tx, playerId: string) =>
  (await db.select().from(battles).where(and(eq(battles.playerId, playerId), eq(battles.status, 'active'))))[0] ?? null;

export async function activeBattle(db: Db, playerId: string) {
  const row = await activeRow(db, playerId);
  return { battle: row && await view(db, row) };
}

export const startBattle = (db: Db, random: Random, playerId: string, { mode, creatureIds, wagerId }: StartBattleBody): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  if (await activeRow(tx, playerId)) throw battleActive();
  const team = await teamAtHome(tx, playerId, creatureIds);
  const setups = team.map(battleSetup);
  const rivals = setups.map((setup, i) => ({ ...setup, star: team[i]!.star }));
  if (mode === 'normal' && wagerId) throw rejected('no_wager', 'Normal battles have no wager');
  if (mode === 'highStakes') {
    await requireFeature(tx, playerId, 'highStakes');
    if (!wagerId || !creatureIds.includes(wagerId)) throw rejected('wager_needed', 'Choose which team member you are wagering');
    const [total] = await tx.select({ value: count() }).from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
    if (total!.value < 2) throw rejected('last_creature', 'You cannot wager your only creature');
    // It came by a promise, and would never come again
    const wager = getSpecies(team.find(({ id }) => id === wagerId)!.speciesId);
    if (wager.source === 'mission') throw rejected('wager_promised', `${wager.name} came to you for a reason. It cannot be wagered`);
    requireFairWager(setups, wagerId);
  }
  await tx.update(players).set({ loadout: creatureIds }).where(eq(players.id, playerId));
  return openBattle(tx, random, player, { mode, wagerId, team: setups, foes: buildEnemies({ rng: freshSeed() }, mode, rivals), grade: DIFFICULTY[mode].grade });
});

interface Ties { mode: SoloMode; wagerId?: string; expeditionId?: string; towerRunId?: string; islandId?: string; lesson?: PracticeId; dive?: Dive; trial?: Trial }
interface BattlePlan extends Ties { team: UnitSetup[]; foes: UnitSetup[]; grade: Grade; boss?: BossRuleId; weather?: WeatherId; ahead?: HeadStart; vow?: VowPlan }

export async function openBattle(tx: Tx, random: Random, player: PlayerRow, { team, foes, grade, boss, weather, ahead, vow, ...ties }: BattlePlan): Promise<BattleStep> {
  const mine = await hasFeature(tx, player.id, 'captain') ? await chosenCommands(tx, player.id) : null;
  const battle = createBattle({ seed: freshSeed(), teams: [await withPerks(tx, player.id, team), foes], ai: [null, grade], boss, weather, ahead, vow, sleeper: ties.dive, commands: [mine, ties.mode === 'highStakes' ? RIVAL_COMMANDS : null] });
  await tallyUp(tx, player.id, Object.fromEntries(foes.map(({ speciesId }) => [seenKey(speciesId), 1])));
  return layDown(tx, random, player, battle, ties);
}
// Puts a battle that has begun before its player
export async function layDown(tx: Tx, random: Random, player: PlayerRow, { state, events, opening }: ReturnType<typeof createBattle>, ties: Ties): Promise<BattleStep> {
  if (await activeRow(tx, player.id)) throw battleActive();
  const [row] = await tx.insert(battles).values({ playerId: player.id, state, ...ties }).returning();
  return { ...(await persist(tx, random, player, row!, state, events, 0)), opening: await view(tx, { ...row!, state: opening }) };
}

function requireFairWager(team: UnitSetup[], wagerId: string) {
  const needed = Math.ceil(Math.max(...team.map((unit) => powerRating(unit.stats))) * MIN_WAGER_POWER);
  const wager = team.find((unit) => unit.creatureId === wagerId)!;
  if (powerRating(wager.stats) < needed) throw rejected('wager_too_weak', `Wager a creature with at least ${needed} power, close to your strongest`);
}

export const playAction = (db: Db, random: Random, playerId: string, battleId: string, version: number, action: BattleAction): Promise<BattleStep> =>
  withPlayer(db, playerId, async (tx, player) => play(tx, random, player, await loadAt(tx, playerId, battleId, version), action));
// One decision, then the helm is free again
export const leadBattle = (db: Db, random: Random, playerId: string, battleId: string, { version, stance }: MateBody): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  const row = await loadAt(tx, playerId, battleId, version);
  const mate = await chosenByMate(tx, row, stance);
  return { ...(await play(tx, random, player, row, mate.action)), mate };
});

function play(tx: Tx, random: Random, player: PlayerRow, row: BattleRow, action: BattleAction): Promise<BattleStep> {
  const refusal = refusalTo(row.state, action);
  if (refusal) throw conflict('drill_step', refusal);
  // Fresh luck, so clients cannot predict it
  const { state, events } = row.state.drill ? playDrill(row.state, action) : applyAction({ ...row.state, rng: freshSeed() }, 0, action);
  return persist(tx, random, player, row, state, events, row.version + 1);
}

export const forfeitBattle = (db: Db, random: Random, playerId: string, battleId: string): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  const row = await loadActive(tx, playerId, battleId);
  return persist(tx, random, player, row, { ...row.state, winner: 1 }, [{ t: 'end', winner: 1 }], row.version + 1, true);
});

async function loadActive(tx: Tx, playerId: string, battleId: string): Promise<BattleRow> {
  const [row] = await tx.select().from(battles).where(and(eq(battles.id, battleId), eq(battles.playerId, playerId)));
  if (!row) throw notFound('Battle not found');
  if (row.status !== 'active') throw conflict('battle_over', 'This battle is already over');
  return row;
}

async function loadAt(tx: Tx, playerId: string, battleId: string, version: number): Promise<BattleRow> {
  const row = await loadActive(tx, playerId, battleId);
  if (row.version !== version) throw conflict('stale_battle', 'The battle has moved on');
  return row;
}

async function persist(tx: Tx, random: Random, player: PlayerRow, row: BattleRow, played: BattleState, events: BattleEvent[], version: number, forfeited = false): Promise<BattleStep> {
  const state = withFeats(played, events);
  const rewards = state.winner === null ? null : await settleBattle(tx, random, player, row, state, forfeited);
  const status = state.winner === null ? 'active' : state.winner === 0 ? 'won' : 'lost';
  const [saved] = await tx.update(battles).set({ state, version, status, rewards, updatedAt: new Date() }).where(eq(battles.id, row.id)).returning();
  return { battle: await view(tx, saved!), events };
}
