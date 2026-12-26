import { COMMANDS } from '../../content/captain.js';
import { DRILLS } from '../../content/drills/index.js';
import type { Ask, Drill, Fighter, Goal, Stage, Told } from '../../content/drills/types.js';
import { speciesNamed } from '../../content/species.js';
import type { BattleAction, CommandId, DrillAsk, DrillPage, DrillView, PracticeId } from '@hollowtide/contracts';
import { applyAction, createBattle, type Outcome } from '../battle.js';
import { addResolve, captainOf } from '../captain.js';
import { activeUnit, alive, skillDef } from '../rules.js';
import { ultimateOf } from '../../content/skills.js';
import { unitSetup } from '../setup.js';
import { creatureStats } from '../stats.js';
import { targetsFor } from '../targets.js';
import type { BattleState, DrillState, Scene, Unit, UnitSetup } from '../types.js';
import { addMomentum } from '../vitals.js';
import { beatOf, drillOf, moveOf, openGoal } from './plans.js';
import { fieldOf, tell, unlessIllegal } from './told.js';

// Halfway up every roll: no crits, no spread
const STILL = 0.5;
const SEED = 1;
// Chances let go before somebody helps, and before it is asked
const HINT_AT = 2;
const ASK_AT = 3;
// Nobody has to stay for ever
const PATIENCE = 14;

const isCommand = (card: string): card is CommandId => card in COMMANDS;
const given = <T>(value: T | ((field: ReturnType<typeof fieldOf>) => T), state: BattleState): T =>
  typeof value === 'function' ? (value as (field: ReturnType<typeof fieldOf>) => T)(fieldOf(state)) : value;

function setupOf({ name, level, health, maxGuard, stout = 1 }: Fighter): UnitSetup {
  const species = speciesNamed(name);
  const stats = creatureStats(species, level, 1, 'even');
  return unitSetup(species, level, { ...stats, hp: Math.round(stats.hp * stout) }, 1, { ...(health && { health }), ...(maxGuard && { maxGuard }) });
}
function prepare(state: BattleState, id: PracticeId) {
  const { team, foes, theirMomentum } = DRILLS[id]!;
  Object.assign(state, { drill: { id, beat: 0, free: 0, result: null, memo: {} }, luck: DRILLS[id]!.beats[0]!.luck ?? STILL });
  if (theirMomentum !== undefined) state.momentum[1] = theirMomentum;
  for (const [i, { guard, speed, leads }] of [...team, ...foes].entries()) {
    const unit = state.units[i]!;
    Object.assign(unit, { ...(guard && { guard }), ...(speed && { spd: speed }), ...(leads && { place: 'first' }) });
  }
}
const stageOf = (scene: Scene): Stage => ({
  momentum: (value) => addMomentum(scene, 0, value - scene.state.momentum[0]),
  theirMomentum: (value) => addMomentum(scene, 1, value - scene.state.momentum[1]),
  resolve: (value) => addResolve(scene, 0, value - (captainOf(scene.state, 0)?.resolve ?? value)),
  refresh() {
    for (const unit of alive(scene.state, 0).filter(({ skills }) => skills.some(({ cooldown }) => cooldown > 0))) {
      for (const skill of unit.skills) skill.cooldown = 0;
      scene.events.push({ t: 'effect', unit: unit.id, name: 'refresh' });
    }
  },
  weather(rounds) {
    const { weather } = scene.state;
    if (weather) weather.rounds = Math.max(weather.rounds, rounds);
  },
});
function begin(scene: Scene) {
  const { state } = scene;
  const { sets, luck = STILL } = beatOf(state) ?? drillOf(state)!.free;
  const { free } = state.drill!;
  state.luck = luck;
  if (!free || free >= drillOf(state)!.free.turns) sets?.(stageOf(scene));
  openGoal(state)?.upkeep?.(stageOf(scene));
}

export function openDrill(id: PracticeId): ReturnType<typeof createBattle> {
  const { team, foes, commands = null, weather, momentum } = DRILLS[id]!;
  const battle = createBattle({
    seed: SEED, teams: [team.map(setupOf), foes.map(setupOf)], ai: [null, 'trainer'], weather, commands: [commands, null], ahead: { momentum },
    prepare: (state) => prepare(state, id),
  });
  begin(battle);
  return battle;
}

