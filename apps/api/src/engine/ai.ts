import type { SkillEffect } from '../content/effects.js';
import { FINISHERS, RANK_BONUS } from '../content/skills.js';
import type { BattleAction, Element } from '@hollowtide/contracts';
import { judge, type Worth } from './effects/index.js';
import { shieldWorth } from './effects/care.js';
import { reactionFor } from './damage.js';
import { Foresight, PER_MOMENTUM, skillElement } from './foresight.js';
import { between } from './rng.js';
import { alive, amountOf, barrierFor, conditionOf, elementOf, FINISHER_COST, foesOf, mates, skillDef, standing } from './rules.js';
import { targetsFor } from './targets.js';
import { plainAttack } from './traits.js';
import type { BattleState, Grade, Intent, Unit } from './types.js';
import { MOMENTUM } from './vitals.js';

const NOISE: Record<Grade, number> = { wild: 0.9, trainer: 0.4, elite: 0.1, boss: 0.1 };
const PLANS_AHEAD: Record<Grade, boolean> = { wild: false, trainer: false, elite: true, boss: true };
const WAITING_FOR_SETUP = 0.05;
const DANGER = { high: 0.32, medium: 0.17 };

export interface Option extends Worth { action: BattleAction }

export function optionsFor(state: BattleState, unit: Unit, grade: Grade, cooldownOffset = 0): Option[] {
  const sight = new Foresight(state, unit, PLANS_AHEAD[grade]);
  const element = elementOf(unit);
  const open = targetsFor(state, unit);
  const options: Option[] = [];
  // Whatever is not another roll ends it
  const stopping = sight.output(unit) * amountOf(unit, 'rolling') * 0.6;
  const consider = (action: BattleAction, target: Unit, effects: SkillEffect[], skillKind: Element = element, boost = 1) => {
    const { score, damage } = judge({ state, user: unit, target, element: skillKind, boost, sight }, effects);
    options.push({ action, damage, score: score - (effects.some(({ kind }) => kind === 'roll') ? 0 : stopping) });
  };

  for (const foe of open) {
    consider({ type: 'attack', target: foe.id }, foe, plainAttack(unit));
    if (sight.planning) options.at(-1)!.score += MOMENTUM.attack * PER_MOMENTUM;
  }
  const planned = mates(state, unit).some((mate) => mate.intent?.action.type === 'finisher');
  if (grade !== 'wild' && state.momentum[unit.side] >= FINISHER_COST && !planned) {
    for (const target of unit.role === 'Support' ? [unit] : open) consider({ type: 'finisher', target: target.id }, target, FINISHERS[unit.role].effects);
  }
  if (!conditionOf(unit, 'muffled')) for (const slot of unit.skills) {
    if (slot.cooldown - cooldownOffset > 0) continue;
    const def = skillDef(unit, slot.id)!;
    const targets = def.anyone ? state.units.filter(({ hp }) => hp > 0) : def.target === 'enemy' ? open : def.target === 'ally' ? alive(state, unit.side) : [unit];
    for (const target of targets) {
      consider({ type: 'skill', skillId: def.id, target: target.id }, target, def.effects, def.element ?? element, 1 + (slot.rank - 1) * RANK_BONUS);
      // Keep the trigger until the setter has acted
      if (sight.planning && def.slot === 'element' && !reactionFor(target, skillElement(unit)) && sight.setupComing(skillElement(unit))) options.at(-1)!.score -= WAITING_FOR_SETUP;
    }
  }
  const shield = shieldWorth({ sight }, unit, barrierFor(state, unit) * (unit.role === 'Tanker' ? 1.6 : 1.2));
  const steadies = sight.planning && unit.guard === 1 && sight.hitsOn(unit) > 0.6 ? 0.06 : 0;
  options.push({ action: { type: 'defend' }, damage: 0, score: shield + steadies - stopping + (sight.planning ? MOMENTUM.defend * PER_MOMENTUM : 0.01) });
  return options;
}

export function chooseIntent(state: BattleState, unit: Unit, grade: Grade, cooldownOffset = 1): Intent {
  const best = optionsFor(state, unit, grade, cooldownOffset)
    .map((option) => ({ ...option, score: option.score * (1 + between(state, -NOISE[grade], NOISE[grade])) }))
    .reduce((top, option) => (option.score > top.score ? option : top));
  const foes = foesOf(state, unit);
  const averageHp = foes.reduce((sum, foe) => sum + foe.maxHp, 0) / Math.max(1, foes.length);
  return { action: best.action, danger: best.damage > averageHp * DANGER.high ? 'high' : best.damage > averageHp * DANGER.medium ? 'medium' : 'low' };
}

// Plans meet what happened since
export function resolveIntent(state: BattleState, unit: Unit, grade: Grade): BattleAction {
  const { action } = unit.intent ?? chooseIntent(state, unit, grade, 0);
  const again = () => chooseIntent(state, unit, grade, 0).action;
  if (action.type === 'defend' || action.type === 'item') return action;
  if (action.type === 'finisher' && state.momentum[unit.side] < FINISHER_COST) return again();
  const def = action.type === 'skill' ? skillDef(unit, action.skillId) : null;
  if (action.type === 'skill' && (!def || conditionOf(unit, 'muffled') || unit.skills.find(({ id }) => id === action.skillId)?.cooldown !== 0)) return again();
  if (def?.anyone) return standing(state, 'target' in action ? action.target : '') ? action : again();
  const helps = def ? def.target !== 'enemy' : action.type === 'finisher' && unit.role === 'Support';
  const pool = !helps ? targetsFor(state, unit) : def?.target === 'ally' ? alive(state, unit.side) : null;
  if (!pool || pool.some(({ id }) => id === action.target)) return action;
  return { ...action, target: pool.reduce((low, foe) => (foe.hp < low.hp ? foe : low)).id };
}

export function describeAction(unit: Unit, action: BattleAction): string {
  switch (action.type) {
    case 'attack': return 'Attack';
    case 'defend': return 'Defend';
    case 'skill': return skillDef(unit, action.skillId)?.name ?? 'Skill';
    case 'finisher': return FINISHERS[unit.role].name;
    case 'item': return 'Item';
  }
}
