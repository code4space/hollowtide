import type { BattleEvent, BossPhase, BossView, Depth, IntentView, OmenView, SleeperId, SleeperStage, TwistId } from '@hollowtide/contracts';
import type { Skill } from '../../content/effects.js';
import { getSleeper, getTwist } from '../../content/sleepers.js';
import { applyCondition } from '../ailments.js';
import { addResolve } from '../resolve.js';
import { nextRound } from '../order.js';
import { alive, willAct } from '../rules.js';
import type { BattleState, Intent, Scene, ScriptAction, SleeperState, TurnAction, Unit } from '../types.js';
import { addMomentum, MOMENTUM, restoreGuard, stand } from '../vitals.js';
import { setWeather } from '../weather.js';
import { leastHealth } from '../drills/plans.js';
import { dealtBy, LEAD, moveOf, nextMove, partsOf, raise, redirect, shakeOff, stageIn, stageOf, stepOn, tried, untilBack } from './common.js';
import { axolullaby } from './axolullaby.js';
import { fugurnace } from './fugurnace.js';
import { harrowhull } from './harrowhull.js';
import { horologgerhead } from './horologgerhead.js';
import type { Answered, SleeperRule, Stage } from './kinds.js';
import { tempesteel } from './tempesteel.js';

const RULES: Record<SleeperId, SleeperRule> = { harrowhull, axolullaby, fugurnace, tempesteel, horologgerhead };
export const ruleOf = ({ sleeper }: Pick<Stage, 'sleeper'>): SleeperRule => RULES[sleeper.id];

// Second wind for the team between two phases
const RELIEF = { resolve: 1, momentum: 15 };
const RISKY = { high: 2, medium: 1, low: 0 };

export interface SleeperPlan { id: SleeperId; depth: Depth; twist?: TwistId | null }
export const newSleeper = ({ id, depth, twist = null }: SleeperPlan): SleeperState => ({ id, lead: 'b0', depth, twist, phase: 1, memo: {}, kept: {}, toll: {}, done: {} });
// Whatever comes later waits out of sight
export function putAway(state: BattleState, { id }: SleeperPlan) {
  for (const { key, from = 1, called } of getSleeper(id).parts) {
    const part = state.units.find((unit) => unit.part === key)!;
    if (called || from > 1) Object.assign(part, { hp: 0, fainted: true, away: true });
  }
}

const isWinding = (unit: Unit) => Boolean(unit.tell);
function omenOf(stage: Stage): OmenView | null {
  const winding = stage.scene.state.units.filter((unit) => unit.hp > 0 && !unit.broken && isWinding(unit));
  const worst = winding.reduce<Unit | null>((top, unit) => (!top || RISKY[moveOf(stage, unit.tell!.move).danger] > RISKY[moveOf(stage, top.tell!.move).danger] ? unit : top), null);
  if (!worst) return null;
  const { skill, answer } = moveOf(stage, worst.tell!.move);
  return { name: skill.name, text: skill.description, answer, roundsLeft: 1, target: worst.tell!.target, progress: ruleOf(stage).progress?.(stage, worst) ?? null };
}
export function sleeperView(state: BattleState): BossView | null {
  const stage = stageIn(state);
  if (!stage) return null;
  const { sleeper: { id, depth, phase, twist }, def, lead } = stage;
  const awake = lead.hp > 0;
  const { name, text } = def.phases[phase - 1]!;
  const rule = ruleOf(stage);
  return {
    name: def.species, rule: text, phase, notice: awake ? rule.notice(stage) : def.endText, gauge: (awake && rule.gauge?.(stage)) || null, omen: awake ? omenOf(stage) ?? rule.omen?.(stage) ?? null : null,
    sleeper: { id, depth, restless: Boolean(twist), gates: def.gates, phaseName: name, marks: awake ? rule.marks?.(stage) ?? [] : [], ghost: (awake && rule.ghost?.(stage)) || null, row: (awake && rule.row?.(stage)) || null, next: awake ? nextOf(stage) : null },
  };
}
export function watch(scene: Scene): BossView | null {
  const boss = sleeperView(scene.state);
  if (boss) scene.shown = JSON.stringify(boss);
  return boss;
}
// Nobody has to wait for the end of a turn to see what changed
export function keepShown(scene: Scene) {
  const { shown } = scene;
  if (shown === undefined || stageOf(scene)!.lead.hp <= 0) return;
  const boss = watch(scene)!;
  if (scene.shown !== shown) scene.events.push({ t: 'stage', boss });
}
export const announce = ({ scene }: Stage, text: string) => scene.events.push({ t: 'boss', text, boss: watch(scene)! });

