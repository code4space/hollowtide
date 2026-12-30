import { applyCondition, endConditions, endPromises } from './ailments.js';
import { bossFalls, bossPhase } from './bosses.js';
import { addResolve } from './captain.js';
import { expectedDamage } from './damage.js';
import { quirkStops } from './quirks/habits.js';
import { alive, conditionOf, elementOf, foeOf, foesOf, lastToAct, mates, stampOf } from './rules.js';
import { dismiss } from './summons.js';
import { bearer, rulesOf, tipsNow, traitWorks, undoerOf } from './traits.js';
import type { Scene, Side, Unit } from './types.js';
import { addBarrier, addMomentum, byOf, heal, loseHealth, MOMENTUM } from './vitals.js';
import { RESOLVE } from '../content/captain.js';

const LIFELINE_AT = 0.35;
const GRIEF_TURNS = 2;

// A fuse outlives its bearer
function passFuse(scene: Scene, unit: Unit) {
  const fuse = conditionOf(unit, 'fuse');
  const heirs = alive(scene.state, unit.side).filter((mate) => !conditionOf(mate, 'fuse'));
  if (!fuse || !heirs.length) return;
  const heir = heirs.reduce((best, mate) => (mate.hp > best.hp ? mate : best));
  heir.conditions.push({ ...fuse, since: stampOf(scene.state) });
  scene.events.push({ t: 'condition', unit: heir.id, id: 'fuse', turns: fuse.turns });
}

// Once, and only until somebody finishes it
function tipOver(scene: Scene, unit: Unit) {
  unit.spent.push('tipsOver');
  Object.assign(unit, { hp: 1, barrier: 0, taunting: false, hidden: false, covering: null, extraTurn: false });
  traitWorks(scene, unit);
  scene.events.push({ t: 'tip', unit: unit.id, up: false, hp: unit.hp });
  applyCondition(scene, unit, { id: 'tipped', turns: 0 }, unit);
}

// Once, as if it had never happened
function takeBack(scene: Scene, fallen: Unit): boolean {
  const friend = undoerOf(scene.state, fallen);
  if (!friend) return false;
  friend.spent.push('undoes');
  fallen.hp = Math.max(1, Math.round(fallen.maxHp * rulesOf(friend).undoes!));
  traitWorks(scene, friend);
  scene.events.push({ t: 'revive', unit: fallen.id, hp: fallen.hp, by: friend.id });
  return true;
}

// The captain's word outlives whoever heard it first
function passWord({ state }: Scene, unit: Unit) {
  const heir = lastToAct(state, alive(state, unit.side));
  if (heir) for (const { conditions } of state.units) for (const condition of conditions) if (condition.id === 'braced' && condition.until === unit.id) condition.until = heir.id;
}
function faint(scene: Scene, unit: Unit) {
  const { state, events } = scene;
  const killer = state.units.find(({ id }) => id === unit.hurtBy);
  if (!unit.broken) quirkStops(scene, unit);
  passFuse(scene, unit);
  endConditions(scene, unit, ({ tied }) => Boolean(tied));
  Object.assign(unit, { fainted: true, late: [], intent: null, status: null, conditions: [], taunting: false, hidden: false, covering: null, next: null, barrier: 0 });
  for (const other of state.units) if (other.luredTo === unit.id) other.luredTo = null;
  passWord(scene, unit);
  endPromises(scene, unit);
  dismiss(scene, ({ by }) => by === unit.id);
  events.push({ t: 'faint', unit: unit.id, ...byOf(killer) });
  addMomentum(scene, unit.side, MOMENTUM.allyLost);
  addResolve(scene, unit.side, RESOLVE.perFallen);
  addMomentum(scene, foeOf(unit.side), MOMENTUM.knockout);
  bossFalls(scene, unit);
}
function lastWords(scene: Scene, unit: Unit) {
  const { lastWord } = rulesOf(unit);
  if (lastWord) {
    traitWorks(scene, unit);
    for (const foe of foesOf(scene.state, unit)) loseHealth(scene, foe, expectedDamage(scene.state, unit, foe, { element: elementOf(unit), power: lastWord, borrowed: true, inside: true }), { source: 'fuse', by: unit });
  }
  for (const mate of mates(scene.state, unit)) {
    const { mourners } = rulesOf(mate);
    if (!mourners) continue;
    traitWorks(scene, mate);
    for (const other of alive(scene.state, unit.side)) applyCondition(scene, other, { id: 'atkUp', turns: GRIEF_TURNS, amount: mourners }, mate);
  }
}
// One bottle, for whoever needs it first
function openBottle(scene: Scene) {
  for (const doctor of scene.state.units) {
    const { bottle } = rulesOf(doctor);
    if (!bottle || doctor.hp <= 0 || doctor.spent.includes('bottle')) continue;
    const patient = alive(scene.state, doctor.side).find((unit) => unit.hp < unit.maxHp * LIFELINE_AT);
    if (!patient) continue;
    doctor.spent.push('bottle');
    traitWorks(scene, doctor);
    heal(scene, patient, patient.maxHp * bottle, doctor);
  }
}
function lifelines(scene: Scene) {
  for (const unit of scene.state.units) {
    if (unit.hp <= 0 || unit.hp >= unit.maxHp * LIFELINE_AT || unit.spent.includes('lifeline')) continue;
    const helper = bearer(scene.state, unit.side, 'lifeline');
    if (!helper) continue;
    unit.spent.push('lifeline');
    traitWorks(scene, helper);
    addBarrier(scene, unit, rulesOf(helper).lifeline!, helper);
  }
}

// Faints can cause more faints
export function settle(scene: Scene) {
  const { state, events } = scene;
  let last: Side | null = null;
  for (let fallen = next(); fallen; fallen = next()) {
    if (tipsNow(fallen)) { tipOver(scene, fallen); continue; }
    if (takeBack(scene, fallen)) continue;
    last = fallen.side;
    faint(scene, fallen);
    lastWords(scene, fallen);
  }
  function next() { return state.units.find((unit) => unit.hp <= 0 && !unit.fainted); }
  lifelines(scene);
  openBottle(scene);
  bossPhase(scene);
  if (state.winner !== null) return;
  const [mine, theirs] = [alive(state, 0).length, alive(state, 1).length];
  if (mine && theirs) return;
  // Both down: a player beats the AI, between people the last to fall wins
  const betweenEquals = Boolean(state.ai[0]) === Boolean(state.ai[1]);
  state.winner = mine ? 0 : theirs ? 1 : betweenEquals ? last! : 0;
  events.push({ t: 'end', winner: state.winner });
}
