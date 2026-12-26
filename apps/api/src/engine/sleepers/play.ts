import { runEffects } from '../effects/index.js';
import { alive, elementOf, unitOf } from '../rules.js';
import { covererOf } from '../targets.js';
import type { Scene, ScriptAction, Unit } from '../types.js';
import { moveOf, stageOf, stepOn, tried } from './common.js';
import { answer, countToll, ruleOf } from './index.js';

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
  const borrowed = ruleOf(stage).plays?.(stage, unit, id, target);
  const { skill: shown, target: aimed } = borrowed ?? { skill, target };
  scene.events.push({ t: 'move', unit: unit.id, id: shown.id, name: borrowed ? `${skill.name}: ${shown.name}` : skill.name, target: aimed?.id ?? null, style: shown.style, element: shown.element });
  stepOn(stage, unit, id);
  const landing = ruleOf(stage).lands?.(stage, unit, id, target) ?? 'lands';
  if (landing === 'answered') return answer(stage, unit, { move: id, by: target?.id });
  unit.tell = null;
  if (landing === 'spent' || (move.aim !== 'everyone' && move.aim !== 'self' && !target)) return;
  tried(stage, `landed:${id}`);
  const boost = ruleOf(stage).power?.(stage, unit, id) ?? 1;
  const played = borrowed ?? { skill, target: target ?? alive(scene.state, 0)[0] ?? unit };
  runEffects({ scene, user: unit, target: played.target, element: played.skill.element ?? elementOf(unit), boost, id, name: skill.name, dodged: false, skilled: false }, played.skill.effects);
  countToll(stage, id, from);
}