export function sleeperRound(scene: Scene) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0) return;
  // Shows the text before what it causes
  const slot = scene.events.length;
  const { weather } = getTwist(stage.sleeper.twist) ?? {};
  if (weather && scene.state.weather?.id !== weather) setWeather(scene, weather);
  const text = scene.state.round === 1 ? stage.def.phases[0].says : null;
  const more = ruleOf(stage).round?.(stage);
  scene.events.splice(slot, 0, { t: 'boss', text: [text, more].filter(Boolean).join(' '), boss: watch(scene)! });
}
export function sleeperOrder(scene: Scene) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0) return;
  const text = ruleOf(stage).ordered?.(stage);
  if (rises(stage, stage.lead)) stage.lead.intent = scriptIntent(scene.state, stage.lead);
  if (text) announce(stage, text);
}
export const isScripted = (unit: Unit) => unit.part !== undefined;
export function scriptFor(state: BattleState, unit: Unit): ScriptAction {
  const stage = stageIn(state)!;
  return ruleOf(stage).plan?.(stage, unit) ?? nextMove(stage, unit);
}
// What was announced holds, whatever happened since
export const keepsTo = (state: BattleState, unit: Unit, action: ScriptAction): ScriptAction => redirect(stageIn(state)!, unit, action);
// Only a blow that was raised before may fell somebody at full health
const UNANNOUNCED = 0.6;
const softened = (skill: Skill): Skill => ({ ...skill, effects: skill.effects.map((effect) => (effect.kind === 'hit' ? { ...effect, most: UNANNOUNCED } : effect)) });
// What a move does this time, for the blow itself and for its sign
export function playedBy(stage: Stage, unit: Unit, move: string, target: Unit | null): { skill: Skill; target: Unit | null; borrowed: boolean; boost: number } {
  const other = ruleOf(stage).plays?.(stage, unit, move, target);
  const { skill, target: aimed } = other ?? { skill: moveOf(stage, move).skill, target };
  return { skill: moveOf(stage, move).tell ? skill : softened(skill), target: aimed, borrowed: Boolean(other), boost: ruleOf(stage).power?.(stage, unit, move) ?? 1 };
}
export const scriptNow = (state: BattleState, unit: Unit): ScriptAction =>
  (unit.intent?.action.type === 'script' ? keepsTo(state, unit, unit.intent.action) : scriptFor(state, unit));
export function scriptIntent(state: BattleState, unit: Unit): Intent {
  const action = scriptFor(state, unit);
  return { action, danger: getSleeper(state.sleeper!.id).moves[action.move]!.danger };
}
function nextOf(stage: Stage): SleeperStage['next'] {
  const { scene: { state }, lead } = stage;
  if (lead.tell || (lead.broken && !rises(stage, lead))) return null;
  const { move, winds } = scriptNow(state, lead);
  const { skill, danger } = moveOf(stage, move);
  return { name: skill.name, danger, winds: Boolean(winds) };
}
export function describeScript(state: BattleState, { move, target, winds }: ScriptAction, danger: Intent['danger']): IntentView {
  const { skill, answer } = getSleeper(state.sleeper!.id).moves[move]!;
  return { label: skill.name, targetId: target, danger, text: skill.description, answer, ...(winds && { winding: true }) };
}
export function raisedIntent(state: BattleState, unit: Unit, { move, target }: NonNullable<Unit['tell']>): IntentView {
  return { ...describeScript(state, keepsTo(state, unit, { type: 'script', move, target }), getSleeper(state.sleeper!.id).moves[move]!.danger), raised: true };
}
// What a part has shown so far, later phases stay a surprise
export function movesOf(state: BattleState, unit: Unit): Skill[] {
  const { cycles, moves } = getSleeper(state.sleeper!.id);
  return [...new Set(cycles[unit.part!]!.slice(0, state.sleeper!.phase).flat())].map((id) => moves[id]!.skill);
}
export function takesOf(state: BattleState, attacker: Unit, target: Unit): number {
  if (!state.sleeper || !isScripted(target)) return 1;
  const stage = stageIn(state)!;
  return ruleOf(stage).takes?.(stage, attacker, target) ?? 1;
}
export function extraChipOf(state: BattleState, attacker: Unit, target: Unit): number {
  if (!state.sleeper || !isScripted(target)) return 0;
  const stage = stageIn(state)!;
  return ruleOf(stage).chips?.(stage, attacker, target) ?? 0;
}
export const healingLeft = ({ sleeper }: BattleState) => getTwist(sleeper?.twist ?? null)?.healing ?? 1;

