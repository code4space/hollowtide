import type { BossRuleId } from '../content/bosses.js';
import type { SkillEffect } from '../content/effects.js';
import { FINISHERS, ITEMS, RANK_BONUS } from '../content/skills.js';
import type { BattleAction, BattleEvent, Element, ItemId, WeatherId } from '@hollowtide/contracts';
import { settle } from './aftermath.js';
import { endConditions } from './ailments.js';
import { resolveIntent } from './ai.js';
import { newBoss } from './bosses.js';
import { runEffects } from './effects/index.js';
import { activeUnit, alive, conditionOf, elementOf, FINISHER_COST, foesOf, mates, skillDef } from './rules.js';
import { buildUnit, teamBonuses } from './setup.js';
import { covererOf, targetsFor } from './targets.js';
import { bearer, plainAttack, rulesOf, traitWorks } from './traits.js';
import { beginTurn, endTurn, openWith, startRound } from './turns.js';
import { IllegalAction, type BattleState, type Grade, type Scene, type Side, type Unit, type UnitSetup } from './types.js';
import { addBarrier, addMomentum, heal, MOMENTUM, restoreGuard } from './vitals.js';
import { setWeather } from './weather.js';

export { teamBonuses } from './setup.js';
export { ROUND_LIMIT } from './turns.js';

export interface Outcome { state: BattleState; events: BattleEvent[] }
export interface BattlePlan { seed: number; teams: [UnitSetup[], UnitSetup[]]; ai: [Grade | null, Grade | null]; boss?: BossRuleId | null; roundLimit?: number; weather?: WeatherId | null }

export function createBattle({ seed, teams, ai, boss, roundLimit, weather }: BattlePlan): Outcome & { opening: BattleState } {
  const bonuses = [teamBonuses(teams[0]), teamBonuses(teams[1])] as const;
  const state: BattleState = {
    rng: seed | 0, round: 0, order: [], turn: 0, turnStarted: false,
    units: teams.flatMap((team, side) => team.map((setup, slot) => buildUnit(setup, side as Side, slot, bonuses[side as Side]))),
    momentum: [0, 0], bonuses: [bonuses[0].labels, bonuses[1].labels], setUps: [bonuses[0].setUp, bonuses[1].setUp], ai, winner: null, boss: boss ? newBoss(boss) : null, weather: null,
    ...(roundLimit ? { roundLimit } : {}), tiesFrom: ((seed >> 1) & 1) as Side,
  };
  for (const side of [0, 1] as Side[]) {
    const early = bearer(state, side, 'swift');
    if (!early) continue;
    const slowest = mates(state, early).reduce<Unit | null>((low, mate) => (!low || mate.spd < low.spd ? mate : low), null);
    if (slowest) slowest.spd = Math.round(slowest.spd * (1 + rulesOf(early).swift!));
  }
  const opening = structuredClone(state);
  const scene: Scene = { state, events: [] };
  if (weather) setWeather(scene, weather);
  openWith(scene);
  advance(scene);
  return { ...scene, opening };
}

