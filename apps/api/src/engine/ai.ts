import type { SkillEffect } from '../content/effects.js';
import { COMMANDS } from '../content/captain.js';
import type { CommandId, Element } from '@hollowtide/contracts';
import { blockedBy, captainOf, heardBy } from './captain.js';
import { judge, type Worth } from './effects/index.js';
import { shieldWorth } from './effects/care.js';
import { reactionFor } from './damage.js';
import { Foresight, PER_MOMENTUM, skillElement } from './foresight.js';
import { runsAway } from './quirks/read.js';
import { echoRisk } from './quirks/echo.js';
import { between } from './rng.js';
import { alive, amountOf, barrierFor, conditionOf, elementOf, ULTIMATE_COST, foesOf, mates, skillDef, standing, ultimateDef } from './rules.js';
import { covererOf, targetsFor } from './targets.js';
import { bearer, branded, PLAIN_ATTACK, rulesOf } from './traits.js';
import type { BattleState, FleeAction, Grade, Intent, PlainAction, TurnAction, Unit } from './types.js';
import { MOMENTUM } from './vitals.js';

const NOISE: Record<Grade, number> = { wild: 0.9, trainer: 0.4, elite: 0.1, boss: 0.1 };
const PLANS_AHEAD: Record<Grade, boolean> = { wild: false, trainer: false, elite: true, boss: true };
const PLANNED: TurnAction['type'][] = ['attack', 'skill', 'ultimate'];
const WAITING_FOR_SETUP = 0.05;
const DANGER = { high: 0.32, medium: 0.17 };

export interface Option extends Worth { action: PlainAction }

export function optionsFor(state: BattleState, unit: Unit, grade: Grade, cooldownOffset = 0): Option[] {
  const sight = new Foresight(state, unit, PLANS_AHEAD[grade]);
  const element = elementOf(unit);
  const open = targetsFor(state, unit);
  const options: Option[] = [];
  // Whatever is not another roll ends it
  const stopping = sight.output(unit) * amountOf(unit, 'rolling') * 0.6;
  // A full bar holds no more
  const gathers = (momentum: number) => Math.min(momentum, ULTIMATE_COST - state.momentum[unit.side]) * PER_MOMENTUM;
  const met = (foe: Unit) => covererOf(state, foe) ?? foe;
  const consider = (action: PlainAction, target: Unit, effects: SkillEffect[], skillKind: Element = element) => {
    const { score, damage } = judge({ state, user: unit, target, element: skillKind, boost: 1, sight, skilled: action.type !== 'attack' }, branded(unit, target, effects));
    options.push({ action, damage, score: score - (effects.some(({ kind }) => kind === 'roll') ? 0 : stopping) });
  };

  for (const foe of open) {
    consider({ type: 'attack', target: foe.id }, met(foe), PLAIN_ATTACK);
    if (sight.planning) options.at(-1)!.score += gathers(MOMENTUM.attack);
  }
  const planned = mates(state, unit).some((mate) => mate.intent?.action.type === 'ultimate');
  if (grade !== 'wild' && state.momentum[unit.side] >= ULTIMATE_COST && !planned) {
    const { target: aim, element: own, effects } = ultimateDef(unit);
    for (const target of aim === 'enemy' ? open : [unit]) consider({ type: 'ultimate', target: target.id }, aim === 'enemy' ? met(target) : target, effects, own ?? element);
  }
  if (!conditionOf(unit, 'muffled')) for (const slot of unit.skills) {
    if (slot.cooldown - cooldownOffset > 0) continue;
    const def = skillDef(unit, slot.id)!;
    const targets = def.anyone ? state.units.filter(({ hp }) => hp > 0) : def.target === 'enemy' ? open : def.target === 'ally' ? alive(state, unit.side) : [unit];
    const risk = sight.planning ? echoRisk({ state, user: unit, sight }, def) : 0;
    for (const target of targets) {
      consider({ type: 'skill', skillId: def.id, target: target.id }, def.target === 'enemy' && !def.anyone ? met(target) : target, def.effects, def.element ?? element);
      options.at(-1)!.score -= risk;
      // Keep the trigger until the setter has acted
      if (sight.planning && def.slot === 'element' && !reactionFor(target, skillElement(unit)) && sight.setupComing(skillElement(unit))) options.at(-1)!.score -= WAITING_FOR_SETUP;
    }
  }
  const shield = shieldWorth({ sight }, unit, barrierFor(state, unit) * (unit.role === 'Tanker' ? 1.6 : 1.2));
  const steadies = sight.planning && unit.guard === 1 && sight.hitsOn(unit) > 0.6 ? 0.06 : 0;
  const host = bearer(state, unit.side, 'hosts');
  const { heals = 0, momentum = 0 } = host ? rulesOf(host).hosts! : {};
  const welcome = heals ? judge({ state, user: unit, target: unit, element, boost: 1, sight, skilled: false }, [{ kind: 'heal', share: heals, to: 'self' }]).score + gathers(momentum) : 0;
  options.push({ action: { type: 'defend' }, damage: 0, score: shield + steadies + welcome - stopping + (sight.planning ? gathers(MOMENTUM.defend) : 0.01) });
  return options;
}

