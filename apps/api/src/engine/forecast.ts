import type { HitEffect, SkillEffect } from '../content/effects.js';
import { RANK_BONUS, trainingOf, ultimateOf } from '../content/skills.js';
import type { Element, ForecastView, IntentHit } from '@hollowtide/contracts';
import { averageOf, blowOf, chipOf, crushOn, effectOn, reactionFor, sharedBy } from './damage.js';
import { runEffects } from './effects/index.js';
import { conditionOf, elementOf, ULTIMATE_COST, foesOf, skillDef, unitOf } from './rules.js';
import { covererOf, targetsFor } from './targets.js';
import { floorOf, playedBy } from './sleepers/index.js';
import { stageIn } from './sleepers/common.js';
import type { BattleState, FleeAction, PlainAction, ScriptAction, Unit } from './types.js';
import { canTip, PLAIN_ATTACK } from './traits.js';

// A volley counts as what the target can expect of it
function hitIn(effects: SkillEffect[], foes: number): HitEffect | undefined {
  for (const effect of effects) {
    if (effect.kind === 'hit') return effect;
    if (effect.kind === 'volley') return { kind: 'hit', power: effect.power * (1 + (effect.shots - 1) / Math.max(1, foes)), critBonus: effect.critBonus };
  }
}

const PREPARES: SkillEffect['kind'][] = ['ready', 'condition', 'weather', 'roll', 'gather'];
interface Aim { state: BattleState; unit: Unit; target: Unit }
// The field as the hit will find it
function prepared(aim: Aim, effects: SkillEffect[], element: Element, boost: number): Aim {
  const first = effects.slice(0, effects.findIndex(({ kind }) => kind === 'hit' || kind === 'volley')).filter(({ kind }) => PREPARES.includes(kind));
  if (!first.length) return aim;
  const state = structuredClone(aim.state);
  const [unit, target] = [unitOf(state, aim.unit.id)!, unitOf(state, aim.target.id)!];
  runEffects({ scene: { state, events: [] }, user: unit, target, element, boost, name: '', dodged: false, skilled: true }, first);
  return { state, unit, target };
}

function look({ state, unit, target: aimed }: Aim, action: string, element: Element, hit: HitEffect, boost: number): ForecastView {
  const target = (hit.to !== 'foes' && covererOf(state, aimed)) || aimed;
  const skilled = action !== 'attack' && action !== 'script';
  const blow = blowOf(hit, element, hit.power * boost, skilled);
  const damage = Math.max(1, Math.round(averageOf(state, unit, target, hit, element, boost, skilled) * sharedBy(state, target).share));
  const effect = effectOn(unit, target, { element });
  const reaction = reactionFor(target, element);
  const enough = damage >= target.hp + (hit.piercing ? 0 : target.barrier);
  const holds = target.anchored || canTip(target) || floorOf(state, target) > 0;
  return {
    action, target: aimed.id, damage, effect: effect > 1.05 ? 'weak' : effect < 0.95 ? 'resist' : 'normal', reaction: reaction && { id: reaction.id, name: reaction.name },
    breaks: !target.broken && chipOf(state, unit, target, blow) >= target.guard, fells: enough && !holds, ...(enough && holds && { holds }),
  };
}
// Whom an announced move will hurt, and how much
export function intentHits(state: BattleState, unit: Unit, action: PlainAction | FleeAction): IntentHit[] {
  if (action.type === 'flee' || action.type === 'defend') return [];
  const def = action.type === 'skill' ? skillDef(unit, action.skillId) : action.type === 'ultimate' ? ultimateOf(unit) : null;
  const effects = def?.effects ?? PLAIN_ATTACK;
  const foes = foesOf(state, unit);
  const hit = hitIn(effects, foes.length);
  if (!hit) return [];
  const rank = action.type === 'skill' ? unit.skills.find(({ id }) => id === action.skillId)?.rank ?? 1 : 1;
  const [element, boost] = [def?.element ?? elementOf(unit), action.type === 'ultimate' ? trainingOf(unit.skills) : 1 + (rank - 1) * RANK_BONUS];
  return foes.filter(({ id }) => hit.to === 'foes' || id === action.target).map((target) => {
    const { damage, fells } = look(prepared({ state, unit, target }, effects, element, boost), action.type, element, hit, boost);
    const met = (hit.to !== 'foes' && covererOf(state, target)) || target;
    return { id: met.id, damage, fells };
  });
}
// The same for a great beast. Whatever is only being raised hurts nobody yet
export function scriptHits(state: BattleState, unit: Unit, { move, target: targetId, winds }: ScriptAction): IntentHit[] {
  if (winds) return [];
  const marked = unitOf(state, targetId);
  const { skill, target: aimed, boost } = playedBy(stageIn(state)!, unit, move, marked && marked.hp > 0 ? covererOf(state, marked) ?? marked : null);
  const crush = skill.effects.find((effect) => effect.kind === 'crush');
  const foes = foesOf(state, unit);
  const hit = hitIn(skill.effects, foes.length);
  const reached = (to?: string) => foes.filter((foe) => to === 'foes' || foe === aimed);
  if (crush) return reached(crush.to).map((target) => {
    const damage = Math.max(1, Math.round(crushOn(target, crush.share * boost)));
    return { id: target.id, damage, fells: damage >= target.hp + target.barrier && !target.anchored && !canTip(target) };
  });
  return hit ? reached(hit.to).map((target) => {
    const { damage, fells } = look(prepared({ state, unit, target }, skill.effects, skill.element ?? elementOf(unit), boost), 'script', skill.element ?? elementOf(unit), hit, boost);
    return { id: target.id, damage, fells };
  }) : [];
}
// What the acting unit would do on average
export function forecastFor(state: BattleState, unit: Unit): ForecastView[] {
  const open = targetsFor(state, unit);
  const actions: [string, Element, SkillEffect[], number][] = [['attack', elementOf(unit), [{ kind: 'hit', power: 1 }], 1]];
  if (state.momentum[unit.side] >= ULTIMATE_COST) actions.push(['ultimate', ultimateOf(unit).element ?? elementOf(unit), ultimateOf(unit).effects, trainingOf(unit.skills)]);
  if (!conditionOf(unit, 'muffled')) for (const { id, rank, cooldown } of unit.skills) {
    const def = skillDef(unit, id);
    if (def && !cooldown) actions.push([id, def.element ?? elementOf(unit), def.effects, 1 + (rank - 1) * RANK_BONUS]);
  }
  const foes = foesOf(state, unit);
  return actions.flatMap(([action, element, effects, boost]) => {
    const hit = hitIn(effects, foes.length);
    return hit ? (hit.to === 'foes' ? foes : open).map((target) => look(prepared({ state, unit, target }, effects, element, boost), action, element, hit, boost)) : [];
  });
}
