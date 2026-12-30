import type { BossRuleId } from '../content/bosses.js';
import type { SkillEffect } from '../content/effects.js';
import { CREST_MOMENTUM } from '../content/mastery.js';
import { getTwist } from '../content/sleepers.js';
import type { BattleAction, BattleEvent, CommandId, Element, WeatherId } from '@hollowtide/contracts';
import { settle } from './aftermath.js';
import { endConditions } from './ailments.js';
import { chooseCommand, resolveIntent } from './ai.js';
import { newBoss } from './bosses.js';
import { giveCommand, newCaptain } from './captain.js';
import { runEffects, type Cast } from './effects/index.js';
import { activeUnit, alive, conditionOf, elementOf, ULTIMATE_COST, foesOf, mates, skillDef, ultimateDef } from './rules.js';
import { buildUnit, NO_BONUS, teamBonuses } from './setup.js';
import { blockerOf, quirksAct, runAway } from './quirks/habits.js';
import { isScripted, newSleeper, putAway, scriptNow, sleeperActed, watch, type SleeperPlan } from './sleepers/index.js';
import { playScript } from './sleepers/play.js';
import { spend } from './stacks.js';
import { targetsFor } from './targets.js';
import { bearer, branded, PLAIN_ATTACK, rulesOf, traitWorks } from './traits.js';
import { beginTurn, endTurn, openWith, startRound } from './turns.js';
import { IllegalAction, type BattleState, type Grade, type Scene, type Side, type TurnAction, type Unit, type UnitSetup } from './types.js';
import { hearVow, newVow, type VowPlan } from './vow.js';
import { addBarrier, addMomentum, FIRST_SWELL, heal, MOMENTUM, restoreGuard } from './vitals.js';
import { setWeather } from './weather.js';

export { teamBonuses } from './setup.js';
export { ROUND_LIMIT } from './turns.js';

export interface Outcome { state: BattleState; events: BattleEvent[] }
// For the first side
export interface HeadStart { resolve?: number; momentum?: number }
export interface BattlePlan { seed: number; teams: [UnitSetup[], UnitSetup[]]; ai: [Grade | null, Grade | null]; boss?: BossRuleId | null; sleeper?: SleeperPlan | null; roundLimit?: number; weather?: WeatherId | null; commands?: [CommandId[] | null, CommandId[] | null]; ahead?: HeadStart; vow?: VowPlan; prepare?: (state: BattleState) => void }

export function createBattle({ seed, teams, ai, boss, sleeper, roundLimit, weather, commands = [null, null], ahead = {}, vow, prepare }: BattlePlan): Outcome & { opening: BattleState } {
  const bonuses = [teamBonuses(teams[0]), sleeper ? NO_BONUS : teamBonuses(teams[1])] as const;
  const crest = teams[0].some(({ perks }) => perks?.crest) ? CREST_MOMENTUM : 0;
  const state: BattleState = {
    rng: seed | 0, round: 0, order: [], turn: 0, turnStarted: false,
    units: teams.flatMap((team, side) => team.map((setup, slot) => buildUnit(setup, side as Side, slot, bonuses[side as Side]))),
    momentum: [(ahead.momentum ?? FIRST_SWELL) + crest, FIRST_SWELL], bonuses: [bonuses[0].labels, bonuses[1].labels], setUps: [bonuses[0].setUp, bonuses[1].setUp], ai, winner: null, boss: boss ? newBoss(boss) : null, weather: null,
    captains: [commands[0] && newCaptain(commands[0], ahead.resolve), commands[1] && newCaptain(commands[1])], summons: [],
    ...(roundLimit ? { roundLimit } : {}), tiesFrom: ((seed >> 1) & 1) as Side,
  };
  if (sleeper) wake(state, sleeper);
  if (vow) state.vow = newVow(state, vow);
  for (const side of [0, 1] as Side[]) {
    const early = bearer(state, side, 'swift');
    if (!early) continue;
    const slowest = mates(state, early).reduce<Unit | null>((low, mate) => (!low || mate.spd < low.spd ? mate : low), null);
    if (slowest) slowest.spd = Math.round(slowest.spd * (1 + rulesOf(early).swift!));
  }
  prepare?.(state);
  const opening = structuredClone(state);
  const scene: Scene = { state, events: [] };
  watch(scene);
  if (weather) setWeather(scene, weather);
  openWith(scene);
  advance(scene);
  hearVow(state, scene.events);
  return { state, events: scene.events, opening };
}