export function applyAction(previous: BattleState, side: Side, action: BattleAction): Outcome {
  const scene: Scene = { state: structuredClone(previous), events: [] };
  const { state } = scene;
  const unit = activeUnit(state);
  if (state.winner !== null) throw new IllegalAction('The battle is over');
  if (!unit || unit.side !== side || state.ai[side]) throw new IllegalAction('It is not your turn');
  perform(scene, unit, action);
  if (action.type !== 'item' || unit.hp <= 0) finishTurn(scene, unit);
  advance(scene);
  return scene;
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
    if (!state.turnStarted) {
      state.turnStarted = true;
      const canAct = beginTurn(scene, unit);
      settle(scene);
      if (state.winner !== null) return;
      if (!canAct || unit.hp <= 0 || conditionOf(unit, 'tipped')) {
        unit.extraTurn = false;
        unit.intent = null;
        endTurn(scene, unit);
        continue;
      }
    }
    if (!state.ai[unit.side]) return;
    perform(scene, unit, resolveIntent(state, unit, state.ai[unit.side]!));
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
const struckBy = (state: BattleState, unit: Unit, id: string) => {
  const target = aimedAt(state, unit, id);
  return covererOf(state, target) ?? target;
};

const rolls = (unit: Unit, action: BattleAction) => action.type === 'skill' && Boolean(skillDef(unit, action.skillId)?.effects.some(({ kind }) => kind === 'roll'));
const humFor = (state: BattleState, unit: Unit) => Math.max(0, ...mates(state, unit).map((mate) => rulesOf(mate).hums ?? 0));

function perform(scene: Scene, unit: Unit, action: BattleAction) {
  const { state, events } = scene;
  switch (action.type) {
    case 'attack': {
      const target = struckBy(state, unit, action.target);
      events.push({ t: 'move', unit: unit.id, name: 'Attack', target: target.id, style: 'melee', element: elementOf(unit) });
      addMomentum(scene, unit.side, MOMENTUM.attack + humFor(state, unit));
      const { status } = target;
      act(scene, unit, target, elementOf(unit), plainAttack(unit), 'Attack');
      if (target.status !== status && target.status?.kind === rulesOf(unit).brands?.status) traitWorks(scene, unit);
      break;
    }
    case 'defend':
      events.push({ t: 'move', unit: unit.id, name: 'Defend', target: null, style: 'guard', element: null });
      addBarrier(scene, unit, unit.role === 'Tanker' ? 1.6 : 1.2);
      if (unit.guard < unit.maxGuard) restoreGuard(scene, unit, unit.guard + 1);
      addMomentum(scene, unit.side, MOMENTUM.defend);
      break;
    case 'skill': useSkill(scene, unit, action); break;
    case 'item': useItem(scene, unit, action.itemId); break;
    case 'finisher': useFinisher(scene, unit, action.target); break;
  }
  if (action.type !== 'item' && !rolls(unit, action)) endConditions(scene, unit, ({ id }) => id === 'rolling');
  settle(scene);
}
const act = (scene: Scene, user: Unit, target: Unit, element: Element, effects: SkillEffect[], name: string, boost = 1) =>
  runEffects({ scene, user, target, element, boost, name, dodged: false }, effects);

function useSkill(scene: Scene, unit: Unit, action: { skillId: string; target: string }) {
  const slot = unit.skills.find((s) => s.id === action.skillId);
  const def = skillDef(unit, action.skillId);
  if (!slot || !def) throw new IllegalAction('This creature does not know that skill');
  if (conditionOf(unit, 'muffled')) throw new IllegalAction(`${unit.name} is Muffled and cannot use skills`);
  if (slot.cooldown > 0) throw new IllegalAction(`${def.name} is not ready yet`);
  const chosen = (units: Unit[]) => units.find((u) => u.id === action.target && u.hp > 0);
  const target = def.anyone ? chosen(scene.state.units) : def.target === 'enemy' ? struckBy(scene.state, unit, action.target)
    : def.target === 'ally' ? chosen(alive(scene.state, unit.side)) : unit;
  if (!target) throw new IllegalAction(def.anyone ? 'Pick somebody who still stands' : 'Pick a standing teammate');
  slot.cooldown = def.cooldown + 1;
  slot.shown = true;
  const aimed = def.target === 'enemy' || def.target === 'ally';
  scene.events.push({ t: 'move', unit: unit.id, name: def.name, target: aimed ? target.id : null, style: def.style, element: def.element });
  addMomentum(scene, unit.side, humFor(scene.state, unit));
  act(scene, unit, target, def.element ?? elementOf(unit), def.effects, def.name, 1 + (slot.rank - 1) * RANK_BONUS);
}

function useFinisher(scene: Scene, unit: Unit, targetId: string) {
  const { state, events } = scene;
  if (state.momentum[unit.side] < FINISHER_COST) throw new IllegalAction('Momentum is not full');
  const { name, effects } = FINISHERS[unit.role];
  const target = unit.role === 'Support' ? unit : struckBy(state, unit, targetId);
  state.momentum[unit.side] = 0;
  events.push(
    { t: 'momentum', side: unit.side, value: 0 },
    { t: 'move', unit: unit.id, name, target: target === unit ? null : target.id, style: 'finisher', element: elementOf(unit) },
  );
  act(scene, unit, target, elementOf(unit), effects, name);
}

function useItem(scene: Scene, unit: Unit, itemId: ItemId) {
  const { state, events } = scene;
  const index = unit.items.indexOf(itemId);
  if (index === -1) throw new IllegalAction('That item is not available');
  unit.items.splice(index, 1);
  events.push({ t: 'move', unit: unit.id, name: ITEMS[itemId].name, target: null, style: 'item', element: null });
  const effect = (name: Extract<BattleEvent, { t: 'effect' }>['name']) => events.push({ t: 'effect', unit: unit.id, name });
  const team = alive(state, unit.side);
  switch (itemId) {
    case 'brew': {
      const amount = Math.ceil(unit.def * 0.4);
      unit.def -= amount;
      unit.atk += amount;
      unit.brew = { turns: 2, amount };
      effect('brew');
      break;
    }
    case 'anchor': unit.anchored = true; effect('anchor'); break;
    case 'fog': unit.fogged = true; effect('fog'); break;
    case 'secondWind': unit.extraTurn = true; effect('extraTurn'); break;
    case 'balm': team.forEach((ally) => heal(scene, ally, ally.maxHp * 0.15, unit)); break;
    case 'ward': team.forEach((ally) => addBarrier(scene, ally, 1, unit)); break;
  }
}