// No blow, however big, skips a phase
export function floorOf(state: BattleState, unit: Unit): number {
  const { sleeper } = state;
  if (state.drill) return leastHealth(state, unit);
  if (sleeper?.lead !== unit.id || sleeper.phase === 3) return 0;
  return Math.round(unit.maxHp * getSleeper(sleeper.id).gates[sleeper.phase - 1]!);
}
const restsOf = (stage: Stage) => ruleOf(stage).rests?.(stage);
export function returnsIn(state: BattleState, unit: Unit): number | null {
  const stage = stageIn(state);
  const rests = stage && restsOf(stage);
  const left = rests ? untilBack(stage, unit, rests) : null;
  return left === null ? null : Math.max(1, left);
}
export function sleeperPhase(scene: Scene) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0 || stage.sleeper.phase === 3 || stage.lead.hp > floorOf(scene.state, stage.lead)) return;
  const { sleeper, def, lead } = stage;
  sleeper.phase = (sleeper.phase + 1) as BossPhase;
  tried(stage, `phase${sleeper.phase}`);
  const { name, says, weather } = def.phases[sleeper.phase - 1]!;
  ruleOf(stage).phase?.(stage);
  for (const unit of [lead, ...partsOf(stage)]) {
    Object.assign(unit, { tell: null, beat: 0 });
    if (unit.hp <= 0) {
      if (comesWith(stage, unit)) raise(scene, unit, 1);
      continue;
    }
    shakeOff(scene, unit);
    // What the team broke stays broken
    if (!unit.broken) restoreGuard(scene, unit, unit.maxGuard);
  }
  for (const unit of [lead, ...partsOf(stage)]) unit.intent = willAct(scene.state, unit) || rises(stage, unit) ? scriptIntent(scene.state, unit) : null;
  scene.events.push({ t: 'phase', unit: lead.id, phase: sleeper.phase, name, text: says, boss: watch(scene)! });
  if (weather) setWeather(scene, weather);
  addResolve(scene, 0, RELIEF.resolve);
  addMomentum(scene, 0, RELIEF.momentum);
}

// Felled a moment ago, a part takes its usual time
function comesWith(stage: Stage, unit: Unit) {
  const { def, sleeper } = stage;
  const { from = 1, called } = def.parts.find(({ key }) => key === unit.part)!;
  return !called && from <= sleeper.phase && !(restsOf(stage) && untilBack(stage, unit, restsOf(stage)!));
}

