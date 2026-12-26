import type { BattleEvent, BossPhase, BossView, Depth, IntentView, OmenView, SleeperId, TwistId } from '@hollowtide/contracts';
import type { Skill } from '../../content/effects.js';
import { getSleeper, getTwist } from '../../content/sleepers.js';
import { addResolve } from '../resolve.js';
import { willAct } from '../rules.js';
import type { BattleState, Intent, Scene, ScriptAction, SleeperState, TurnAction, Unit } from '../types.js';
import { addMomentum, restoreGuard, stand } from '../vitals.js';
import { setWeather } from '../weather.js';
import { leastHealth } from '../drills/plans.js';
import { dealtBy, LEAD, moveOf, nextMove, partsOf, raise, redirect, shakeOff, stageIn, stageOf, stepOn, tried } from './common.js';
import { harrowhull } from './harrowhull.js';
import type { SleeperRule, Stage } from './kinds.js';

const RULES: Partial<Record<SleeperId, SleeperRule>> = { harrowhull };
export const ruleOf = ({ sleeper }: Pick<Stage, 'sleeper'>): SleeperRule => RULES[sleeper.id]!;

// Second wind for the team between two phases
const RELIEF = { resolve: 1, momentum: 15 };
const RISKY = { high: 2, medium: 1, low: 0 };

export interface SleeperPlan { id: SleeperId; depth: Depth; twist?: TwistId | null }
export const newSleeper = ({ id, depth, twist = null }: SleeperPlan): SleeperState => ({ id, lead: 'b0', depth, twist, phase: 1, memo: {}, toll: {}, done: {} });

const isWinding = (unit: Unit) => Boolean(unit.tell);
function omenOf(stage: Stage): OmenView | null {
  const winding = stage.scene.state.units.filter((unit) => unit.hp > 0 && isWinding(unit));
  const worst = winding.reduce<Unit | null>((top, unit) => (!top || RISKY[moveOf(stage, unit.tell!.move).danger] > RISKY[moveOf(stage, top.tell!.move).danger] ? unit : top), null);
  if (!worst) return null;
  const { skill, answer } = moveOf(stage, worst.tell!.move);
  return { name: skill.name, text: skill.description, answer, roundsLeft: 1, target: worst.tell!.target, progress: ruleOf(stage).progress?.(stage, worst) ?? null };
}
export function sleeperView(state: BattleState): BossView | null {
  const stage = stageIn(state);
  if (!stage) return null;
  const { sleeper: { id, depth, phase }, def, lead } = stage;
  const awake = lead.hp > 0;
  const { name, text } = def.phases[phase - 1]!;
  const rule = ruleOf(stage);
  return {
    name: def.species, rule: text, phase, notice: awake ? rule.notice(stage) : def.endText, gauge: (awake && rule.gauge?.(stage)) || null, omen: awake ? omenOf(stage) : null,
    sleeper: { id, depth, gates: def.gates, phaseName: name, marks: awake ? rule.marks?.(stage) ?? [] : [], ghost: (awake && rule.ghost?.(stage)) || null },
  };
}
export const announce = ({ scene }: Stage, text: string) => scene.events.push({ t: 'boss', text, boss: sleeperView(scene.state)! });

export function sleeperRound(scene: Scene) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0) return;
  // Shows the text before what it causes
  const slot = scene.events.length;
  const { weather } = getTwist(stage.sleeper.twist) ?? {};
  if (weather && scene.state.weather?.id !== weather) setWeather(scene, weather);
  const text = scene.state.round === 1 ? stage.def.phases[0].says : null;
  const more = ruleOf(stage).round?.(stage);
  scene.events.splice(slot, 0, { t: 'boss', text: [text, more].filter(Boolean).join(' '), boss: sleeperView(scene.state)! });
}
export const isScripted = (unit: Unit) => unit.part !== undefined;
export function scriptFor(state: BattleState, unit: Unit): ScriptAction {
  const stage = stageIn(state)!;
  return ruleOf(stage).plan?.(stage, unit) ?? nextMove(stage, unit);
}
// What was announced holds, whatever happened since
export const keepsTo = (state: BattleState, unit: Unit, action: ScriptAction): ScriptAction => redirect(stageIn(state)!, unit, action);
export const scriptNow = (state: BattleState, unit: Unit): ScriptAction =>
  (unit.intent?.action.type === 'script' ? keepsTo(state, unit, unit.intent.action) : scriptFor(state, unit));
