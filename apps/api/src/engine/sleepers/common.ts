import type { SleeperMove } from '../../content/sleepers/types.js';
import { getSleeper } from '../../content/sleepers.js';
import { getSpecies, spriteOf } from '../../content/species.js';
import { endConditions, isBurden } from '../ailments.js';
import { alive, unitOf } from '../rules.js';
import { targetsFor } from '../targets.js';
import type { BattleState, Scene, ScriptAction, SleeperState, Unit } from '../types.js';
import { restoreGuard } from '../vitals.js';
import type { Stage } from './kinds.js';

export const LEAD = 'lead';
export function stageOf(scene: Scene): Stage | null {
  const { sleeper } = scene.state;
  return sleeper ? { scene, sleeper, def: getSleeper(sleeper.id), lead: unitOf(scene.state, sleeper.lead)! } : null;
}
// To look at only, so nothing is ever told
export const stageIn = (state: BattleState) => stageOf({ state, events: [] });

export const partOf = ({ scene }: Stage, key: string): Unit => scene.state.units.find(({ part }) => part === key)!;
export const partsOf = ({ scene }: Stage): Unit[] => scene.state.units.filter(({ part }) => part && part !== LEAD);
export const moveOf = ({ def }: Pick<Stage, 'def'>, id: string): SleeperMove => def.moves[id]!;
// Kept for its notes and its feats
export const tried = ({ sleeper }: Stage, what: string) => { sleeper.done[what] = (sleeper.done[what] ?? 0) + 1; };

// Rounds until a fallen part comes back, none once it is due
export const untilBack = ({ scene }: Stage, { hp, fellIn }: Unit, rests: number) => (hp <= 0 && fellIn !== undefined ? Math.max(0, fellIn + rests - scene.state.round) : null);
export function regrow(stage: Stage, rests: number, share: number): Unit[] {
  const { scene } = stage;
  const back = partsOf(stage).filter((part) => untilBack(stage, part, rests) === 0);
  for (const part of back) raise(scene, part, share);
  return back;
}
export function raise(scene: Scene, part: Unit, share: number) {
  const isNew = part.away;
  Object.assign(part, { hp: Math.round(part.maxHp * share), fainted: false, broken: false, tell: null, fellIn: undefined, beat: 0 });
  delete part.away;
  if (isNew) arrive(scene, part);
  else scene.events.push({ t: 'revive', unit: part.id, hp: part.hp });
  restoreGuard(scene, part, part.maxGuard);
}
export function arrive({ events }: Scene, { id, name, speciesId, elements, hp, maxHp, maxGuard }: Unit) {
  events.push({ t: 'arrive', unit: id, name, sprite: spriteOf(getSpecies(speciesId)), elements, hp, maxHp, guard: maxGuard });
}
export function shakeOff(scene: Scene, unit: Unit) {
  if (unit.status) {
    scene.events.push({ t: 'cured', unit: unit.id, kind: unit.status.kind });
    unit.status = null;
  }
  endConditions(scene, unit, isBurden);
}

const share = ({ hp, maxHp }: Unit) => hp / maxHp;
const best = (units: Unit[], worth: (unit: Unit) => number) => units.reduce<Unit | null>((top, unit) => (!top || worth(unit) > worth(top) ? unit : top), null);
// Always the same answer for the same board, so nobody is surprised
const dealtKey = (id: string) => `dealt:${id}`;
export const dealtBy = ({ memo }: SleeperState, id: string, amount: number) => { memo[dealtKey(id)] = (memo[dealtKey(id)] ?? 0) + amount; };
const dealtTo = ({ memo }: SleeperState) => ({ id }: Unit) => memo[dealtKey(id)] ?? 0;
export const strongestOf = ({ scene, sleeper }: Stage) => best(alive(scene.state, 0), dealtTo(sleeper));
export function aimAt({ scene: { state }, sleeper }: Stage, unit: Unit, { aim }: SleeperMove): Unit | null {
  const team = targetsFor(state, unit);
  switch (aim) {
    case 'strongest': return best(team, dealtTo(sleeper));
    case 'weakest': return best(team, (unit) => -share(unit));
    case 'healthiest': return best(team, share);
    default: return null;
  }
}
export function dueOf({ def, sleeper }: Stage, unit: Unit): string {
  const pattern = def.cycles[unit.part!]![sleeper.phase - 1]!;
  return pattern[(unit.beat ?? 0) % pattern.length]!;
}
// Moves from outside of the pattern do not count
export function stepOn(stage: Stage, unit: Unit, move: string) {
  if (dueOf(stage, unit) === move) unit.beat = (unit.beat ?? 0) + 1;
}
// A taunt pulls even a raised blow aside. Nobody else can be found once the marked one is gone or out of sight
export function redirect(stage: Stage, unit: Unit, action: ScriptAction): ScriptAction {
  if (!action.target) return action;
  const open = targetsFor(stage.scene.state, unit);
  if (open.some(({ id }) => id === action.target)) return action;
  if (!unit.tell) return { ...action, target: aimAt(stage, unit, moveOf(stage, action.move))?.id ?? null };
  return { ...action, target: open.find(({ taunting, id }) => taunting || id === unit.luredTo)?.id ?? null };
}
export function nextMove(stage: Stage, unit: Unit): ScriptAction {
  if (unit.tell) return { type: 'script', move: unit.tell.move, target: unit.tell.target };
  const id = dueOf(stage, unit);
  const move = moveOf(stage, id);
  return { type: 'script', move: id, target: aimAt(stage, unit, move)?.id ?? null, ...(move.tell && { winds: true }) };
}