// Turns it lies on the ground, the last of them the one it gets up in
const DOWN = { through: 2, rises: 1 };
const FEW = 2;
const isDue = (stage: Stage) => stage.scene.state.order[stage.scene.state.turn] === stage.lead.id;
export const rises = ({ sleeper: { memo }, lead }: Stage, unit: Unit) => unit === lead && unit.broken && memo.down === DOWN.rises && unit.status?.kind !== 'sleep';
// How many of the team can still strike before its next turn
function strikersLeft({ scene: { state }, lead }: Stage) {
  const team = new Set(alive(state, 0).map(({ id }) => id));
  const later = state.order.slice(state.turn + 1);
  const until = (ids: string[]) => ids.slice(0, ids.includes(lead.id) ? ids.indexOf(lead.id) : undefined).filter((id) => team.has(id)).length;
  return until(later) + (later.includes(lead.id) ? 0 : until(nextRound(state).map(({ id }) => id)));
}
// True as long as it cannot get up
function staysDown(stage: Stage, unit: Unit): boolean {
  const { memo } = stage.sleeper;
  if (unit !== stage.lead || !memo.down) return false;
  memo.down -= 1;
  if (memo.down) return unit.broken;
  if (unit.broken) { stand(stage.scene, unit); restoreGuard(stage.scene, unit, unit.maxGuard); }
  return false;
}

const OPEN_TURNS = 2;
// The right answer opens it at once
export function answer(stage: Stage, unit: Unit, { move, text = moveOf(stage, move).tell?.stopped ?? '', by }: Answered) {
  const { scene } = stage;
  tried(stage, 'answered');
  tried(stage, `answered:${move}`);
  unit.tell = null;
  const opens = !unit.broken && unit.hp > 0;
  if (opens) Object.assign(unit, { guard: 0, broken: true, intent: null });
  if (opens && unit === stage.lead) stage.sleeper.memo.down = isDue(stage) ? DOWN.rises : strikersLeft(stage) < FEW ? DOWN.through : 0;
  scene.events.push({ t: 'answered', unit: unit.id, id: move, text, ...(by && { by }) });
  keepShown(scene);
  if (!opens) return;
  scene.events.push({ t: 'guard', unit: unit.id, guard: 0 }, { t: 'break', unit: unit.id, ...(by && { by }) });
  addMomentum(scene, 0, MOMENTUM.break);
  sleeperBroken(scene, unit);
  applyCondition(scene, unit, { id: 'marked', turns: OPEN_TURNS }, unit);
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
  const answered = ruleOf(stage).broken?.(stage, unit, tell?.move ?? null);
  if (answered) answer(stage, unit, answered);
  keepShown(scene);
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
// True when it was brought down in this very moment
export function sleeperTurn(scene: Scene, unit: Unit): boolean {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0) return false;
  const lies = staysDown(stage, unit);
  const answered = ruleOf(stage).turn?.(stage, unit);
  if (answered) answer(stage, stage.lead, answered);
  keepShown(scene);
  return lies || Boolean(answered);
}
export function sleeperHurt(scene: Scene, unit: Unit, amount: number, by?: Unit) {
  if (!scene.state.sleeper || !isScripted(unit)) return;
  const stage = stageOf(scene)!;
  if (by && !isScripted(by)) dealtBy(stage.sleeper, by.id, amount);
  if (unit.tell) unit.tell.taken += amount;
  const answered = ruleOf(stage).hurt?.(stage, unit, amount);
  if (answered) answer(stage, unit, { by: by?.id, ...answered });
  keepShown(scene);
}

// What decided a lost fight, if it was not the worst move
export function lessonOf(state: BattleState): { move: string; text: string } | null {
  const stage = stageIn(state)!;
  return ruleOf(stage).lesson?.(stage) ?? null;
}

// Health the team lost since then, kept for the word after a defeat
export function countToll({ scene, sleeper }: Stage, move: string, from: number) {
  const lost = scene.events.slice(from).reduce((sum, event: BattleEvent) => sum + (event.t === 'damage' && event.unit.startsWith('a') ? event.amount - event.absorbed : 0), 0);
  if (lost) sleeper.toll[move] = (sleeper.toll[move] ?? 0) + lost;
}
export function sleeperActed(scene: Scene, unit: Unit, action: TurnAction) {
  const stage = stageOf(scene);
  if (!stage || stage.lead.hp <= 0) return;
  const answered = ruleOf(stage).acted?.(stage, unit, action);
  if (answered) answer(stage, stage.lead, { by: unit.id, ...answered });
  keepShown(scene);
}
