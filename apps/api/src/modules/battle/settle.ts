import { and, eq, isNull } from 'drizzle-orm';
import type { BattleRewards, SoloMode } from '@hollowtide/contracts';
import { enemyExp, GROWING_EXP_BONUS, LOSS_EXP_SHARE, LOSS_MIN_ROUNDS, LOSS_REWARDS, MOON_CHARM_CHANCE, WIN_REWARDS } from '../../content/economy.js';
import { canGrow } from '../../content/evolutions.js';
import { learningOf } from '../../content/mastery.js';
import { natureOf } from '../../content/companions.js';
import { getSpecies, isGreatBeast, type Species } from '../../content/species.js';
import type { Tx } from '../../db/client.js';
import { creatures, expeditions, players, type BattleRow, type CreatureRow, type PlayerRow } from '../../db/schema.js';
import { combined, grantReward, type Amounts } from '../../economy/ledger.js';
import { gainExp } from '../../engine/stats.js';
import type { BattleState } from '../../engine/types.js';
import { conflict } from '../../http/errors.js';
import { leadOf } from '../adventure/knacks.js';
import { settleExpeditionBattle, type NodeResult } from '../adventure/progress.js';
import { WALKS_CLOSE } from '../../content/affinity.js';
import { afterFight, countRank, rankName } from '../bond/grow.js';
import type { Random } from '../gacha/odds.js';
import { count, winsKey, type Tally } from '../journal/counters.js';
import { settleSleeper } from '../deep/settle.js';
import { companions } from '../journey/team.js';
import { gainTrainerExp } from '../player/service.js';
import { canEvolve, familyOf, loadDeeds } from '../roster/evolution.js';
import { loadMarks } from '../roster/mastery.js';
import { settleTrial } from '../roster/trial-settle.js';
import { finishLesson } from '../practice/progress.js';
import { settleTowerBattle } from '../tower/progress.js';
import { featsOf } from './feats.js';
import { memoriesOf, remember } from './memory.js';
import { summaryOf } from './rewards.js';

function winnings(mode: SoloMode, random: Random): Amounts {
  // Islands and the Tower pay per place, not per win
  if (mode !== 'normal' && mode !== 'highStakes') return {};
  return random() < MOON_CHARM_CHANCE[mode] ? { ...WIN_REWARDS[mode], moon: 1 } : { ...WIN_REWARDS[mode] };
}

export function tallyOf(mode: SoloMode, state: BattleState): Tally {
  const { winner, feats, units, ai: [, grade] } = state;
  const team = units.filter(({ side }) => side === 0);
  const { units: _, thisRound: _now, ...deeds } = feats!;
  const always = { ...deeds, reactions: team.reduce((sum, { id }) => sum + featsOf(state, id).reactions, 0) };
  if (winner !== 0) return always;
  const arena = mode === 'normal' || mode === 'highStakes';
  return {
    ...always, battlesWon: 1, arenaWon: arena ? 1 : 0, highStakesWon: mode === 'highStakes' ? 1 : 0,
    elitesBeaten: !arena && grade === 'elite' ? 1 : 0, wardensBeaten: mode === 'adventure' && grade === 'boss' ? 1 : 0,
    cleanWins: team.every(({ id, fainted }) => !fainted && !featsOf(state, id).falls) ? 1 : 0,
    ...crewTally(team.map(({ speciesId }) => getSpecies(speciesId))),
  };
}
// Which kind of three it was
function crewTally(crew: Species[]): Tally {
  if (crew.length < 3) return {};
  return {
    noSupportWins: crew.every(({ role }) => role !== 'Support') ? 1 : 0,
    oneElementWins: crew[0]!.elements.some((element) => crew.every(({ elements }) => elements.includes(element))) ? 1 : 0,
    threeNaturesWins: new Set(crew.map(natureOf)).size === crew.length ? 1 : 0,
  };
}
// Won with a friend, or against a great beast
const winsOf = ({ units }: BattleState) => Object.fromEntries(units
  .filter(({ side, speciesId }) => side === 0 || isGreatBeast(getSpecies(speciesId))).map(({ speciesId }) => [winsKey(speciesId), 1]));

const roster = (tx: Tx, playerId: string) => tx.select().from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
async function readyIn(tx: Tx, playerId: string): Promise<CreatureRow[]> {
  const deeds = await loadDeeds(tx, playerId);
  return (await roster(tx, playerId)).filter((row) => canEvolve(row, deeds));
}