export function scriptIntent(state: BattleState, unit: Unit): Intent {
  const action = scriptFor(state, unit);
  return { action, danger: getSleeper(state.sleeper!.id).moves[action.move]!.danger };
}
export function describeScript(state: BattleState, { move, target, winds }: ScriptAction, danger: Intent['danger']): IntentView {
  const { skill, answer } = getSleeper(state.sleeper!.id).moves[move]!;
  return { label: skill.name, targetId: target, danger, text: skill.description, answer, ...(winds && { winding: true }) };
}
// All that a part ever does, for its page
export function movesOf(state: BattleState, unit: Unit): Skill[] {
  const { cycles, moves } = getSleeper(state.sleeper!.id);
  return [...new Set(cycles[unit.part!]!.flat())].map((id) => moves[id]!.skill);
}
export function takesOf(state: BattleState, attacker: Unit, target: Unit): number {
  if (!state.sleeper || !isScripted(target)) return 1;
  const stage = stageIn(state)!;
  return ruleOf(stage).takes?.(stage, attacker, target) ?? 1;
}
export const healingLeft = ({ sleeper }: BattleState) => getTwist(sleeper?.twist ?? null)?.healing ?? 1;

// No blow, however big, skips a phase
export function floorOf(state: BattleState, unit: Unit): number {
  const { sleeper } = state;
  if (state.drill) return leastHealth(state, unit);
  if (sleeper?.lead !== unit.id || sleeper.phase === 3) return 0;
  return Math.round(unit.maxHp * getSleeper(sleeper.id).gates[sleeper.phase - 1]!);
}
export function sleeperPhase(scene: Scene) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0 || stage.sleeper.phase === 3 || stage.lead.hp > floorOf(scene.state, stage.lead)) return;
  const { sleeper, def, lead } = stage;
  sleeper.phase = (sleeper.phase + 1) as BossPhase;
  tried(stage, `phase${sleeper.phase}`);
  const { name, says, weather } = def.phases[sleeper.phase - 1]!;
  for (const unit of [lead, ...partsOf(stage)]) {
    Object.assign(unit, { tell: null, beat: 0 });
    if (unit.hp <= 0) { raise(scene, unit, 1); continue; }
    shakeOff(scene, unit);
    if (unit.broken) stand(scene, unit);
    restoreGuard(scene, unit, unit.maxGuard);
  }
  ruleOf(stage).phase?.(stage);
  for (const unit of [lead, ...partsOf(stage)]) unit.intent = willAct(scene.state, unit) ? scriptIntent(scene.state, unit) : null;
  scene.events.push({ t: 'phase', unit: lead.id, phase: sleeper.phase, name, text: says, boss: sleeperView(scene.state)! });
  if (weather) setWeather(scene, weather);
  addResolve(scene, 0, RELIEF.resolve);
  addMomentum(scene, 0, RELIEF.momentum);
}

// What it raised comes down for nothing
export function sleeperBroken(scene: Scene, unit: Unit) {
  const stage = stageOf(scene);
  if (!stage || !isScripted(unit)) return;
  const { tell } = unit;
  if (tell) {
    unit.tell = null;
    stepOn(stage, unit, tell.move);
    announce(stage, moveOf(stage, tell.move).tell!.stopped);
  }
  ruleOf(stage).broken?.(stage, unit);
}
export function sleeperFalls(scene: Scene, unit: Unit) {
  const stage = stageOf(scene);
  if (!stage || !isScripted(unit)) return;
  Object.assign(unit, { fellIn: scene.state.round, tell: null });
  if (unit.part !== LEAD) return ruleOf(stage).fallen?.(stage, unit);
  announce(stage, stage.def.endText);
  // Nothing of it stands without the rest
  for (const part of partsOf(stage)) part.hp = 0;
}
export function sleeperTurn(scene: Scene, unit: Unit) {
  const stage = stageOf(scene);
  if (stage && stage.lead.hp > 0) ruleOf(stage).turn?.(stage, unit);
}
export function sleeperHurt(scene: Scene, unit: Unit, amount: number, by?: Unit) {
  if (!scene.state.sleeper || !isScripted(unit)) return;
  const stage = stageOf(scene)!;
  if (by && !isScripted(by)) dealtBy(stage.sleeper, by.id, amount);
  if (unit.tell) unit.tell.taken += amount;
  ruleOf(stage).hurt?.(stage, unit, amount);
}

// Health the team lost since then, kept for the word after a defeat
export function countToll({ scene, sleeper }: Stage, move: string, from: number) {
  const lost = scene.events.slice(from).reduce((sum, event: BattleEvent) => sum + (event.t === 'damage' && event.unit.startsWith('a') ? event.amount - event.absorbed : 0), 0);
  if (lost) sleeper.toll[move] = (sleeper.toll[move] ?? 0) + lost;
}
export function sleeperActed(scene: Scene, unit: Unit, action: TurnAction) {
  const stage = stageOf(scene);
  if (stage && stage.lead.hp > 0) ruleOf(stage).acted?.(stage, unit, action);
}