// An innkeeper looks after whoever sits down
function welcome(scene: Scene, unit: Unit) {
  const host = bearer(scene.state, unit.side, 'hosts');
  if (!host) return;
  const { heals, momentum } = rulesOf(host).hosts!;
  traitWorks(scene, host);
  heal(scene, unit, unit.maxHp * heals, host);
  addMomentum(scene, unit.side, momentum);
}
function wake(state: BattleState, plan: SleeperPlan) {
  state.sleeper = newSleeper(plan);
  putAway(state, plan);
  const { guard = 0, resolve, momentum } = getTwist(state.sleeper.twist) ?? {};
  for (const unit of state.units) unit.maxGuard = unit.guard = Math.max(1, unit.maxGuard + guard);
  if (momentum !== undefined) state.momentum[0] = momentum;
  if (resolve !== undefined && state.captains?.[0]) state.captains[0].resolve = resolve;
}

// Where a move leaves everybody, before anyone answers it
export function rightAfter(previous: BattleState, action: BattleAction): BattleState {
  const scene: Scene = { state: structuredClone(previous), events: [] };
  watch(scene);
  const unit = activeUnit(scene.state)!;
  if (action.type === 'command') command(scene, unit, action.commandId, action.target);
  else perform(scene, unit, action);
  return scene.state;
}
export function applyAction(previous: BattleState, side: Side, action: BattleAction): Outcome {
  const scene: Scene = { state: structuredClone(previous), events: [] };
  watch(scene);
  const { state } = scene;
  const unit = activeUnit(state);
  if (state.winner !== null) throw new IllegalAction('The battle is over');
  if (!unit || unit.side !== side || state.ai[side]) throw new IllegalAction('It is not your turn');
  if (action.type === 'command') command(scene, unit, action.commandId, action.target);
  else {
    perform(scene, unit, action);
    finishTurn(scene, unit);
  }
  advance(scene);
  hearVow(state, scene.events);
  return { state, events: scene.events };
}

// False when it cannot act this turn
function startTurn(scene: Scene, unit: Unit): boolean {
  scene.state.turnStarted = true;
  const canAct = beginTurn(scene, unit);
  settle(scene);
  return canAct && unit.hp > 0 && !conditionOf(unit, 'tipped');
}
function advance(scene: Scene) {
  const { state } = scene;
  while (state.winner === null) {
    const unit = activeUnit(state);
    if (!unit) {
      if (!startRound(scene)) return;
      continue;
    }
    if (unit.hp <= 0) { state.turn += 1; state.turnStarted = false; continue; }
    // A command may have tipped over whoever acts
    const canAct = state.turnStarted ? !conditionOf(unit, 'tipped') : startTurn(scene, unit);
    if (state.winner !== null) return;
    if (!canAct) {
      unit.extraTurn = false;
      unit.intent = null;
      endTurn(scene, unit);
      continue;
    }
    if (!state.ai[unit.side]) return;
    const word = chooseCommand(state, unit);
    if (word) {
      command(scene, unit, word.id, word.target);
      // It may not be standing any more
      continue;
    }
    perform(scene, unit, isScripted(unit) ? scriptNow(state, unit) : resolveIntent(state, unit, state.ai[unit.side]!));
    unit.intent = null;
    finishTurn(scene, unit);
  }
}
function finishTurn(scene: Scene, unit: Unit) {
  if (scene.state.winner !== null) return;
  if (unit.extraTurn && unit.hp > 0 && !conditionOf(unit, 'tipped')) unit.extraTurn = false;
  else endTurn(scene, unit);
}

function aimedAt(state: BattleState, unit: Unit, id: string): Unit {
  if (!foesOf(state, unit).some((foe) => foe.id === id)) throw new IllegalAction('Pick a standing opponent');
  const open = targetsFor(state, unit);
  const target = open.find((foe) => foe.id === id);
  if (target) return target;
  const [first] = open;
  if (first!.taunting) throw new IllegalAction(`${first!.name} is taunting and must be targeted`);
  throw new IllegalAction(unit.luredTo ? `${unit.name} cannot look away from ${first!.name}` : 'That opponent is hiding');
}
// Someone may step in front
const struckBy = (scene: Scene, unit: Unit, id: string) => blockerOf(scene, aimedAt(scene.state, unit, id));

const rolls = (unit: Unit, action: TurnAction) => {
  const move = action.type === 'skill' ? skillDef(unit, action.skillId) : action.type === 'ultimate' ? ultimateDef(unit) : undefined;
  return Boolean(move?.effects.some(({ kind }) => kind === 'roll'));
};
const humFor = (state: BattleState, unit: Unit) => Math.max(0, ...mates(state, unit).map((mate) => rulesOf(mate).hums ?? 0));

