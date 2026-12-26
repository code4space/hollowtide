import { applyCondition } from '../ailments.js';
import { runEffects } from '../effects/index.js';
import { alive, elementOf, unitOf } from '../rules.js';
import { covererOf } from '../targets.js';
import type { Scene, ScriptAction, Unit } from '../types.js';
import { addMomentum, MOMENTUM } from '../vitals.js';
import { moveOf, stageOf, stepOn, tried } from './common.js';
import { countToll, ruleOf, sleeperBroken } from './index.js';
import type { Stage } from './kinds.js';

const OPEN_TURNS = 2;
// The right answer opens it at once
export function answer(stage: Stage, unit: Unit, move: string, text: string, by?: string) {
  const { scene } = stage;
  tried(stage, 'answered');
  tried(stage, `answered:${move}`);
  unit.tell = null;
  scene.events.push({ t: 'answered', unit: unit.id, id: move, text, ...(by && { by }) });
  if (unit.broken || unit.hp <= 0) return;
  Object.assign(unit, { guard: 0, broken: true, intent: null });
  scene.events.push({ t: 'guard', unit: unit.id, guard: 0 }, { t: 'break', unit: unit.id, ...(by && { by }) });
  addMomentum(scene, 0, MOMENTUM.break);
  sleeperBroken(scene, unit);
  applyCondition(scene, unit, { id: 'marked', turns: OPEN_TURNS }, unit);
}

export function playScript(scene: Scene, unit: Unit, { move: id, target: targetId, winds }: ScriptAction) {
  const stage = stageOf(scene)!;
  const move = moveOf(stage, id);
  const { skill } = move;
  if (winds) {
    unit.tell = { move: id, target: targetId, since: scene.state.round, taken: 0 };
    scene.events.push({ t: 'tell', unit: unit.id, id, name: skill.name, target: targetId, text: move.tell!.text });
    return;
  }
  const from = scene.events.length;
  const marked = unitOf(scene.state, targetId);
  // Whoever was marked may be gone, and the blow finds nobody
  const target = marked && marked.hp > 0 ? covererOf(scene.state, marked) ?? marked : null;
  scene.events.push({ t: 'move', unit: unit.id, id, name: skill.name, target: target?.id ?? null, style: skill.style, element: skill.element });
  stepOn(stage, unit, id);
  const landing = ruleOf(stage).lands?.(stage, unit, id, target) ?? 'lands';
  if (landing === 'answered') return answer(stage, unit, id, move.tell?.stopped ?? '', target?.id);
  unit.tell = null;
  if (landing === 'spent' || (move.aim !== 'everyone' && move.aim !== 'self' && !target)) return;
  const boost = ruleOf(stage).power?.(stage, unit, id) ?? 1;
  runEffects({ scene, user: unit, target: target ?? alive(scene.state, 0)[0] ?? unit, element: skill.element ?? elementOf(unit), boost, id, name: skill.name, dodged: false, skilled: false }, skill.effects);
  countToll(stage, id, from);
}
