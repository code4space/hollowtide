import { applyCondition, endConditions, inflict } from './ailments.js';
import { expectedDamage, screensOf } from './damage.js';
import { chance } from './rng.js';
import { conditionOf, elementOf, foesOf } from './rules.js';
import { rulesOf, traitWorks } from './traits.js';
import type { Condition, Scene, Unit } from './types.js';
import { loseHealth } from './vitals.js';

const SNOW_TURNS = 2;

// Landed is what gets past both. Returns whose glass gave way
export function catchParts(scene: Scene, target: Unit, landed: number): Unit | null {
  const { pane, glass, threads, lands } = screensOf(scene.state, target);
  const whole = landed / lands;
  const caught = (by: string, how: 'glass' | 'threads', part: number, condition: Condition, direction: 1 | -1) => {
    const amount = Math.round(part);
    condition.stock = Math.max(0, (condition.stock ?? 0) + amount * direction);
    if (amount) scene.events.push({ t: 'caught', unit: target.id, by, how, amount, left: condition.stock });
  };
  const spool = conditionOf(target, 'threads');
  if (pane) caught(pane.id, 'glass', whole * glass, conditionOf(pane, 'glass')!, -1);
  if (spool) caught(spool.by ?? target.id, 'threads', whole * (1 - glass) * threads, spool, 1);
  return pane && !conditionOf(pane, 'glass')!.stock ? pane : null;
}
export function breakGlass(scene: Scene, bearer: Unit) {
  endConditions(scene, bearer, ({ id }) => id === 'glass');
  const { snow, splinters = 0 } = rulesOf(bearer);
  if (!snow) return;
  traitWorks(scene, bearer);
  for (const foe of foesOf(scene.state, bearer)) {
    if (splinters) loseHealth(scene, foe, expectedDamage(scene.state, bearer, foe, { element: elementOf(bearer), power: splinters, borrowed: true, inside: true }), { source: 'splinters', by: bearer });
    applyCondition(scene, foe, { id: 'spdDown', turns: SNOW_TURNS }, bearer);
    if (chance(scene.state, snow)) inflict(scene, foe, 'chill', bearer);
  }
}