function command(scene: Scene, unit: Unit, id: CommandId, target?: string) {
  giveCommand(scene, unit, id, target);
  settle(scene);
}
function perform(scene: Scene, unit: Unit, action: TurnAction) {
  const { state, events } = scene;
  switch (action.type) {
    case 'attack': {
      const target = struckBy(scene, unit, action.target);
      events.push({ t: 'move', unit: unit.id, id: 'attack', name: 'Attack', target: target.id, style: 'melee', element: elementOf(unit) });
      addMomentum(scene, unit.side, MOMENTUM.attack + humFor(state, unit));
      act(scene, unit, target, { name: 'Attack' }, PLAIN_ATTACK);
      break;
    }
    case 'defend':
      events.push({ t: 'move', unit: unit.id, id: 'defend', name: 'Guard', target: null, style: 'guard', element: null });
      addBarrier(scene, unit, unit.role === 'Tanker' ? 1.6 : 1.2);
      unit.guarding = true;
      if (unit.guard < unit.maxGuard) restoreGuard(scene, unit, unit.guard + 1);
      addMomentum(scene, unit.side, MOMENTUM.defend);
      welcome(scene, unit);
      break;
    case 'skill': useSkill(scene, unit, action); break;
    case 'ultimate': useUltimate(scene, unit, action.target); break;
    case 'flee': runAway(scene, unit); break;
    case 'script': playScript(scene, unit, action); break;
  }
  sleeperActed(scene, unit, action);
  if (!rolls(unit, action)) endConditions(scene, unit, ({ id }) => id === 'rolling');
  settle(scene);
  quirksAct(scene, unit, action);
}
// Its numbers are those of its rank already
function act(scene: Scene, user: Unit, target: Unit, { element = elementOf(user), skilled = false, name, id }: Pick<Cast, 'name' | 'id'> & { element?: Element; skilled?: boolean }, effects: SkillEffect[]) {
  const { status } = target;
  runEffects({ scene, user, target, element, boost: 1, name, skilled, dodged: false, ...(id && { id }) }, branded(user, target, effects));
  if (target.status !== status && target.status?.kind === rulesOf(user).brands?.status) traitWorks(scene, user);
}

function useSkill(scene: Scene, unit: Unit, action: { skillId: string; target: string }) {
  const slot = unit.skills.find((s) => s.id === action.skillId);
  const def = skillDef(unit, action.skillId);
  if (!slot || !def) throw new IllegalAction('This creature does not know that skill');
  if (conditionOf(unit, 'muffled')) throw new IllegalAction(`${unit.name} is Muffled and cannot use skills`);
  if (slot.cooldown > 0) throw new IllegalAction(`${def.name} is not ready yet`);
  const chosen = (units: Unit[]) => units.find((u) => u.id === action.target && u.hp > 0);
  const target = def.anyone ? chosen(scene.state.units) : def.target === 'enemy' ? struckBy(scene, unit, action.target)
    : def.target === 'ally' ? chosen(alive(scene.state, unit.side)) : unit;
  if (!target) throw new IllegalAction(def.anyone ? 'Pick somebody who still stands' : 'Pick a standing teammate');
  const early = unit.perks?.radiant && def.slot === 'signature' && !slot.shown ? 1 : 0;
  slot.cooldown = def.cooldown + 1 - early;
  slot.shown = true;
  unit.lastSkill = def.id;
  const aimed = def.target === 'enemy' || def.target === 'ally';
  scene.events.push({ t: 'move', unit: unit.id, id: def.id, name: def.name, target: aimed ? target.id : null, style: def.style, element: def.element });
  addMomentum(scene, unit.side, humFor(scene.state, unit));
  act(scene, unit, target, { id: def.id, name: def.name, element: def.element ?? undefined, skilled: true }, def.effects);
}

function useUltimate(scene: Scene, unit: Unit, targetId: string) {
  const { state, events } = scene;
  if (state.momentum[unit.side] < ULTIMATE_COST) throw new IllegalAction('Momentum is not full');
  const { id, name, element, target: aim, effects } = ultimateDef(unit);
  const target = aim === 'enemy' ? struckBy(scene, unit, targetId) : unit;
  state.momentum[unit.side] = 0;
  events.push(
    { t: 'momentum', side: unit.side, value: 0 },
    { t: 'move', unit: unit.id, id, name, target: target === unit ? null : target.id, style: 'ultimate', element },
  );
  act(scene, unit, target, { id, name, element: element ?? undefined, skilled: true }, effects);
  giveBack(scene, unit.side);
}
// The next bar starts with what would have been lost
function giveBack(scene: Scene, side: Side) {
  const keeper = bearer(scene.state, side, 'hoards');
  const kept = keeper ? spend(scene, keeper, 'battery') : 0;
  if (!kept) return;
  traitWorks(scene, keeper!);
  addMomentum(scene, side, kept);
}