export function chooseIntent(state: BattleState, unit: Unit, grade: Grade, cooldownOffset = 1): Intent & { action: PlainAction } {
  const best = optionsFor(state, unit, grade, cooldownOffset)
    .map((option) => ({ ...option, score: option.score * (1 + between(state, -NOISE[grade], NOISE[grade])) }))
    .reduce((top, option) => (option.score > top.score ? option : top));
  const foes = foesOf(state, unit);
  const averageHp = foes.reduce((sum, foe) => sum + foe.maxHp, 0) / Math.max(1, foes.length);
  return { action: best.action, danger: best.damage > averageHp * DANGER.high ? 'high' : best.damage > averageHp * DANGER.medium ? 'medium' : 'low' };
}

// A command has to be worth its Resolve
const PER_RESOLVE = 0.1;
export interface Word { id: CommandId; target: string; worth: number; price: number }
// Every command that can be given now, and what it would be good for
export function wordsFor(state: BattleState, unit: Unit): Word[] {
  const captain = captainOf(state, unit.side);
  if (!captain) return [];
  const sight = new Foresight(state, unit, true);
  return captain.commands.filter(({ id }) => !blockedBy(state, unit.side, id)).flatMap(({ id }) => {
    const def = COMMANDS[id];
    return heardBy(state, unit, def).map((target) => ({
      id, target: target.id, worth: judge({ state, user: unit, target, element: elementOf(unit), boost: 1, sight, skilled: false }, def.effects).score, price: def.cost * PER_RESOLVE,
    }));
  });
}
export function chooseCommand(state: BattleState, unit: Unit): { id: CommandId; target: string } | null {
  const words = wordsFor(state, unit).map(({ id, target, worth, price }) => ({ id, target, gain: worth - price }));
  const best = words.reduce<typeof words[number] | null>((top, word) => (!top || word.gain > top.gain ? word : top), null);
  return best && best.gain > 0 ? best : null;
}

const FLEE: FleeAction = { type: 'flee' };
export const planFor = (state: BattleState, unit: Unit, grade: Grade): Intent => (runsAway(state, unit) ? { action: FLEE, danger: 'low' } : chooseIntent(state, unit, grade));

// The plan after all that happened since, or null when it fell through
export function planNow(state: BattleState, unit: Unit, action: TurnAction, cooldownOffset = 1): PlainAction | FleeAction | null {
  if (runsAway(state, unit)) return FLEE;
  if (action.type === 'script' || action.type === 'flee') return null;
  if (action.type === 'defend') return action;
  // Plans of older battles
  if (!PLANNED.includes(action.type)) return null;
  if (action.type === 'ultimate' && state.momentum[unit.side] < ULTIMATE_COST) return null;
  const def = action.type === 'skill' ? skillDef(unit, action.skillId) : null;
  const wait = action.type === 'skill' ? unit.skills.find(({ id }) => id === action.skillId)?.cooldown ?? Infinity : 0;
  if (action.type === 'skill' && (!def || conditionOf(unit, 'muffled') || wait > cooldownOffset)) return null;
  if (def?.anyone) return standing(state, 'target' in action ? action.target : '') ? action : null;
  const helps = def ? def.target !== 'enemy' : action.type === 'ultimate' && ultimateDef(unit).target !== 'enemy';
  const pool = !helps ? targetsFor(state, unit) : def?.target === 'ally' ? alive(state, unit.side) : null;
  if (!pool?.length || pool.some(({ id }) => id === action.target)) return action;
  return { ...action, target: pool.reduce((low, foe) => (foe.hp < low.hp ? foe : low)).id };
}
export const resolveIntent = (state: BattleState, unit: Unit, grade: Grade): PlainAction | FleeAction =>
  runsAway(state, unit) ? FLEE : (unit.intent && planNow(state, unit, unit.intent.action, 0)) ?? chooseIntent(state, unit, grade, 0).action;

export function describeAction(unit: Unit, action: PlainAction | FleeAction): string {
  switch (action.type) {
    case 'flee': return 'Run and hide';
    case 'attack': return 'Attack';
    case 'defend': return 'Guard';
    case 'skill': return skillDef(unit, action.skillId)?.name ?? 'Skill';
    case 'ultimate': return ultimateDef(unit).name;
    // Plans of older battles
    default: return 'Thinking again';
  }
}