export function cardOf(action: BattleAction): string {
  return action.type === 'skill' ? action.skillId : action.type === 'command' ? action.commandId : action.type;
}
const aimOf = (unit: Unit, card: string) => {
  if (card === 'attack') return 'enemy';
  return isCommand(card) ? COMMANDS[card].target : card === 'ultimate' ? ultimateOf(unit).target : skillDef(unit, card)?.target;
};
function answerFor(state: BattleState, { does, to }: Ask): BattleAction {
  const unit = activeUnit(state)!;
  const aim = aimOf(unit, does);
  const target = to?.[0] ?? (aim === 'enemy' ? targetsFor(state, unit)[0]!.id : unit.id);
  return isCommand(does) ? { type: 'command', commandId: does, target } : moveOf(does, target);
}
const missesOf = ({ drill }: BattleState) => drill?.misses ?? 0;
const wayTo = (state: BattleState, goal: Goal | null) => (goal && activeUnit(state) ? goal.way(fieldOf(state)) : null);
function askOf(state: BattleState): Ask | null {
  const beat = beatOf(state);
  if (beat) return given(beat.asks, state);
  return missesOf(state) >= ASK_AT ? wayTo(state, openGoal(state)) : null;
}
// Null once nothing is asked, or when it cannot be done any more
function askNow(state: BattleState): { ask: Ask; answer: BattleAction } | null {
  const ask = state.winner === null && activeUnit(state) ? askOf(state) : null;
  if (!ask) return null;
  const answer = answerFor(state, ask);
  return unlessIllegal(() => applyAction(state, 0, answer)) && { ask, answer };
}
// Whether the plates have to be read without any numbers
export function isUnaided(state: BattleState): boolean {
  if (!state.drill) return false;
  if (beatOf(state)) return Boolean(askNow(state)?.ask.unaided);
  return Boolean(openGoal(state)?.unaided) && missesOf(state) < HINT_AT;
}
export const answerTo = (state: BattleState): BattleAction | null => askNow(state)?.answer ?? null;

// Why not this one, or null when it may be done
export function refusalTo(state: BattleState, action: BattleAction): string | null {
  const now = askNow(state);
  if (!now) return null;
  const { ask: { does, to, or = {}, not = {}, refusal } } = now;
  const card = cardOf(action);
  if (card !== does) return or[card] ?? refusal;
  if (!to || !('target' in action) || !action.target || to.includes(action.target)) return null;
  return not[action.target] ?? refusal;
}

export function playDrill(previous: BattleState, action: BattleAction): Outcome {
  const scene = applyAction(previous, 0, action);
  const { state, events } = scene;
  const { beats, free } = drillOf(state)!;
  const drill = state.drill!;
  const told = tell(previous, scene, action);
  const beat = beatOf(previous);
  if (beat && !askNow(previous)) Object.assign(drill, { beat: beats.length, result: null, right: false });
  else if (beat) Object.assign(drill, { beat: drill.beat + 1, result: beat.result(told), right: true });
  else {
    Object.assign(drill, reaction(previous, free, told));
    if (action.type !== 'command') drill.free += 1;
  }
  if (state.winner !== null) return scene;
  if (action.type === 'command' || !isEnough(drill, free)) begin(scene);
  else {
    state.winner = 0;
    events.push({ t: 'end', winner: 0 });
  }
  return scene;
}
// The turns go on until the goal was reached once
const isEnough = ({ free, done }: DrillState, { turns }: Drill['free']) => free >= turns && (Boolean(done) || free >= turns + PATIENCE);

// What somebody watching would say, and what it means for the goal
function reaction(previous: BattleState, { notices }: Drill['free'], told: Told): Partial<DrillState> {
  const goal = openGoal(previous);
  if (goal?.met.when(told)) return { result: goal.met.says(told), right: true, done: true, nudged: false };
  const way = wayTo(previous, goal);
  const isNear = Boolean(way && goal?.nears?.when(told));
  const misses = missesOf(previous) + (way && !isNear ? 1 : 0);
  const count = { misses, right: false, nudged: misses === HINT_AT && misses > missesOf(previous) };
  if (isNear) return { ...count, result: goal!.nears!.says(told) };
  const notice = notices.find(({ when }) => when(told));
  if (way && !notice?.first) return { ...count, result: goal!.missed(told, answerFor(previous, way)) };
  return { ...count, result: notice?.says(told) ?? null };
}

const asked = ({ task, does, to = [], or = {}, not = {}, refusal }: Ask): DrillAsk =>
  ({ task, cards: [does, ...Object.keys(or)].sort(), targets: [...to, ...Object.keys(not)].sort(), refusal });
export function drillView(state: BattleState): DrillView | null {
  const def = drillOf(state);
  // Before the first turn there is nothing to say
  if (!def || !state.round) return null;
  const { beat, free, result, right = false } = state.drill!;
  const of = def.beats.length + 1;
  const now = askNow(state);
  if (now && beatOf(state)) return { at: beat + 1, of, title: def.beats[beat]!.title, result, right, pages: given(def.beats[beat]!.pages, state), asks: asked(now.ask), free: null, goal: null };
  const isOver = state.winner !== null;
  return {
    at: of, of, title: def.free.title, result, right, pages: isOver ? [] : freePages(state, def.free), asks: now && asked(now.ask),
    free: now ? null : isOver ? 0 : Math.max(0, def.free.turns - free), goal: { task: goalTask(state, def.free.goal), done: Boolean(state.drill!.done) },
  };
}
function freePages(state: BattleState, { pages, goal }: Drill['free']): DrillPage[] {
  if (state.drill!.nudged) return [goal.hint];
  return state.drill!.free ? [] : given(pages, state);
}
// The same goal, with the way to it once that helps
const goalTask = (state: BattleState, { task }: Goal) => (missesOf(state) >= HINT_AT && wayTo(state, openGoal(state))?.task) || task;