export async function settleBattle(tx: Tx, random: Random, player: PlayerRow, row: BattleRow, state: BattleState, forfeited: boolean): Promise<BattleRewards> {
  if (row.mode === 'practice') return settlePractice(tx, player, row, state);
  if (row.trial) return { ...nothingFrom(state), ...await settleTrial(tx, player.id, row.trial, state, forfeited) };
  const readyBefore = new Set((await readyIn(tx, player.id)).map(({ id }) => id));
  const won = state.winner === 0;
  const consoled = !won && !forfeited && state.round >= LOSS_MIN_ROUNDS;
  const amounts: Amounts = won ? winnings(row.mode, random) : consoled ? { ...LOSS_REWARDS } : {};
  if (!(await grantReward(tx, player.id, amounts, 'battle', `battle:${row.id}`))) throw conflict('already_rewarded', 'This battle was already settled');

  const boost = await boostOf(tx, row);
  const place: NodeResult = row.expeditionId ? await settleExpeditionBattle(tx, row.expeditionId, state)
    : row.towerRunId ? await settleTowerBattle(tx, row.towerRunId, state) : { balances: {}, story: [] };
  if (!forfeited) await count(tx, player.id, tallyOf(row.mode, state));
  if (won) await count(tx, player.id, winsOf(state));
  const foes = state.units.filter((unit) => unit.side === 1);
  const expGained = foes.reduce((sum, foe) => sum + enemyExp(foe.level), 0) * (won ? 1 : consoled ? LOSS_EXP_SHARE : 0);
  const team = await growTeam(tx, player.id, row, state, { expGained, forfeited, boost });

  const trainerExp = won ? 20 + Math.round(expGained / 10) : 0;
  const trainer = await gainTrainerExp(tx, player, trainerExp);
  const [current] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, player.id));
  await tx.update(players).set({
    ...trainer, wins: player.wins + (won ? 1 : 0), losses: player.losses + (won ? 0 : 1),
    loadout: current!.loadout.filter((id) => id !== team.exiled?.id),
  }).where(eq(players.id, player.id));
  const stirring = (await readyIn(tx, player.id)).filter(({ id }) => !readyBefore.has(id)).map(({ id, speciesId }) => ({ id, name: getSpecies(speciesId).name }));
  const { balances, ...found } = place;
  const below = row.dive ? await settleSleeper(tx, { ...player, ...trainer }, row.dive, row.id, state) : null;
  return { balances: combined(combined(amounts, balances), below?.balances ?? {}), ...found, ...(below && { deep: below.deep }), trainerExp, ...team, summary: summaryOf(state), stirring };
}

const nothingFrom = (state: BattleState): BattleRewards => ({ balances: {}, story: [], trainerExp: 0, creatures: [], exiled: null, summary: summaryOf(state), stirring: [] });
// Nobody grows, and nothing is counted
async function settlePractice(tx: Tx, player: PlayerRow, row: BattleRow, state: BattleState): Promise<BattleRewards> {
  const balances = state.winner === 0 && row.lesson ? await finishLesson(tx, player, row.lesson) : {};
  return { ...nothingFrom(state), balances };
}

interface Outcome { expGained: number; forfeited: boolean; boost: number }
// Asked before the fight takes its toll
async function boostOf(tx: Tx, { expeditionId }: BattleRow): Promise<number> {
  if (!expeditionId) return 1;
  const [trip] = await tx.select({ team: expeditions.team }).from(expeditions).where(eq(expeditions.id, expeditionId));
  return leadOf(await companions(tx, trip!.team)) === 'affectionate' ? WALKS_CLOSE : 1;
}
async function growTeam(tx: Tx, playerId: string, row: BattleRow, state: BattleState, { expGained, forfeited, boost }: Outcome): Promise<Pick<BattleRewards, 'creatures' | 'exiled'>> {
  const owned = await roster(tx, playerId);
  const marks = await loadMarks(tx, playerId);
  const weather = state.weather?.id ?? null;
  const result: Pick<BattleRewards, 'creatures' | 'exiled'> = { creatures: [], exiled: null };
  for (const unit of state.units) {
    const creature = owned.find((member) => member.id === unit.creatureId);
    if (!creature) continue;
    const memories = forfeited ? creature.memories : remember(creature.memories, memoriesOf(state, unit.id, weather));
    const isLost = state.winner !== 0 && creature.id === row.wagerId;
    // Whoever can still grow learns faster
    const gained = isLost ? 0 : Math.round(expGained * (canGrow(creature.speciesId) ? 1 + GROWING_EXP_BONUS : 1) * learningOf(marks(familyOf(creature))));
    const next = gainExp(creature.level, creature.exp, creature.star, gained);
    const bond = afterFight({ ...creature, memories }, state.winner === 0, boost);
    await countRank(tx, creature, bond);
    await tx.update(creatures).set({ memories, ...bond.values, ...(gained ? next : {}), ...(isLost ? { exiledAt: new Date() } : {}) }).where(eq(creatures.id, creature.id));
    if (isLost) result.exiled = { id: creature.id, name: unit.name };
    else result.creatures.push({ id: creature.id, name: unit.name, expGained: gained, levelBefore: creature.level, levelAfter: next.level, affinity: bond.gained, rankUp: rankName(bond.reached) });
  }
  return result;
}
