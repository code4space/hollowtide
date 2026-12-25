import type { HitEffect, SkillEffect } from '../content/effects.js';
import { effectiveness } from '../content/elements.js';
import { FINISHERS, RANK_BONUS } from '../content/skills.js';
import type { Element, ForecastView } from '@hollowtide/contracts';
import { averageOf, blowOf, chipOf, reactionFor, sharedBy } from './damage.js';
import { conditionOf, elementOf, FINISHER_COST, foesOf, skillDef } from './rules.js';
import { covererOf, targetsFor } from './targets.js';
import type { BattleState, Unit } from './types.js';
import { canTip } from './traits.js';

const isHit = (effect: SkillEffect): effect is HitEffect => effect.kind === 'hit';

function look(state: BattleState, unit: Unit, aimed: Unit, action: string, element: Element, hit: HitEffect, boost: number): ForecastView {
  const target = (hit.to !== 'foes' && covererOf(state, aimed)) || aimed;
  const blow = blowOf(hit, element, hit.power * boost);
  const damage = Math.max(1, Math.round(averageOf(state, unit, target, hit, element, boost) * sharedBy(state, target).share));
  const effect = effectiveness(element, target.elements);
  const reaction = reactionFor(target, element);
  return {
    action, target: aimed.id, damage, effect: effect > 1.05 ? 'weak' : effect < 0.95 ? 'resist' : 'normal', reaction: reaction && { id: reaction.id, name: reaction.name },
    breaks: !target.broken && chipOf(unit, target, blow) >= target.guard, fells: !target.anchored && !canTip(target) && damage >= target.hp + (hit.piercing ? 0 : target.barrier),
  };
}
// What the acting unit would do on average
export function forecastFor(state: BattleState, unit: Unit): ForecastView[] {
  const open = targetsFor(state, unit);
  const actions: [string, Element, SkillEffect[], number][] = [['attack', elementOf(unit), [{ kind: 'hit', power: 1 }], 1]];
  if (state.momentum[unit.side] >= FINISHER_COST) actions.push(['finisher', elementOf(unit), FINISHERS[unit.role].effects, 1]);
  if (!conditionOf(unit, 'muffled')) for (const { id, rank, cooldown } of unit.skills) {
    const def = skillDef(unit, id);
    if (def && !cooldown) actions.push([id, def.element ?? elementOf(unit), def.effects, 1 + (rank - 1) * RANK_BONUS]);
  }
  return actions.flatMap(([action, element, effects, boost]) => effects.filter(isHit).slice(0, 1).flatMap((hit) =>
    (hit.to === 'foes' ? foesOf(state, unit) : open).map((target) => look(state, unit, target, action, element, hit, boost))));
}
